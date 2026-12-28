import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { cargar } from "./cargar.mjs";
import { cita } from "./fabrica.mjs";

const p = await cargar("lib/presentacion");
const { hoyISO } = await cargar("lib/fecha");

const HOY = "2026-12-28";

describe("texto y cifras", () => {
  test("la búsqueda ignora tildes y mayúsculas", () => {
    assert.equal(p.normalizarTexto("  Sofía PÉREZ "), "sofia perez");
    assert.ok(p.coincideTexto("Sofía Ficticia", "SOFIA"));
    assert.ok(p.coincideTexto("Cualquiera", "  "));
    assert.ok(!p.coincideTexto("Sofía", "luis"));
  });

  test("plural concuerda con la cantidad", () => {
    assert.equal(p.plural(1, "cita"), "1 cita");
    assert.equal(p.plural(0, "cita"), "0 citas");
    assert.equal(p.plural(2, "cita agendada", "citas agendadas"), "2 citas agendadas");
  });

  test("porcentaje se mantiene entre 0 y 100", () => {
    assert.equal(p.porcentaje(1, 3), 33);
    assert.equal(p.porcentaje(5, 0), 0);
    assert.equal(p.porcentaje(9, 3), 100);
    assert.equal(p.porcentaje(-1, 3), 0);
  });
});

describe("fechas", () => {
  test("solo acepta fechas reales", () => {
    assert.ok(p.esFechaValida("2028-02-29"));
    assert.ok(!p.esFechaValida("2026-02-30"));
    assert.ok(!p.esFechaValida("28/12/2026"));
    assert.ok(!p.esFechaValida(null));
  });

  test("un ?fecha= inválido vuelve a hoy", () => {
    assert.equal(p.fechaDeParametro(HOY), HOY);
    assert.equal(p.fechaDeParametro("basura"), hoyISO());
    assert.equal(p.fechaDeParametro(null), hoyISO());
  });

  test("sumarDias cruza meses y años", () => {
    assert.equal(p.sumarDias("2026-12-31", 1), "2027-01-01");
    assert.equal(p.sumarDias("2026-03-01", -1), "2026-02-28");
  });

  test("etiquetas de día", () => {
    assert.equal(p.diaDeLaSemana(HOY), "Lunes");
    assert.equal(p.etiquetaRelativa(HOY, HOY), "Hoy");
    assert.equal(p.etiquetaRelativa("2026-12-29", HOY), "Mañana");
    assert.equal(p.etiquetaRelativa("2026-12-27", HOY), "Ayer");
    assert.equal(p.etiquetaRelativa("2027-01-15", HOY), null);
  });

  test("valida horas", () => {
    assert.ok(p.esHoraValida("23:59"));
    assert.ok(!p.esHoraValida("24:00"));
    assert.ok(!p.esHoraValida(""));
  });
});

describe("formulario de cita", () => {
  const valido = {
    nombrePaciente: "Ana Ejemplo",
    fecha: HOY,
    hora: "10:30",
    telefonoPaciente: "5555 0101",
    telefonoFamiliar: "",
    categoria: "pediatria",
  };

  test("acepta datos completos", () => {
    assert.deepEqual(p.validarFormulario(valido), {});
  });

  test("marca todos los campos obligatorios", () => {
    const errores = p.validarFormulario({
      nombrePaciente: " ",
      fecha: "",
      hora: "",
      telefonoPaciente: "",
      telefonoFamiliar: "",
      categoria: "",
    });
    assert.deepEqual(Object.keys(errores).sort(), ["categoria", "fecha", "hora", "nombrePaciente"]);
  });

  test("el nuevo ingreso no pide fecha", () => {
    const errores = p.validarFormulario({ ...valido, fecha: undefined, hora: "" }, "ingreso");
    assert.deepEqual(errores, { hora: "Anota la hora en que llegó." });
  });

  test("valida teléfonos opcionales", () => {
    assert.equal(p.errorTelefono(""), null);
    assert.equal(p.errorTelefono("+502 5555-0101"), null);
    assert.ok(p.errorTelefono("123"));
    assert.ok(p.errorTelefono("abc12345678"));
    const errores = p.validarFormulario({ ...valido, telefonoFamiliar: "12" });
    assert.ok(errores.telefonoFamiliar);
  });

  test("recupera los datos más recientes de un paciente conocido", () => {
    const citas = [
      cita({ nombrePaciente: "Sofía Ramos", expediente: "A-1", telefonoPaciente: "5555 1111" }),
      cita({
        nombrePaciente: "Sofía Ramos",
        expediente: "",
        telefonoPaciente: "5555 2222",
        telefonoFamiliar: "5555 3333",
        creadoEn: "2026-12-10T10:00:00.000Z",
      }),
    ];
    assert.deepEqual(p.datosDePaciente(citas, "sofia ramos"), {
      expediente: "A-1",
      telefonoPaciente: "5555 2222",
      telefonoFamiliar: "5555 3333",
    });
    assert.equal(p.datosDePaciente(citas, "Sofía"), null);
    assert.equal(p.datosDePaciente(citas, ""), null);
  });
});

