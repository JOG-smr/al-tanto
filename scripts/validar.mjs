// Revisa los informes, los avisos y los precios antes de publicarlos.
// Todos:    node scripts/validar.mjs
// Uno solo: node scripts/validar.mjs datos/informes/2026-12-22.json
import { readFile, readdir } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { revisarAvisos, revisarInforme, revisarPrecios } from './lib/revisar.mjs';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const INFORMES = join(RAIZ, 'datos', 'informes');

async function todosLosArchivos() {
  const informes = (await readdir(INFORMES)).filter((nombre) => !nombre.startsWith('.')).sort();
  return [...informes.map((nombre) => join(INFORMES, nombre)), join(RAIZ, 'datos', 'avisos.json'), join(RAIZ, 'datos', 'precios.json')];
}

async function revisar(archivo) {
  let datos;
  try {
    datos = JSON.parse(await readFile(archivo, 'utf8'));
  } catch (error) {
    return [`no se puede leer: ${error.message}`];
  }
  if (basename(archivo) === 'avisos.json') return revisarAvisos(datos);
  if (basename(archivo) === 'precios.json') return revisarPrecios(datos);
  if (basename(dirname(archivo)) === 'informes') return revisarInforme(datos, basename(archivo));
  return ['no es un informe, ni avisos.json, ni precios.json'];
}

const archivos = process.argv.length > 2 ? process.argv.slice(2).map((ruta) => resolve(ruta)) : await todosLosArchivos();
let errores = 0;
for (const archivo of archivos) {
  for (const problema of await revisar(archivo)) {
    errores += 1;
    console.error(`${relative(RAIZ, archivo)}: ${problema}`);
  }
}
console.log(errores === 0 ? `Todo correcto en ${archivos.length} archivos.` : `Hay ${errores} errores.`);
process.exitCode = errores === 0 ? 0 : 1;
