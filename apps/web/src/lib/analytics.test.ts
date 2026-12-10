import { describe, expect, it } from "vitest";
import { analyticsEnabled, sanitizePath } from "./analytics";

describe("analytics", () => {
  it("não envia nada em testes/dev", () => {
    expect(analyticsEnabled()).toBe(false);
  });
  it("remove ids de nota e pasta do caminho", () => {
    expect(sanitizePath("/folder/abc/note/xyz")).toBe("/folder/:id/note/:id");
    expect(sanitizePath("/all")).toBe("/all");
  });
});
