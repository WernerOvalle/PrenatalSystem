import { spawnSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const e2e = process.argv.includes("--e2e");
const dir = e2e ? join(AQUI, "e2e") : AQUI;
const sufijo = e2e ? ".e2e.mjs" : ".test.mjs";
const archivos = readdirSync(dir)
  .filter((f) => f.endsWith(sufijo))
  .map((f) => join(dir, f));

const r = spawnSync(process.execPath, ["--test", "--test-reporter=spec", ...archivos], {
  cwd: resolve(AQUI, ".."),
  stdio: "inherit",
});
process.exit(r.status ?? 1);
