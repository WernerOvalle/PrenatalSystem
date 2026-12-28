// Pruebas de punta a punta sobre el export estático. Requieren `pnpm build` y
// un Chrome o Chromium instalado (o CHROME_PATH).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, resolve } from "node:path";
import { after, before, beforeEach, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { abrirNavegador, buscarChrome } from "./navegador.mjs";

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const chrome = buscarChrome();

function puertoLibre() {
  return new Promise((ok) => {
    const s = createServer().listen(0, () => {
      const { port } = s.address();
      s.close(() => ok(port));
    });
  });
}

// Ayudas que se inyectan en cada página.
function ayudas() {
  const visible = (el) => el && el.getClientRects().length > 0;
  const texto = (el) => el.textContent.replace(/\s+/g, " ").trim();
  window.t = {
    visible,
    texto,
    buscar(selector, contenido, raiz = document) {
      return [...raiz.querySelectorAll(selector)].find((el) => visible(el) && texto(el).includes(contenido));
    },
    clic(selector, contenido, raiz) {
      const el = this.buscar(selector, contenido, raiz);
      if (!el) throw new Error(`No se encontró ${selector} «${contenido}»`);
      el.click();
      return true;
    },
    campo(etiqueta) {
      const label = [...document.querySelectorAll("label")].find(
        (l) => visible(l) && texto(l).startsWith(etiqueta),
      );
      if (!label) throw new Error(`No se encontró el campo «${etiqueta}»`);
      return label.control ?? label.querySelector("input,select");
    },
    escribir(etiqueta, valor) {
      const el = this.campo(etiqueta);
      const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value").set.call(el, valor);
      el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
      return true;
    },
    citas: () => JSON.parse(localStorage.getItem("citas:v1") ?? "[]"),
    fila: (nombre) => [...document.querySelectorAll("main li")].find((li) => texto(li).includes(nombre)),
    hoy() {
      const d = new Date();
      return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, "0")}-${`${d.getDate()}`.padStart(2, "0")}`;
    },
  };
}

describe("MediAgenda en el navegador", { skip: chrome ? false : "No hay Chrome ni Chromium instalado" }, () => {
  let servidor;
  let nav;
  let base;

  const ir = async (ruta, titulo) => {
    await nav.ir(base + ruta);
    await nav.esperar((t) => Boolean(window.t?.buscar("h1", t)), titulo);
  };
  const ver = (t) =>
    nav.esperar((x) => document.body.innerText.toLowerCase().includes(x.toLowerCase()), t);
  const clic = (sel, t) => nav.evaluar((s, x) => window.t.clic(s, x), sel, t);
  const escribir = (e, v) => nav.evaluar((a, b) => window.t.escribir(a, b), e, v);
  const ruta = (r) => nav.esperar((x) => (location.pathname + location.search).startsWith(x), r);

  before(async () => {
    assert.ok(existsSync(resolve(RAIZ, "out/index.html")), "Ejecuta `pnpm build` antes de las pruebas e2e");
    const puerto = await puertoLibre();
    base = `http://localhost:${puerto}`;
    servidor = spawn(process.execPath, ["serve.mjs"], { cwd: RAIZ, env: { ...process.env, PORT: String(puerto) } });
    await new Promise((ok, fallo) => {
      servidor.stdout.once("data", ok);
      servidor.once("exit", (c) => fallo(new Error(`serve.mjs terminó con ${c}`)));
    });
    nav = await abrirNavegador(chrome);
    await nav.cdp("Page.addScriptToEvaluateOnNewDocument", { source: `(${ayudas})()` });
    await nav.viewport(1280, 900);
  });

  after(async () => {
    await nav?.cerrar();
    servidor?.kill();
  });

  beforeEach(async () => {
    nav.errores.length = 0;
    await nav.viewport(1280, 900);
    await ir("/", "Resumen de hoy");
    await nav.evaluar(() => localStorage.clear());
    await ir("/", "Resumen de hoy");
    await nav.esperar(() => window.t.citas().length > 0);
  });

  test("el inicio muestra el resumen y los datos demo", async () => {
    await ver("Indicadores");
    await ver("Agenda del día");
    const n = await nav.evaluar(() => document.querySelectorAll("main [role=progressbar]").length);
    assert.equal(n, 1);
    assert.deepEqual(nav.errores, []);
  });

  test("la navegación de escritorio recorre todas las secciones", async () => {
    const principal = 'nav[aria-label="Principal"] a';
    await clic(principal, "Agenda");
    await ruta("/agenda/");
    await clic(principal, "Pacientes");
    await ver("Pacientes del día");
    await clic(principal, "Reportes");
    await ruta("/reportes/");
    await clic('nav[aria-label="Principal"] button', "Calendarios");
    await nav.esperar(() => Boolean(window.t.buscar('nav[aria-label="Principal"] a', "Pediatría")));
    await clic(principal, "Pediatría");
    await ruta("/calendario/pediatria/");
    await nav.esperar(() => Boolean(window.t.buscar('nav[aria-label="Principal"] button', "Pediatría")));
    await clic(principal, "Inicio");
    await ver("Resumen de hoy");
    assert.deepEqual(nav.errores, []);
  });

  test("crear una cita valida, guarda y avisa", async () => {
    await clic("aside a", "Nueva cita");
    await nav.esperar(() => Boolean(window.t.buscar("h1", "Nueva cita")));
    const antes = await nav.evaluar(() => window.t.citas().length);

    await clic("button", "Guardar cita");
    await ver("Escribe el nombre del paciente.");
    await nav.esperar(() => document.activeElement?.getAttribute("aria-invalid") === "true");
    assert.equal(await nav.evaluar(() => window.t.citas().length), antes);

    await escribir("Nombre del paciente", "Paciente E2E");
    await escribir("Hora de la cita", "16:15");
    await escribir("Categoría", "oftalmologia");
    await escribir("Teléfono del paciente", "12");
    await ver("Escribe un teléfono de 7 a 15 dígitos.");
    await escribir("Teléfono del paciente", "5555 9999");
    await clic("button", "Guardar cita");

    await ruta("/agenda/");
    await ver("Cita de Paciente E2E guardada");
    await nav.esperar(() => Boolean(window.t.fila("Paciente E2E")));
    const guardada = await nav.evaluar(() => window.t.citas()[0]);
    assert.equal(guardada.categoria, "oftalmologia");
    assert.equal(guardada.hora, "16:15");
    assert.equal(guardada.estado, "pendiente");
    assert.deepEqual(nav.errores, []);
  });

  test("un paciente conocido autocompleta sus datos", async () => {
    await ir("/?accion=nueva", "Nueva cita");
    await escribir("Nombre del paciente", "Ana Ejemplo Pérez");
    await nav.esperar(() => window.t.campo("Expediente").value === "DEMO-0001");
    assert.equal(await nav.evaluar(() => window.t.campo("Teléfono del paciente").value), "5555 0101");
  });

  test("reprogramar desde la agenda muestra la cita elegida y la mueve", async () => {
    const objetivo = await nav.evaluar(() => window.t.citas().find((c) => c.nombrePaciente === "Emilio Inventado Soto"));
    await ir(`/agenda/?fecha=${objetivo.fecha}`, " ");
    await nav.esperar(() => Boolean(window.t.fila("Emilio Inventado Soto")));
    await nav.evaluar(() => window.t.clic("a", "Reprogramar", window.t.fila("Emilio Inventado Soto")));
    await nav.esperar(() => Boolean(window.t.buscar('button[aria-pressed="true"]', "Emilio Inventado Soto")));

    await escribir("Nueva fecha", "2030-01-15");
    await escribir("Nueva hora", "10:00");
    await clic("button", "Mover cita");
    await ruta("/agenda/?fecha=2030-01-15");
    await ver("movida al 15/01/30");
    const movida = await nav.evaluar((id) => window.t.citas().find((c) => c.id === id), objetivo.id);
    assert.equal(movida.fecha, "2030-01-15");
    assert.equal(movida.fechaAnterior, objetivo.fecha);
  });

  test("reprogramar exige elegir una cita y filtra sin tildes", async () => {
    await ir("/?accion=reprogramar", "Reprogramar cita");
    await clic("button", "Mover cita");
    await ver("Elige la cita que quieres mover.");
    await escribir("Nombre del paciente", "hector");
    await nav.esperar(() => document.querySelectorAll("form button[aria-pressed]").length === 1);
    await escribir("Nombre del paciente", "zzzz");
    await ver("No hay citas que coincidan");
  });

  test("el nuevo ingreso queda registrado como presente", async () => {
    await ir("/?accion=ingreso", "Nuevo ingreso");
    await escribir("Nombre del paciente", "Ingreso E2E");
    await escribir("Categoría", "prenatal");
    await clic("button", "Registrar ingreso");
    await ruta("/agenda/");
    await ver("Ingreso de Ingreso E2E registrado.");
    const c = await nav.evaluar(() => window.t.citas()[0]);
    assert.equal(c.origen, "nuevo-ingreso");
    assert.equal(c.asistencia, "llego");
  });

  test("la agenda cambia estados, busca, navega días y elimina", async () => {
    await ir("/agenda/", " ");
    const nombre = "Valeria Muestra Ortiz";
    await nav.esperar((n) => Boolean(window.t.fila(n)), nombre);

    await nav.evaluar((n) => window.t.clic("button", "Confirmado", window.t.fila(n)), nombre);
    await nav.evaluar((n) => window.t.clic("button", "Llegó", window.t.fila(n)), nombre);
    const c = await nav.evaluar((n) => window.t.citas().find((x) => x.nombrePaciente === n), nombre);
    assert.equal(c.estado, "confirmado");
    assert.equal(c.asistencia, "llego");

    await escribir("Buscar en el día", "valeria");
    await nav.esperar(() => document.querySelectorAll("main ul > li").length === 1);
    await escribir("Buscar en el día", "nadie-asi");
    await ver("Ninguna cita coincide");
    await clic("button", "Limpiar búsqueda");
    await nav.esperar(() => document.querySelectorAll("main ul > li").length > 1);

    await nav.evaluar((n) => window.t.fila(n).querySelector('button[aria-label^="Eliminar cita"]').click(), nombre);
    await nav.esperar(() => Boolean(window.t.buscar("button", "Sí, eliminar")));
    await clic("button", "Sí, eliminar");
    await ver(`Se eliminó la cita de ${nombre}.`);
    assert.equal(await nav.evaluar((n) => window.t.citas().some((x) => x.nombrePaciente === n), nombre), false);

    await nav.evaluar(() => document.querySelector('button[aria-label="Día siguiente"]').click());
    await nav.esperar(() => location.search.includes("fecha=") && !location.search.includes(window.t.hoy()));
    await clic("button", "Hoy");
    await nav.esperar(() => location.search.includes(window.t.hoy()));

    await clic('[aria-label="Filtrar por categoría"] button', "Prenatal");
    await nav.esperar(() => location.search.includes("cat=prenatal"));
    assert.deepEqual(nav.errores, []);
  });

  test("una fecha inválida en la URL abre hoy y un día vacío muestra su estado", async () => {
    await ir("/agenda/?fecha=nada", " ");
    await nav.esperar(() => window.t.campo("Fecha").value === window.t.hoy());
    await ir("/agenda/?fecha=2031-05-05", " ");
    await ver("No hay citas este día");
  });

  test("pacientes y reportes muestran los datos del día", async () => {
    await ir("/totales/", "Pacientes del día");
    await ver("Total de pacientes");
    await clic("main a", "Pediatría");
    await nav.esperar(() => location.search.includes("cat=pediatria"));

    await ir("/reportes/", "Reportes");
    await ver("Lista de pacientes por categoría");
    await clic("button", "Resumen del día");
    await ver("Confirmados que sí llegaron");
    await nav.evaluar(() => {
      window.impreso = false;
      window.print = () => (window.impreso = true);
    });
    await clic("button", "Imprimir / Guardar PDF");
    assert.equal(await nav.evaluar(() => window.impreso), true);
    assert.deepEqual(nav.errores, []);
  });

  test("el calendario cambia de mes, vuelve a hoy y abre el día", async () => {
    await ir("/calendario/prenatal/", "Prenatal");
    await nav.evaluar(() => document.querySelector('a[aria-label="Mes siguiente"]').click());
    await nav.esperar(() => Boolean(window.t.buscar("main a", "Hoy")));
    await clic("main a", "Hoy");
    await nav.esperar(() => Boolean(document.querySelector('a[aria-current="date"]')));
    await clic('nav[aria-label="Categorías"] a', "Oftalmología");
    await ruta("/calendario/oftalmologia/");
    await nav.esperar(() => Boolean(window.t.buscar("h1", "Oftalmología")));
    await nav.evaluar(() => document.querySelector('a[aria-current="date"]').click());
    await nav.esperar(() => location.pathname === "/agenda/" && location.search.includes("cat=oftalmologia"));
  });

  test("restablecer la demo pide confirmación", async () => {
    const total = await nav.evaluar(() => window.t.citas().length);
    await nav.evaluar(() => localStorage.setItem("citas:v1", "[]"));
    await ir("/", "Resumen de hoy");
    await ver("No hay citas para hoy");
    await clic("button", "Restablecer demo");
    await nav.esperar(() => Boolean(window.t.buscar("button", "Sí, restablecer")));
    await clic("button", "Sí, restablecer");
    await ver("Se restablecieron los datos de ejemplo.");
    assert.equal(await nav.evaluar(() => window.t.citas().length), total);
  });

  test("una ruta inexistente muestra la página 404", async () => {
    await nav.ir(`${base}/no-existe/`);
    await ver("No encontramos esta página");
    await clic("a", "Volver al inicio");
    await ver("Resumen de hoy");
  });

  test("en móvil el menú funciona y ninguna pantalla se desborda", async () => {
    await nav.viewport(320, 800);
    const pantallas = [
      ["/", "Resumen de hoy"],
      ["/?accion=nueva", "Nueva cita"],
      ["/?accion=reprogramar", "Reprogramar cita"],
      ["/?accion=ingreso", "Nuevo ingreso"],
      ["/agenda/", " "],
      ["/totales/", "Pacientes del día"],
      ["/reportes/", "Reportes"],
      ["/reportes/?doc=resumen", "Reportes"],
      ["/calendario/consulta-general/", "Consulta general"],
    ];
    for (const [r, titulo] of pantallas) {
      await ir(r, titulo);
      const desborde = await nav.evaluar(() => document.documentElement.scrollWidth - 320);
      assert.ok(desborde <= 0, `${r} se desborda ${desborde}px`);
    }

    await nav.evaluar(() => document.querySelector('button[aria-label="Abrir menú"]').click());
    await nav.esperar(() => Boolean(window.t.buscar('nav[aria-label="Secciones"] a', "Reportes")));
    await nav.evaluar(() => document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
    await nav.esperar(() => !document.querySelector('nav[aria-label="Secciones"]'));
    await nav.evaluar(() => document.querySelector('button[aria-label="Abrir menú"]').click());
    await nav.esperar(() => Boolean(window.t.buscar('nav[aria-label="Secciones"] a', "Reportes")));
    await clic('nav[aria-label="Secciones"] a', "Reportes");
    await ruta("/reportes/");
    assert.deepEqual(nav.errores, []);
  });
});
