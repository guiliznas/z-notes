import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

const root = path.resolve(__dirname, "../..");
const cfg = JSON.parse(readFileSync(path.join(root, "app.json"), "utf8")).expo;
const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));

describe("identidade e safe area do app", () => {
  it("usa a identidade do z-notes (#232325) no ícone adaptativo", () => {
    expect(cfg.android.adaptiveIcon.backgroundColor).toBe("#232325");
  });
  it("todos os arquivos de ícone e splash existem", () => {
    const files = [
      cfg.icon,
      cfg.web.favicon,
      cfg.android.adaptiveIcon.foregroundImage,
      cfg.android.adaptiveIcon.backgroundImage,
      cfg.android.adaptiveIcon.monochromeImage,
      cfg.plugins[0][1].image,
    ];
    for (const f of files) expect(existsSync(path.join(root, f)), f).toBe(true);
  });
  it("splash escura com o ícone do z-notes", () => {
    const [name, opts] = cfg.plugins[0];
    expect(name).toBe("expo-splash-screen");
    expect(opts.backgroundColor).toBe("#1c1c1e");
  });
  it("declara react-native-safe-area-context", () => {
    expect(pkg.dependencies["react-native-safe-area-context"]).toBeTruthy();
  });
});
