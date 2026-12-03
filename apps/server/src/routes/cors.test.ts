import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { makeTestApp, type TestApp } from "../test-helpers.js";

describe("CORS (app desktop)", () => {
  let t: TestApp;

  beforeEach(async () => {
    t = await makeTestApp();
  });

  afterEach(async () => {
    await t.cleanup();
  });

  it.each(["PUT", "PATCH", "DELETE"])("preflight de tauri://localhost libera %s", async (method) => {
    const res = await t.app.inject({
      method: "OPTIONS",
      url: "/api/notes/1",
      headers: { origin: "tauri://localhost", "access-control-request-method": method },
    });

    expect(res.statusCode).toBe(204);
    expect(res.headers["access-control-allow-origin"]).toBe("tauri://localhost");
    expect(String(res.headers["access-control-allow-methods"]).split(/,\s*/)).toContain(method);
  });
});
