import assert from "node:assert/strict";
import { test } from "node:test";
import { cargar } from "./cargar.mjs";

const a = await cargar("lib/avisos");

test("publica, limita y cierra avisos", () => {
  let cambios = 0;
  const salir = a.suscribirAvisos(() => cambios++);

  const ids = [1, 2, 3, 4].map((i) => a.avisar(`Aviso ${i}`));
  assert.deepEqual(a.leerAvisos().map((x) => x.mensaje), ["Aviso 2", "Aviso 3", "Aviso 4"]);
  assert.equal(a.leerAvisos()[0].tipo, "exito");

  a.cerrarAviso(ids[1]);
  assert.equal(a.leerAvisos().length, 2);
  assert.equal(cambios, 5);

  salir();
  a.avisar("Silencioso", "info");
  assert.equal(cambios, 5);
  assert.equal(a.leerAvisos().at(-1).tipo, "info");
  assert.deepEqual(a.leerAvisosServidor(), []);
});
