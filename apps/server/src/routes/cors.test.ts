import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildApp } from "../app.js";
import { makeConfig } from "../config.js";
import { makeTestApp } from "../test-helpers.js";

const METHODS = ["PUT", "PATCH", "DELETE"];
const DESKTOP_ORIGINS = ["tauri://localhost", "http://tauri.localhost"];
const DEV_ORIGIN = "http://localhost:5173";

type Target = Pick<Awaited<ReturnType<typeof makeTestApp>>, "app" | "cleanup">;

async function makeProdApp(): Promise<Target> {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "z-notes-cors-"));
  const app = await buildApp(makeConfig({ dataDir, isProd: true }));
  const cleanup = async () => {
    await app.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  };
  return { app, cleanup };
}

function preflight(t: Target, origin: string, method: string) {
  return t.app.inject({
    method: "OPTIONS",
    url: "/api/notes/1",
    headers: { origin, "access-control-request-method": method },
  });
}

describe("CORS", () => {
  let t: Target;

  afterEach(async () => {
    await t.cleanup();
  });

  describe("em desenvolvimento", () => {
    beforeEach(async () => {
      t = await makeTestApp();
    });

    it.each([...DESKTOP_ORIGINS, DEV_ORIGIN])("preflight de %s libera PUT, PATCH e DELETE", async (origin) => {
      for (const method of METHODS) {
        const res = await preflight(t, origin, method);

        expect(res.statusCode).toBe(204);
        expect(res.headers["access-control-allow-origin"]).toBe(origin);
        expect(res.headers["access-control-allow-credentials"]).toBe("true");
        expect(String(res.headers["access-control-allow-methods"]).split(/,\s*/)).toContain(method);
      }
    });

    it.each(["https://outro.o.ziltro.dev", "https://tauri.localhost.exemplo.com", "null"])(
      "não libera a origem %s",
      async (origin) => {
        for (const method of METHODS) {
          const res = await preflight(t, origin, method);

          expect(res.headers["access-control-allow-origin"]).toBeUndefined();
        }
      },
    );
  });

  describe("em produção", () => {
    beforeEach(async () => {
      t = await makeProdApp();
    });

    it.each(DESKTOP_ORIGINS)("libera o app desktop (%s)", async (origin) => {
      const res = await preflight(t, origin, "PATCH");

      expect(res.headers["access-control-allow-origin"]).toBe(origin);
    });

    it("não libera a origem local de desenvolvimento", async () => {
      const res = await preflight(t, DEV_ORIGIN, "PATCH");

      expect(res.headers["access-control-allow-origin"]).toBeUndefined();
    });
  });
});
