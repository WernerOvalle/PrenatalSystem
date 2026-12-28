// Transpila src/ a una carpeta temporal con el TypeScript del proyecto, para
// probar la lógica y los componentes sin añadir dependencias.
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(RAIZ, "src");
const SALIDA = mkdtempSync(join(tmpdir(), "mediagenda-pruebas-"));

process.on("exit", () => rmSync(SALIDA, { recursive: true, force: true }));

writeFileSync(join(SALIDA, "package.json"), JSON.stringify({ type: "module" }));
symlinkSync(join(RAIZ, "node_modules"), join(SALIDA, "node_modules"), "junction");

function esArchivo(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

function resolverFuente(base) {
  for (const ext of ["", ".ts", ".tsx", "/index.ts", "/index.tsx"]) {
    if (esArchivo(base + ext)) return base + ext;
  }
  return null;
}

function destinoDe(fuente) {
  return join(SALIDA, "src", relative(SRC, fuente)).replace(/\.tsx?$/, ".js");
}

function reescribir(codigo, fuente) {
  return codigo.replace(/((?:from|import)\s*\(?\s*)(["'])([^"']+)\2/g, (todo, previo, comilla, spec) => {
    let base;
    if (spec.startsWith("@/")) base = join(SRC, spec.slice(2));
    else if (spec.startsWith(".")) base = resolve(dirname(fuente), spec);
    else if (spec === "next/link" || spec === "next/navigation") return `${previo}"${spec}.js"`;
    else return todo;
    const objetivo = resolverFuente(base);
    if (!objetivo) return todo;
    let rel = relative(dirname(destinoDe(fuente)), destinoDe(objetivo)).split(sep).join("/");
    if (!rel.startsWith(".")) rel = `./${rel}`;
    return `${previo}${comilla}${rel}${comilla}`;
  });
}

function compilar(dir) {
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) {
      compilar(ruta);
    } else if (/\.tsx?$/.test(entrada.name)) {
      const { outputText } = ts.transpileModule(readFileSync(ruta, "utf8"), {
        fileName: ruta,
        compilerOptions: {
          module: ts.ModuleKind.ESNext,
          target: ts.ScriptTarget.ES2022,
          jsx: ts.JsxEmit.ReactJSX,
          esModuleInterop: true,
        },
      });
      const destino = destinoDe(ruta);
      mkdirSync(dirname(destino), { recursive: true });
      writeFileSync(destino, reescribir(outputText, ruta));
    }
  }
}

compilar(SRC);

/** Importa un módulo de src/, por ejemplo `cargar("lib/citas")`. */
export function cargar(modulo) {
  const fuente = resolverFuente(join(SRC, modulo));
  if (!fuente) throw new Error(`No existe src/${modulo}`);
  return import(pathToFileURL(destinoDe(fuente)).href);
}

