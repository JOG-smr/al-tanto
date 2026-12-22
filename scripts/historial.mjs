// Guarda en datos/precios.json los precios automáticos de los días que falten.
// Así el historial crece en el repositorio, con un solo cambio al día.
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diaEnMadrid, horaEnMadrid } from './lib/horas.mjs';
import { unirPuntos } from './lib/precios.mjs';
import { escribirJson } from './lib/json.mjs';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const HISTORIAL = process.argv[2] ?? join(RAIZ, 'datos', 'precios.json');
const RECOGIDO = process.argv[3] ?? join(RAIZ, '_recogida', 'precios.json');

const texto = await readFile(HISTORIAL, 'utf8');
const { series } = JSON.parse(await readFile(RECOGIDO, 'utf8'));

// Antes de mediodía el precio de hoy aún puede cambiar: se apunta en una pasada posterior.
const hoy = diaEnMadrid();
const yaEsMediodia = horaEnMadrid(new Date()) >= '12:00';
const terminados = Object.fromEntries(Object.entries(series).map(([id, puntos]) => (
  [id, puntos.filter(([dia]) => dia < hoy || yaEsMediodia)]
)));

const nuevo = escribirJson(unirPuntos(JSON.parse(texto), terminados));
if (nuevo === texto) {
  console.log('El historial de precios ya estaba al día.');
} else {
  await writeFile(HISTORIAL, nuevo);
  console.log('Historial de precios actualizado.');
}