describe("reprogramación", () => {
  const pasadaVieja = cita({ fecha: "2026-12-01" });
  const pasada = cita({ fecha: "2026-12-27" });
  const hoyTarde = cita({ fecha: HOY, hora: "15:00" });
  const hoyTemprano = cita({ fecha: HOY, hora: "08:00" });
  const futura = cita({ fecha: "2027-01-05", nombrePaciente: "Héctor Molina", categoria: "pediatria" });
  const cancelada = cita({ fecha: HOY, estado: "cancelado" });
  const citas = [pasadaVieja, futura, hoyTarde, cancelada, pasada, hoyTemprano];

  test("muestra primero las próximas y excluye las canceladas", () => {
    const { visibles, total } = p.citasParaReprogramar(citas, { hoy: HOY });
    assert.equal(total, 5);
    assert.deepEqual(
      visibles.map((c) => c.id),
      [hoyTemprano, hoyTarde, futura, pasada, pasadaVieja].map((c) => c.id),
    );
  });

  test("filtra por nombre sin tildes y por categoría", () => {
    assert.deepEqual(p.citasParaReprogramar(citas, { hoy: HOY, nombre: "hector" }).visibles, [futura]);
    assert.deepEqual(p.citasParaReprogramar(citas, { hoy: HOY, categoria: "pediatria" }).visibles, [futura]);
  });

  test("la cita elegida siempre está visible", () => {
    const { visibles } = p.citasParaReprogramar(citas, { hoy: HOY, limite: 2, seleccionada: pasadaVieja.id });
    assert.equal(visibles[0].id, pasadaVieja.id);
    assert.equal(visibles.length, 3);
  });

  test("valida la nueva fecha y hora", () => {
    assert.deepEqual(Object.keys(p.validarReprogramacion(undefined, "", "")).sort(), ["cita", "fecha", "hora"]);
    assert.ok(p.validarReprogramacion(hoyTemprano, HOY, "08:00").hora);
    assert.deepEqual(p.validarReprogramacion(hoyTemprano, HOY, "09:00"), {});
  });
});

describe("agenda e indicadores", () => {
  const citas = [
    cita({ nombrePaciente: "Ana", hora: "11:00", estado: "confirmado", asistencia: "llego" }),
    cita({ nombrePaciente: "Luis", hora: "08:00", expediente: "X-9" }),
    cita({ nombrePaciente: "Eva", hora: "09:00", estado: "no-contesto", asistencia: "no-llego" }),
    cita({ nombrePaciente: "Juan", hora: "07:00", estado: "cancelado", asistencia: "llego" }),
    cita({ nombrePaciente: "Otro", fecha: "2026-12-29" }),
  ];

  test("los indicadores excluyen las canceladas", () => {
    assert.deepEqual(p.indicadoresDeFecha(citas, HOY), {
      activas: 3,
      pendientes: 1,
      confirmadas: 1,
      llegaron: 1,
      noLlegaron: 1,
      canceladas: 1,
      asistencia: 33,
    });
  });

  test("la vista previa respeta el orden y el límite", () => {
    assert.deepEqual(p.vistaPreviaAgenda(citas, HOY, 2).map((c) => c.nombrePaciente), ["Luis", "Eva"]);
  });

  test("busca en la agenda por nombre, expediente o teléfono", () => {
    assert.equal(p.filtrarAgenda(citas, "").length, citas.length);
    assert.deepEqual(p.filtrarAgenda(citas, "x-9").map((c) => c.nombrePaciente), ["Luis"]);
    assert.equal(p.filtrarAgenda(citas, "5555").length, citas.length);
    assert.equal(p.filtrarAgenda(citas, "zzz").length, 0);
  });
});

describe("navegación", () => {
  test("detecta la ruta activa con o sin barra final", () => {
    assert.ok(p.esRutaActiva("/", "/"));
    assert.ok(!p.esRutaActiva("/agenda/", "/"));
    assert.ok(p.esRutaActiva("/agenda", "/agenda/"));
    assert.ok(p.esRutaActiva("/agenda/", "/agenda/?fecha=2026-12-28"));
    assert.ok(!p.esRutaActiva("/calendario/prenatal/", "/calendario/pediatria/"));
  });
});
