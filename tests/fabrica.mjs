let n = 0;

export function cita(datos = {}) {
  n += 1;
  return {
    id: `c${n}`,
    nombrePaciente: "Paciente Prueba",
    expediente: "EXP-1",
    telefonoPaciente: "5555 0000",
    telefonoFamiliar: "",
    categoria: "prenatal",
    fecha: "2026-12-28",
    hora: "09:00",
    estado: "pendiente",
    asistencia: "sin-registro",
    origen: "agendada",
    creadoEn: "2026-12-01T10:00:00.000Z",
    ...datos,
  };
}
