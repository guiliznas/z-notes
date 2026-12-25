import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { makeTestApp, type TestApp } from "../test-helpers.js";

describe("autorização com caminho codificado (%xx)", () => {
  let t: TestApp;

  beforeEach(async () => {
    t = await makeTestApp(undefined, { adminEmails: ["boss@example.com"] });
  });

  afterEach(async () => {
    await t.cleanup();
  });

  const adminRoutes = [
    ["GET", "/%61pi/admin/metrics"],
    ["GET", "/api/%61dmin/metrics"],
    ["POST", "/%61pi/admin/backup-now"],
    ["POST", "/api/%61dmin/backup-now"],
  ] as const;

  it.each(adminRoutes)("%s %s sem sessão → 401", async (method, url) => {
    const res = await t.app.inject({ method, url });
    expect(res.statusCode).toBe(401);
  });

  it.each(adminRoutes)("%s %s sem papel de admin → 403", async (method, url) => {
    const res = await t.app.inject({ method, url, headers: { cookie: t.cookie } });
    expect(res.statusCode).toBe(403);
  });
});
