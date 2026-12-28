import assert from "node:assert/strict";
import { test } from "node:test";
import { cargar } from "./cargar.mjs";

const memoria = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (memoria.has(k) ? memoria.get(k) : null),
    setItem: (k, v) => memoria.set(k, String(v)),
  },
  addEventListener() {},
};

const store = await cargar("lib/store");
const { generarDatosDemo } = await cargar("lib/demo");
const { resumenDelDia, totalesDeFecha, CATEGORIAS } = await cargar("lib/citas");
const { hoyISO } = await cargar("lib/fecha");

const guardadas = () => JSON.parse(memoria.get("citas:v1"));

test("el almacenamiento conserva la clave citas:v1 y la estructura de cada cita", () => {
  const nueva = store.crearCita({
    nombrePaciente: "Nueva Paciente",
    expediente: "E-1",
    telefonoPaciente: "",
    telefonoFamiliar: "",
    categoria: "prenatal",
    fecha: "2027-01-10",
    hora: "10:00",
  });

  assert.deepEqual([...memoria.keys()], ["citas:v1"]);
  assert.equal(guardadas().length, generarDatosDemo().length + 1);
  assert.deepEqual(Object.keys(guardadas()[0]).sort(), [
    "asistencia",
    "categoria",
    "creadoEn",
    "estado",
    "expediente",
    "fecha",
    "hora",
    "id",
    "nombrePaciente",
    "origen",
    "telefonoFamiliar",
    "telefonoPaciente",
  ]);

  store.cambiarEstadoCita(nueva.id, "confirmado");
  store.cambiarAsistencia(nueva.id, "llego");
  assert.equal(guardadas()[0].estado, "confirmado");
  assert.equal(guardadas()[0].asistencia, "llego");

  store.reprogramarCita(nueva.id, "2027-01-12", "11:00");
  assert.equal(guardadas()[0].fechaAnterior, "2027-01-10");
  assert.equal(guardadas()[0].estado, "pendiente");

  store.eliminarCita(nueva.id);
  assert.ok(!guardadas().some((c) => c.id === nueva.id));

  const ingreso = store.crearCita({ ...nueva, origen: "nuevo-ingreso" });
  assert.equal(ingreso.asistencia, "llego");

  store.restablecerDatosDemo();
  assert.equal(guardadas().length, generarDatosDemo().length);
});

test("los datos demo cubren todas las categorías y el resumen cuenta cada cita una vez", () => {
  const demo = generarDatosDemo();
  const hoy = hoyISO();
  const { porCategoria } = totalesDeFecha(demo, hoy);
  for (const c of CATEGORIAS) assert.ok(porCategoria[c.slug] > 0, c.slug);

  const { fecha, ...grupos } = resumenDelDia(demo, hoy);
  assert.equal(fecha, hoy);
  const total = Object.values(grupos).reduce((s, g) => s + g.length, 0);
  assert.equal(total, demo.filter((c) => c.fecha === hoy).length);
});
