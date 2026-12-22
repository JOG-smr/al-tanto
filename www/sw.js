// Para abrir la app sin conexión. Siempre se pregunta primero a la red, así que con conexión
// nunca se ve una versión vieja; la copia guardada solo sale si la red falla o tarda demasiado.

const VERSION = 1; // Se sube al cambiar qué se guarda o cómo: al activarse borra lo de antes.
const PREFIJO = 'al-tanto-';
const CACHE_APP = `${PREFIJO}app-${VERSION}`;
const CACHE_DATOS = `${PREFIJO}datos-${VERSION}`;
const ESPERA_MAXIMA = 4000;
const DESCANSO = 30000;
const INFORMES_GUARDADOS = 30;

const CARPETA = new URL('./', self.location).href;
const DATOS_PUBLICADOS = 'https://jog-smr.github.io/al-tanto/datos/';
const ES_UN_INFORME = /\/informes\/\d{4}-\d{2}-\d{2}\.json$/;

// Todo lo que hace falta para arrancar. tests/precios/sw.test.mjs avisa si falta o sobra alguno.
const MODULOS = [
  'abrir-precios', 'app', 'aspecto', 'avisos', 'ayuda', 'buscador', 'buscar', 'caduca-pronto', 'carta', 'config', 'datos', 'dias',
  'directo', 'dom', 'excel', 'excel-hoja', 'excel-zip', 'fechas', 'filtrar', 'graficas', 'graficas-datos', 'graficas-escala',
  'graficas-lienzo', 'hoja', 'informe', 'pestanas', 'piezas', 'posicion', 'precios', 'precios-calculos', 'precios-detalle',
  'precios-formato', 'precios-frases', 'precios-luz', 'precios-tabla', 'rutas', 'senal', 'temas', 'textos', 'vigencia',
];
const ARCHIVOS = [
  './', 'estilos.css', 'precios.css', 'manifest.json', 'fuentes/anek-latin.woff2', 'iconos/icono.svg', 'iconos/icono-192.png',
  ...MODULOS.map((nombre) => `js/${nombre}.js`),
].map((archivo) => new URL(archivo, CARPETA).href);

self.addEventListener('install', (evento) => {
  self.skipWaiting();
  evento.waitUntil(Promise.all([guardarLaApp(), guardarLosDatosDeHoy()]));
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(Promise.all([borrarVersionesViejas(), self.clients.claim()]));
});

self.addEventListener('fetch', (evento) => {
  const destino = buscarDestino(evento.request);
  // Lo que no es de la app ni son sus datos sigue su camino, sin pasar por aquí.
  if (destino) evento.respondWith(responder(evento, destino));
});

/** En qué caché y con qué nombre se guarda una petición. null si no se guarda. */
function buscarDestino({ method, mode, url }) {
  if (method !== 'GET') return null;
  if (mode === 'navigate') {
    // Lo que va detrás de ? no cambia la página.
    const pagina = url.split(/[?#]/)[0];
    return pagina === CARPETA || pagina === `${CARPETA}index.html` ? { cache: CACHE_APP, clave: CARPETA } : null;
  }
  if (ARCHIVOS.includes(url)) return { cache: CACHE_APP, clave: url };
  const esUnDato = url.startsWith(`${CARPETA}datos/`) || url.startsWith(DATOS_PUBLICADOS);
  return esUnDato ? { cache: CACHE_DATOS, clave: url } : null;
}

// La app son muchos archivos pequeños. Si uno agota la espera, los siguientes usan su copia sin
// esperar otra vez: abrirla con mala cobertura cuesta 4 segundos en total, no 4 por archivo.
let redLentaHasta = 0;

async function responder(evento, { cache: nombre, clave }) {
  const red = preguntarALaRed(evento.request);
  // Se guarda aunque llegue tarde, para la próxima vez. Se clona antes de que la página gaste la respuesta.
  const paraGuardar = red.then((respuesta) => respuesta.clone());
  evento.waitUntil(paraGuardar.then((respuesta) => guardar(nombre, clave, respuesta)).catch(() => {}));

  const copia = await (await caches.open(nombre)).match(clave);
  if (!copia) return red;
  const espera = Date.now() < redLentaHasta ? 0 : ESPERA_MAXIMA;
  const respuesta = await Promise.race([red.catch(() => null), esperar(espera)]);
  if (respuesta === TARDE && espera > 0) redLentaHasta = Date.now() + DESCANSO;
  // Un 404 es una respuesta: ese archivo ya no está. Un 500 es un fallo pasajero de la web.
  const sirve = respuesta !== null && respuesta !== TARDE && respuesta.status < 500;
  return sirve ? respuesta : copia;
}

/** Con no-cache siempre se pregunta si hay algo nuevo; si no lo hay, casi no se descarga nada. */
function preguntarALaRed(peticion) {
  return peticion.mode === 'navigate' ? fetch(peticion) : fetch(peticion, { cache: 'no-cache' });
}

const TARDE = Symbol('tarde');
const esperar = (tiempo) => new Promise((resolver) => { setTimeout(resolver, tiempo, TARDE); });

async function guardar(nombre, clave, respuesta) {
  if (!respuesta.ok) return;
  const cache = await caches.open(nombre);
  await cache.put(clave, respuesta);
  if (ES_UN_INFORME.test(clave)) await quitarInformesDeMas(cache);
}

/** Las copias salen de la que hace más que se leyó a la más reciente, así que sobran las primeras. */
async function quitarInformesDeMas(cache) {
  const informes = (await cache.keys()).filter(({ url }) => ES_UN_INFORME.test(url));
  await Promise.all(informes.slice(0, -INFORMES_GUARDADOS).map((informe) => cache.delete(informe)));
}

/** Uno a uno: si falla un archivo, los demás se guardan igual. */
async function guardarLaApp() {
  const cache = await caches.open(CACHE_APP);
  await Promise.allSettled(ARCHIVOS.map((archivo) => cache.add(new Request(archivo, { cache: 'no-cache' }))));
}

/** En la primera visita la app lee los datos antes de que esto funcione: se guardan aquí. */
async function guardarLosDatosDeHoy() {
  const cache = await caches.open(CACHE_DATOS);
  for (const base of [`${CARPETA}datos/`, DATOS_PUBLICADOS]) {
    try {
      const { dias } = await (await fetch(`${base}indice.json`)).json();
      const nombres = ['indice', 'avisos', 'directo', 'precios', 'luz', ...dias.slice(0, 1).map(({ fecha }) => `informes/${fecha}`)];
      await Promise.allSettled(nombres.map((archivo) => cache.add(`${base}${archivo}.json`)));
      return;
    } catch { /* Los datos no están junto a la app: se prueba con la copia publicada. */ }
  }
}

/** Solo las de esta app: en el mismo dominio puede haber otras páginas con sus propias copias. */
async function borrarVersionesViejas() {
  const nombres = await caches.keys();
  await Promise.all(nombres
    .filter((nombre) => nombre.startsWith(PREFIJO) && nombre !== CACHE_APP && nombre !== CACHE_DATOS)
    .map((nombre) => caches.delete(nombre)));
}
