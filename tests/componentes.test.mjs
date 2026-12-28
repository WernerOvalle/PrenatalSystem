import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { cargar } from "./cargar.mjs";
import { cita } from "./fabrica.mjs";

const ui = await cargar("components/ui");
const { CitaFila } = await cargar("components/CitaFila");
const { Calendario } = await cargar("components/Calendario");
const { SelectorFecha } = await cargar("components/SelectorFecha");
const { HojaLista } = await cargar("components/HojaLista");
const { default: NotFound } = await cargar("app/not-found");
const { hoyISO, mesActual, mesSiguiente } = await cargar("lib/fecha");

const html = (C, props) => renderToStaticMarkup(h(C, props));

test("los campos inválidos se anuncian con aria-invalid", () => {
  assert.match(html(ui.Input, { invalid: true }), /aria-invalid="true"/);
  assert.match(html(ui.Select, { invalid: true }), /aria-invalid="true"/);
  assert.doesNotMatch(html(ui.Input, {}), /aria-invalid/);
});

test("la barra de progreso es accesible", () => {
  const out = html(ui.BarraProgreso, { valor: 40, label: "Asistencia" });
  assert.match(out, /role="progressbar"/);
  assert.match(out, /aria-valuenow="40"/);
  assert.match(out, /width:40%/);
});

test("la fila de cita muestra categoría y acciones con texto", () => {
  const out = html(CitaFila, { cita: cita({ nombrePaciente: "Ana Ejemplo", categoria: "pediatria" }) });
  assert.match(out, /Pediatría/);
  assert.match(out, /Confirmación/);
  assert.match(out, />No contestó</);
  assert.match(out, /aria-label="Eliminar cita de Ana Ejemplo"/);
  assert.match(out, /href="tel:55550000"/);
});

test("el calendario describe cada día y ofrece volver a hoy", () => {
  const { anio, mes } = mesActual();
  const actual = html(Calendario, { categoria: "prenatal", anio, mes, conteo: { [hoyISO()]: 2 } });
  assert.match(actual, /aria-current="date"/);
  assert.match(actual, /hoy: 2 citas agendadas/);
  assert.doesNotMatch(actual, />Hoy</);

  const otro = mesSiguiente(anio, mes);
  assert.match(html(Calendario, { categoria: "prenatal", ...otro, conteo: {} }), />Hoy</);
});

test("el selector de fecha desactiva Hoy cuando ya está en hoy", () => {
  const out = html(SelectorFecha, { fecha: hoyISO(), onCambiar() {} });
  assert.match(out, /aria-label="Día anterior"/);
  assert.match(out, /aria-label="Día siguiente"/);
  assert.match(out, /<button[^>]*disabled=""[^>]*>Hoy<\/button>/);
});

test("las tablas del reporte se pueden desplazar en pantallas pequeñas", () => {
  const c = cita();
  assert.match(html(HojaLista, { citas: [c], fecha: c.fecha }), /class="tabla-hoja"><table>/);
});

test("la página 404 vuelve al inicio", () => {
  const out = html(NotFound);
  assert.match(out, /No encontramos esta página/);
  assert.match(out, /href="\/"/);
});
