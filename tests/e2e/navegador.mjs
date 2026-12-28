// Cliente mínimo de Chrome DevTools por tubería, sin dependencias externas.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";

const CANDIDATOS = [
  "google-chrome",
  "google-chrome-stable",
  "chromium",
  "chromium-browser",
  "chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

export function buscarChrome() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const c of CANDIDATOS) {
    if (c.includes("/") || c.includes("\\")) {
      if (existsSync(c)) return c;
      continue;
    }
    for (const dir of (process.env.PATH ?? "").split(delimiter)) {
      if (dir && existsSync(join(dir, c))) return join(dir, c);
    }
  }
  return null;
}

export async function abrirNavegador(binario) {
  const perfil = mkdtempSync(join(tmpdir(), "mediagenda-chrome-"));
  const proceso = spawn(
    binario,
    [
      "--headless=new",
      "--remote-debugging-pipe",
      `--user-data-dir=${perfil}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu",
      "--no-sandbox",
      "about:blank",
    ],
    { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] },
  );
  const [, , , entrada, salida] = proceso.stdio;

  let id = 0;
  let buffer = "";
  const pendientes = new Map();
  const oyentes = [];

  salida.setEncoding("utf8");
  salida.on("data", (trozo) => {
    buffer += trozo;
    let fin;
    while ((fin = buffer.indexOf("\0")) !== -1) {
      const msg = JSON.parse(buffer.slice(0, fin));
      buffer = buffer.slice(fin + 1);
      if (msg.id && pendientes.has(msg.id)) {
        const { ok, fallo } = pendientes.get(msg.id);
        pendientes.delete(msg.id);
        if (msg.error) fallo(new Error(msg.error.message));
        else ok(msg.result);
      } else if (msg.method) {
        for (const o of oyentes) o(msg);
      }
    }
  });

  const enviar = (method, params = {}, sessionId) =>
    new Promise((ok, fallo) => {
      id += 1;
      pendientes.set(id, { ok, fallo });
      entrada.write(`${JSON.stringify({ id, method, params, sessionId })}\0`);
    });

  const { targetId } = await enviar("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await enviar("Target.attachToTarget", { targetId, flatten: true });
  const cdp = (method, params) => enviar(method, params, sessionId);

  const errores = [];
  oyentes.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Runtime.exceptionThrown") {
      const d = m.params.exceptionDetails;
      errores.push(d.exception?.description ?? d.text);
    }
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") {
      errores.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
    }
  });

  await cdp("Page.enable");
  await cdp("Runtime.enable");

  async function evaluar(fn, ...args) {
    const r = await cdp("Runtime.evaluate", {
      expression: `(${fn})(...${JSON.stringify(args)})`,
      awaitPromise: true,
      returnByValue: true,
    });
    if (r.exceptionDetails) {
      throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    }
    return r.result.value;
  }

  async function esperar(fn, ...args) {
    const limite = Date.now() + 8000;
    let ultimo;
    while (Date.now() < limite) {
      try {
        ultimo = await evaluar(fn, ...args);
        if (ultimo) return ultimo;
      } catch (e) {
        ultimo = e.message;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    const texto = await evaluar(() => `${location.href}\n${document.body.innerText.slice(0, 600)}`).catch(() => "");
    throw new Error(`Tiempo agotado esperando ${fn} ${JSON.stringify(args)} (${ultimo})\n${texto}`);
  }

  return {
    cdp,
    errores,
    evaluar,
    esperar,
    async viewport(width, height) {
      await cdp("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    },
    async ir(url) {
      await cdp("Page.navigate", { url });
      await esperar((u) => location.href === new URL(u).href && document.readyState === "complete", url);
    },
    async cerrar() {
      const salio = new Promise((r) => (proceso.exitCode !== null ? r() : proceso.once("exit", r)));
      enviar("Browser.close").catch(() => proceso.kill());
      const forzar = setTimeout(() => proceso.kill("SIGKILL"), 3000);
      await salio;
      clearTimeout(forzar);
      try {
        rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
      } catch {
        // El perfil temporal puede quedar ocupado un instante; no afecta a las pruebas.
      }
    },
  };
}
