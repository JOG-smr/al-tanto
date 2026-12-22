// Monta en _sitio/ la web completa: la app (www), los informes (datos) y lo recogido (_recogida).
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { canalDeAvisos, canalDeInformes, crearBusqueda, crearIndice } from './lib/indices.mjs';
import { iso } from './lib/horas.mjs';
import { unirPuntos } from './lib/precios.mjs';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SITIO = join(RAIZ, '_sitio');
const DATOS = join(SITIO, 'datos');
const RECOGIDA = join(RAIZ, '_recogida');

const leerJson = async (archivo) => JSON.parse(await readFile(archivo, 'utf8'));

/** Lo recogido puede faltar si se construye en local sin recoger antes. */
async function leerRecogido(archivo) {
  try {
    return await leerJson(join(RECOGIDA, archivo));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.warn(`Falta _recogida/${archivo}: se publica sin él.`);
    return null;
  }
}

async function leerInformes() {
  const carpeta = join(RAIZ, 'datos', 'informes');
  const archivos = (await readdir(carpeta)).filter((nombre) => /^\d{4}-\d{2}-\d{2}\.json$/.test(nombre));
  // Del más nuevo al más antiguo.
  return Promise.all(archivos.sort().reverse().map((nombre) => leerJson(join(carpeta, nombre))));
}

const ahora = new Date();
await rm(SITIO, { recursive: true, force: true });
await cp(join(RAIZ, 'www'), SITIO, { recursive: true });
await mkdir(join(DATOS, 'informes'), { recursive: true });

const escribir = (archivo, datos) => writeFile(join(DATOS, archivo), JSON.stringify(datos));

const informes = await leerInformes();
const { avisos } = await leerJson(join(RAIZ, 'datos', 'avisos.json'));
await Promise.all(informes.map((informe) => escribir(join('informes', `${informe.fecha}.json`), informe)));
await escribir('avisos.json', { avisos });
await escribir('indice.json', crearIndice(informes, ahora));
await escribir('busqueda.json', crearBusqueda(informes));

for (const archivo of ['directo.json', 'luz.json', 'fuentes.json']) {
  const datos = await leerRecogido(archivo);
  if (datos) await escribir(archivo, datos);
}
const historial = await leerJson(join(RAIZ, 'datos', 'precios.json'));
const recogidos = await leerRecogido('precios.json');
await escribir('precios.json', {
  actualizado: recogidos?.actualizado ?? iso(ahora),
  ...unirPuntos(historial, recogidos?.series ?? {}, { reemplazar: true }),
});

await writeFile(join(SITIO, 'avisos.xml'), canalDeAvisos(avisos, ahora));
await writeFile(join(SITIO, 'informes.xml'), canalDeInformes(informes, ahora));
// Sin este archivo, GitHub Pages se saltaría las carpetas que empiezan por guion bajo.
await writeFile(join(SITIO, '.nojekyll'), '');

console.log(`Web montada en _sitio/ con ${informes.length} informes y ${avisos.length} avisos.`);
