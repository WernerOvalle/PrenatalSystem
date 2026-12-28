import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cargar } from "./cargar.mjs";
import { cita } from "./fabrica.mjs";

const f = await cargar("lib/fecha");
const c = await cargar("lib/citas");
const { nuevoId } = await cargar("lib/id");

describe("fechas y calendario", () => {
  test("formatea fechas y horas", () => {
    assert.equal(f.formatFechaLarga("2026-08-05"), "5 Agosto 2026");
    assert.equal(f.formatFechaCorta("2026-08-05"), "05/08/26");
    assert.equal(f.formatFechaLarga(""), "—");
    assert.equal(f.formatHora("00:05"), "12:05 AM");
    assert.equal(f.formatHora("12:00"), "12:00 PM");
    assert.equal(f.formatHora("15:30"), "3:30 PM");
    assert.equal(f.formatHora(undefined), "—");
  });

  test("navega entre meses", () => {
    assert.deepEqual(f.parseMesISO("2026-08"), { anio: 2026, mes: 7 });
    assert.deepEqual(f.parseMesISO("2026-13"), f.mesActual());
    assert.deepEqual(f.mesAnterior(2026, 0), { anio: 2025, mes: 11 });
    assert.deepEqual(f.mesSiguiente(2026, 11), { anio: 2027, mes: 0 });
    assert.equal(f.aMesISO(2026, 0), "2026-01");
  });

  test("la rejilla mensual empieza en domingo y contiene todo el mes", () => {
    const semanas = f.matrizMes(2026, 1);
    assert.ok(semanas.every((s) => s.length === 7));
    assert.equal(f.parseFecha(semanas[0][0].iso).getDay(), 0);
    assert.equal(semanas.flat().filter((d) => d.esDelMes).length, 28);
  });
});

describe("citas", () => {
  const dia = "2026-12-28";
  const citas = [
    cita({ nombrePaciente: "Sin hora", hora: undefined }),
    cita({ nombrePaciente: "Confirmada", hora: "09:00", estado: "confirmado" }),
    cita({ nombrePaciente: "Pendiente", hora: "09:00" }),
    cita({ nombrePaciente: "Cancelada", hora: "08:00", estado: "cancelado" }),
    cita({ nombrePaciente: "Niño", hora: "10:00", categoria: "pediatria" }),
  ];

  test("ordena la agenda por hora y prioridad", () => {
    assert.deepEqual(
      c.ordenarAgenda(citas).map((x) => x.nombrePaciente),
      ["Cancelada", "Pendiente", "Confirmada", "Niño", "Sin hora"],
    );
  });

  test("cuenta citas activas por día y categoría", () => {
    assert.deepEqual(c.conteoPorDia(citas, 2026, 11), { [dia]: 4 });
    assert.deepEqual(c.conteoPorDia(citas, 2026, 11, "pediatria"), { [dia]: 1 });
    const t = c.totalesDeFecha(citas, dia);
    assert.equal(t.total, 4);
    assert.equal(t.porCategoria.prenatal, 3);
    assert.equal(c.pendientesDeHoy(citas, dia), 3);
  });

  test("agrupa por categoría omitiendo las vacías", () => {
    assert.deepEqual(c.citasPorCategoria(citas, dia).map((g) => g.meta.slug), ["pediatria", "prenatal"]);
  });

  test("el resumen cruza confirmación y asistencia", () => {
    const r = c.resumenDelDia(
      [
        cita({ estado: "confirmado", asistencia: "llego" }),
        cita({ estado: "pendiente", asistencia: "llego" }),
        cita({ estado: "confirmado", asistencia: "no-llego" }),
        cita({ estado: "no-contesto", asistencia: "no-llego" }),
        cita({ origen: "nuevo-ingreso", asistencia: "llego" }),
        cita({}),
        cita({ estado: "cancelado" }),
      ],
      dia,
    );
    for (const [k, v] of Object.entries(r)) if (k !== "fecha") assert.equal(v.length, 1, k);
  });

  test("valida categorías y genera identificadores únicos", () => {
    assert.ok(c.esCategoria("oftalmologia"));
    assert.ok(!c.esCategoria("otra"));
    assert.notEqual(nuevoId(), nuevoId());
  });
});
