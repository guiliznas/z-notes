import fs from "node:fs";
import Fastify, { type FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { ZodError } from "zod";
import type { AppConfig } from "./config.js";
import { WEB_DIST } from "./config.js";
import { openDatabase } from "./db/bootstrap.js";
import { HttpError } from "./errors.js";
import { registerApiRoutes } from "./routes/index.js";
import { registerLegalRoutes } from "./routes/legal.js";
import { createSnapshotIfChanged } from "./backup/snapshot.js";
import { scheduleBackups } from "./backup/scheduler.js";
import { hasMetricSamples, runMetricsJob, scheduleMetrics } from "./services/metrics.js";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
/** Teto global por IP (autosave + navegação normal ficam muito abaixo); rotas de login têm limite próprio, mais baixo. */
const GLOBAL_RATE_LIMIT = { max: 600, timeWindow: "1 minute" };
/** Origens do app desktop (Tauri): Linux/macOS e Windows. O web é same-origin e o mobile nativo não usa CORS. */
const DESKTOP_ORIGINS = ["tauri://localhost", "http://tauri.localhost"];
/** Vite dev server (`tauri dev`), que chama a API em outra porta. */
const DEV_ORIGIN = "http://localhost:5173";

export async function buildApp(cfg: AppConfig): Promise<FastifyInstance> {
  const { sqlite, db, migrated } = openDatabase(cfg.dbPath);
  const ctx = { db, sqlite, cfg };
  if (migrated) {
    // ADD COLUMN não altera dados: o snapshot aqui equivale a um backup pré-migração.
    const result = await createSnapshotIfChanged(ctx);
    if (result.created) console.log(`[z-notes] snapshot de segurança pós-migração: ${result.filename}`);
  }
  const app = Fastify({ logger: cfg.isProd, bodyLimit: MAX_UPLOAD_BYTES, trustProxy: cfg.trustProxy });

  await app.register(cors, {
    origin: cfg.isProd ? DESKTOP_ORIGINS : [...DESKTOP_ORIGINS, DEV_ORIGIN],
    credentials: true,
    methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });
  await app.register(cookie, { secret: cfg.sessionSecret });
  await app.register(multipart, { limits: { fileSize: MAX_UPLOAD_BYTES, files: 500 } });
  await app.register(rateLimit, { global: true, ...GLOBAL_RATE_LIMIT });

  app.setErrorHandler((err, req, reply) => {
    if (err instanceof ZodError) {
      reply.code(400).send({ error: "bad_request", message: err.issues.map((e) => e.message).join("; ") });
      return;
    }
    if (err instanceof HttpError) {
      reply.code(err.statusCode).send({ error: err.code, message: err.message });
      return;
    }
    const anyErr = err as { statusCode?: number; message?: string };
    const statusCode = typeof anyErr.statusCode === "number" ? anyErr.statusCode : 500;
    if (statusCode >= 500) req.log.error(err);
    reply.code(statusCode).send({
      error: statusCode === 429 ? "too_many_requests" : "internal",
      message: statusCode >= 500 ? "Erro interno" : anyErr.message ?? "Erro",
    });
  });

  registerApiRoutes(app, ctx);
  registerLegalRoutes(app);
  registerStaticOrFallback(app);

  // Backfill: primeira amostra de métricas para o dashboard não começar vazio.
  if (!hasMetricSamples(ctx)) await runMetricsJob(ctx);
  const backupTask = scheduleBackups(ctx);
  const metricsTask = scheduleMetrics(ctx);
  app.addHook("onClose", async () => {
    backupTask.stop();
    metricsTask.stop();
    sqlite.close();
  });
  return app;
}

function registerStaticOrFallback(app: FastifyInstance): void {
  if (fs.existsSync(WEB_DIST)) {
    app.register(fastifyStatic, { root: WEB_DIST });
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith("/api/")) {
        reply.code(404).send({ error: "not_found", message: "Rota não encontrada" });
        return;
      }
      reply.sendFile("index.html");
    });
  } else {
    app.setNotFoundHandler((_req, reply) => {
      reply.code(404).send({ error: "not_found", message: "Rota não encontrada" });
    });
  }
}