// Recoge titulares y precios de todas las fuentes y los deja en _recogida/.
// GitHub lo ejecuta cada hora; en local: node scripts/recoger.mjs
// Si una fuente falla, las demás siguen, y al final siempre se publica algo.
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FUENTES } from './fuentes.mjs';
import { agrupar } from './lib/agrupar.mjs';
import { iso } from './lib/horas.mjs';
import { LECTORES } from './lib/lectores/todos.mjs';
import { FUENTES_DE_PRECIOS } from './lib/precios.mjs';
import { prepararTitulares, titularesRescatados } from './lib/preparar.mjs';
import { descargar, descargarJson, porTurnos } from './lib/red.mjs';

const RAIZ = resolve(fileURLToPath(new URL('..', import.meta.url)));
const SALIDA = join(RAIZ, '_recogida');
const PUBLICADO = process.env.URL_ANTERIOR ?? 'https://jog-smr.github.io/al-tanto/datos/';
const A_LA_VEZ = 8;

const ahora = new Date();
const herramientas = { ahora, descargar, descargarJson, claveDeGitHub: process.env.GITHUB_TOKEN };

/** Prueba las direcciones de la fuente por orden hasta que una funciona. */
async function leerFuente(fuente) {
  const direcciones = [fuente.url].flat();
  let ultimoError;
  for (const url of direcciones) {
    try {
      return await LECTORES[fuente.lector]({ ...fuente, url }, herramientas);
    } catch (error) {
      ultimoError = error;
    }
  }
  throw ultimoError;
}

/** Hace una lectura y anota si ha ido bien, cuánto ha tardado y cuántos datos trae. */
async function anotar({ id, nombre, tipo, tema, web }, leer) {
  const inicio = Date.now();
  const ficha = { id, nombre, tipo, tema, web, ok: true, titulares: 0, ms: 0, error: null };
  let resultado = null;
  try {
    resultado = await leer();
  } catch (error) {
    ficha.ok = false;
    // Un fallo nuestro al interpretar la respuesta también llega aquí: se dice sin tecnicismos.
    ficha.error = ['ErrorDeFuente', 'NoEsUnCanal'].includes(error.name) ? error.message : 'Formato inesperado';
    if (process.env.DETALLES) console.error(id, error);
  }
  ficha.ms = Date.now() - inicio;
  return { ficha, resultado };
}

async function leerPublicado(archivo) {
  try {
    return await descargarJson(new URL(archivo, PUBLICADO), { reintentos: 0, siNoExiste: null });
  } catch {
    return null;
  }
}

async function guardar(archivo, datos) {
  await writeFile(join(SALIDA, archivo), JSON.stringify(datos));
}

function resumir(fichas) {
  const compacto = fichas.map(({ id, ok, titulares, error }) => (ok ? `${id}:${titulares}` : `${id}:NO ${error}`)).join(' | ');
  // GitHub enseña esta línea como nota de la ejecución.
  console.log(`::notice title=Fuentes::${compacto.replace(/%/g, '%25').replace(/\r?\n/g, ' ')}`);
  const filas = fichas.map((ficha) => `| ${ficha.nombre} (${ficha.id}) | ${ficha.ok ? 'Sí' : `No: ${ficha.error}`} | ${ficha.titulares} | ${ficha.ms} ms |`);
  return ['## Fuentes', '', '| Fuente | Funciona | Titulares | Tiempo |', '| --- | --- | --- | --- |', ...filas, ''].join('\n');
}

await mkdir(SALIDA, { recursive: true });

const [directoAnterior, luzAnterior, lecturas, lecturasDePrecios] = await Promise.all([
  leerPublicado('directo.json'),
  leerPublicado('luz.json'),
  porTurnos(FUENTES.map((fuente) => () => anotar(fuente, async () => prepararTitulares(await leerFuente(fuente), fuente, ahora))), A_LA_VEZ),
  porTurnos(FUENTES_DE_PRECIOS.map((fuente) => () => anotar(fuente, () => fuente.leer(herramientas)))),
]);

const titulares = [];
lecturas.forEach(({ ficha, resultado }) => {
  ficha.titulares = resultado?.length ?? 0;
  titulares.push(...(resultado ?? []));
});
// Un medio ha fallado si no ha respondido ninguna de sus secciones.
const conRespuesta = new Set(lecturas.filter(({ ficha }) => ficha.ok).map(({ ficha }) => ficha.nombre));
const sinRespuesta = new Set(FUENTES.map(({ nombre }) => nombre).filter((nombre) => !conRespuesta.has(nombre)));
titulares.push(...titularesRescatados(directoAnterior, sinRespuesta, ahora));

const series = {};
let luz = null;
lecturasDePrecios.forEach(({ ficha, resultado }) => {
  Object.assign(series, resultado?.series);
  luz = resultado?.luz ?? luz;
  ficha.titulares = Object.keys(resultado?.series ?? {}).length;
});

const actualizado = iso(ahora);
const fichas = [...lecturas, ...lecturasDePrecios].map(({ ficha }) => ficha);
await guardar('directo.json', { actualizado, noticias: agrupar(titulares) });
await guardar('precios.json', { actualizado, series });
await guardar('fuentes.json', { actualizado, fuentes: fichas });
// La luz de ayer no sirve hoy: la pantalla mira la fecha y, si no es la de hoy, no la enseña.
if (luz ?? luzAnterior) await guardar('luz.json', luz ?? luzAnterior);

const resumen = resumir(fichas);
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, resumen);
console.log(`${titulares.length} titulares de ${fichas.filter(({ ok }) => ok).length} de ${fichas.length} fuentes.`);
