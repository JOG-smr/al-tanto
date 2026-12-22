// Arranque de la app: qué vista toca según la dirección y actualización sola.
import { MINUTOS_ENTRE_REVISIONES } from './config.js';
import { SinSenal, leerAvisos, leerIndice, olvidar } from './datos.js';
import { crear } from './dom.js';
import { fechaCorta } from './fechas.js';
import { leerRuta, rutaDelInforme } from './rutas.js';
import { prepararAvisos } from './avisos.js';
import { prepararBuscador } from './buscar.js';
import { prepararPestanas } from './pestanas.js';
import { crearEspera, crearSenal, crearSinSenal } from './senal.js';
import { abrirAyuda } from './ayuda.js';
import { abrirDias } from './dias.js';
import { abrirDirecto } from './directo.js';
import { abrirInforme } from './informe.js';
import { abrirPrecios } from './abrir-precios.js';

const MINUTO = 60 * 1000;
const ESPERA_ANTES_DE_AVISAR = 150; // Si los datos llegan antes, enseñar "Cargando" solo sería un parpadeo.

const VISTAS = {
  informe: abrirInforme,
  directo: abrirDirecto,
  precios: abrirPrecios,
  dias: abrirDias,
  'como-funciona': abrirAyuda,
  desconocida: abrirDesconocida,
};

const contenido = document.querySelector('#contenido');
const novedad = document.querySelector('#novedad');
const avisos = prepararAvisos(document.querySelector('#avisos'));
const pestanas = prepararPestanas(document.querySelector('#pestanas'));
prepararBuscador(document.querySelector('#abrir-buscador'));

/**
 * Lo que se está viendo. Cada vista devuelve { titulo, nodo } y, si le hace falta: dia, pestanas(),
 * senalar(id), cadaMinuto(ahora) y actualizar().
 */
let vista = null;
let navegacion = 0; // Cuenta las veces que se cambia de vista, para descartar las respuestas que llegan tarde.
let ultimoInforme = null;

async function navegar() {
  const ruta = leerRuta(location.hash);
  if (!ruta) return; // Es un ancla normal, no una vista.
  if (ruta.id && ruta.dia === vista?.dia) return vista.senalar(ruta.id);

  const esta = ++navegacion;
  const espera = setTimeout(() => contenido.replaceChildren(crearEspera()), ESPERA_ANTES_DE_AVISAR);
  let nueva;
  try {
    nueva = await VISTAS[ruta.vista](ruta);
  } catch (error) {
    if (!(error instanceof SinSenal)) console.error(error);
    nueva = { titulo: 'Sin señal', nodo: crearSinSenal(navegar), actualizar: navegar };
  }
  clearTimeout(espera);
  if (esta === navegacion) mostrar(nueva, ruta);
}

function mostrar(nueva, ruta) {
  const esLaPrimera = vista === null;
  vista = nueva;
  contenido.replaceChildren(vista.nodo);
  document.title = `${vista.titulo} | Al tanto`;
  marcarSeccion(ruta);
  avisos.desplegar(ruta.vista === 'informe'); // En las demás vistas ocuparía media pantalla.
  pintarPestanas();
  if (vista.dia >= ultimoInforme) novedad.replaceChildren();

  scrollTo(0, 0);
  if (ruta.id && vista.senalar?.(ruta.id)) return;
  // Al entrar no se toca el foco: lo primero al pulsar Tab tiene que ser "Saltar al contenido".
  if (!esLaPrimera) contenido.querySelector('h1')?.focus({ preventScroll: true });
}

function marcarSeccion({ vista: nombre }) {
  const seccion = nombre === 'dias' ? 'informe' : nombre;
  for (const enlace of document.querySelectorAll('#secciones a')) {
    if (leerRuta(enlace.hash).vista !== seccion) enlace.removeAttribute('aria-current');
    else enlace.setAttribute('aria-current', nombre === 'dias' ? 'true' : 'page');
  }
}

async function pintarPestanas() {
  if (!vista?.pestanas) return pestanas.ocultar();
  const { dias } = await leerIndice();
  ultimoInforme ??= dias[0]?.fecha ?? null;
  if (vista.pestanas) pestanas.pintar(dias, vista.pestanas());
}

function abrirDesconocida() {
  const enlace = crear('a', { class: 'boton boton-lleno', href: '#/' }, 'Ver el último informe');
  return { titulo: 'Página no encontrada', nodo: crearSenal('Sin emisión', 'Aquí no hay nada: la dirección está mal escrita o ha cambiado.', enlace) };
}

// Actualización sola

let ultimaRevision = Date.now();

/** Vuelve a pedir los datos. Lo que falle se queda como estaba. */
async function revisar() {
  ultimaRevision = Date.now();
  olvidar();
  await Promise.allSettled([revisarAvisos(), revisarInformes(), vista?.actualizar?.()]);
  await pintarPestanas().catch(() => { /* Se quedan las que había. */ });
}

async function revisarAvisos() {
  try {
    avisos.recibir((await leerAvisos()).avisos);
  } catch { /* Sin avisos el resto de la página funciona igual. */ }
}

/** Si ha salido un informe nuevo se ofrece, pero no se cambia la página a quien está leyendo otro. */
async function revisarInformes() {
  const { dias } = await leerIndice();
  const ultimo = dias[0]?.fecha;
  if (ultimoInforme && ultimo > ultimoInforme && ultimo !== vista?.dia) {
    novedad.replaceChildren(crear('p', {}, `Ya está el informe del ${fechaCorta(ultimo)}.`),
      crear('a', { class: 'boton', href: rutaDelInforme(ultimo) }, 'Ver el informe'));
  }
  if (ultimo) ultimoInforme = ultimo;
}

function cadaMinuto() {
  const ahora = new Date();
  avisos.repasar(ahora);
  vista?.cadaMinuto?.(ahora);
}

setInterval(cadaMinuto, MINUTO);
setInterval(revisar, MINUTOS_ENTRE_REVISIONES * MINUTO);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  cadaMinuto();
  // Quien abre una fuente y vuelve enseguida no necesita que se pida todo otra vez.
  if (Date.now() - ultimaRevision > MINUTO) revisar();
});
addEventListener('online', revisar);

// Navegación

addEventListener('hashchange', navegar);
document.addEventListener('click', (evento) => {
  const enlace = evento.target.closest('a[href^="#"]');
  if (!enlace || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
  if (enlace.hash === '#contenido') {
    // El ancla cambiaría la dirección y se perdería la vista: basta con mover el foco.
    evento.preventDefault();
    contenido.focus();
  } else if (enlace.hash === location.hash) {
    navegar(); // Pulsar donde ya se está no cambia la dirección, pero tiene que llevar otra vez allí.
  }
});

navegar();
revisarAvisos();
navigator.serviceWorker?.register('sw.js').catch(() => { /* Sin él la app funciona, pero no sin conexión. */ });
