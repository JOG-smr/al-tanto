// Vista "Cómo funciona": de dónde sale cada cosa y cuánto fiarse de ella.
import { BASE_DATOS, REPOSITORIO } from './config.js';
import { crear, enlaceExterno } from './dom.js';
import { leerFuentes } from './datos.js';
import { FIABILIDADES, IMPORTANCIAS, TIPOS_DE_FUENTE, buscarTema } from './temas.js';
import { diaEnMadrid, fechaCorta, horaEnMadrid } from './fechas.js';
import { conservarSitio } from './posicion.js';
import { crearCobertura, crearImportancia, ponerPapeles } from './piezas.js';

const PARTES = [
  ['El informe', 'Lo redacta una IA cada noche a las 00:00. Lee las fuentes, elige lo que más afecta a la gente, lo resume y enlaza cada noticia con su fuente. Durante el día puede haber una versión provisional.'],
  ['En directo', 'Un programa recoge cada hora los titulares de las fuentes de más abajo. No los resume ni los comprueba: salen tal como los publica cada medio.'],
  ['Los precios', 'El mismo programa apunta cada hora la luz, la gasolina y el euro. La memoria RAM y los metales los apunta el informe de la noche.'],
  ['Los avisos', 'Si pasa algo muy grave o que caduca enseguida, la IA publica un aviso. Sale en una franja roja, arriba del todo, hasta que deja de hacer falta.'],
];

export async function abrirAyuda() {
  const estado = crear('div', {}, await crearEstadoDeLasFuentes());
  const nodo = crear('div', { class: 'ayuda-pagina' },
    crear('div', { class: 'portada' }, crear('div', {},
      crear('h1', { tabindex: '-1', class: 'palabras' }, 'Cómo funciona'),
      crear('p', { class: 'entradilla' }, 'Lo que ha pasado hoy, sin encender la tele. Cada noticia dice cuánto importa, si te afecta y cuánto te puedes fiar.'))),
    crearApartado('De dónde sale', definir(PARTES),
      crear('p', {}, 'Todo se publica solo con GitHub Actions, un servicio de GitHub que ejecuta programas a su hora.')),
    crearApartado('Importancia', crear('p', {}, 'Mide cuánto afecta a la gente, no lo llamativa que es la noticia.'),
      definir(Object.entries(IMPORTANCIAS).map(([nivel, { explicacion }]) => [crearImportancia(nivel), explicacion]))),
    crearApartado('Fiabilidad', crear('p', {}, 'Mide cuánto te puedes fiar. Se lee como la cobertura del móvil: cuantas más barras, mejor.'),
      definir(Object.values(FIABILIDADES).map(({ nombre, barras, explicacion }) =>
        [crear('span', { class: 'fiab' }, crearCobertura(barras), nombre), explicacion]))),
    crearApartado('Tipo de fuente', definir(Object.values(TIPOS_DE_FUENTE).map(({ nombre, explicacion }) => [nombre, explicacion]))),
    crearApartado('Errores y límites',
      crear('p', {}, 'La IA puede entender mal una noticia, dejarse algo importante o equivocarse en una cifra. Antes de pagar, firmar o cambiar de planes, abre la fuente.'),
      crear('p', {}, 'Los precios, los plazos y las ofertas cambian: valen para el momento en que se escribieron. Si se trata de tu salud, de un juicio o de tus ahorros, pregunta a un profesional.')),
    crearApartado('Tu privacidad',
      crear('p', {}, 'Esta web no usa cookies, no te sigue y no lleva publicidad. Solo recuerda si prefieres el tema claro u oscuro, y ese dato no sale de tu navegador.')),
    crearApartado('Fuentes en vivo', estado),
    crearApartado('Recíbelo sin entrar',
      crear('p', {}, 'Con un lector de RSS te llega cada novedad sin abrir esta página. Copia una de estas direcciones en el tuyo: ',
        crear('a', { href: canal('avisos.xml') }, 'avisos urgentes'), ' o ', crear('a', { href: canal('informes.xml') }, 'informe de cada día'), '.')),
    crearApartado('El código',
      crear('p', {}, 'Es un proyecto abierto, hecho con HTML, CSS y JavaScript, sin librerías. ',
        enlaceExterno(REPOSITORIO, {}, 'Ver el código en GitHub'), '.')));

  return {
    titulo: 'Cómo funciona',
    nodo,
    async actualizar() {
      const nuevo = await crearEstadoDeLasFuentes();
      if (nodo.isConnected) conservarSitio(() => estado.replaceChildren(...nuevo));
    },
  };
}

// Los canales están en la raíz del sitio publicado, un nivel por encima de los datos. Si la app
// está subida a otra web, la dirección sigue siendo la del sitio publicado.
const canal = (archivo) => new URL(`../${archivo}`, BASE_DATOS).href;

function crearApartado(titulo, ...contenido) {
  return crear('section', { class: 'apartado' }, crear('h2', {}, titulo), crear('div', { class: 'apartado-texto' }, contenido));
}

function definir(pares) {
  return crear('dl', { class: 'definiciones' }, pares.map(([termino, explicacion]) =>
    crear('div', {}, crear('dt', {}, termino), crear('dd', {}, explicacion))));
}

async function crearEstadoDeLasFuentes() {
  let actualizado;
  let fuentes;
  try {
    ({ actualizado, fuentes } = await leerFuentes());
  } catch {
    return [crear('p', {}, 'Ahora mismo no se puede leer el estado de las fuentes. El resto de la web funciona igual.')];
  }
  const caidas = fuentes.filter(({ ok }) => !ok).length;
  const recuento = caidas === 0 ? `Las ${fuentes.length} funcionan.` : `Funcionan ${fuentes.length - caidas} de ${fuentes.length}.`;
  // Las que fallan, primero: es lo que se viene a mirar aquí.
  const ordenadas = [...fuentes].sort((a, b) => Number(a.ok) - Number(b.ok) || a.nombre.localeCompare(b.nombre, 'es'));
  return [
    crear('p', {}, crear('b', {}, recuento), ` Última revisión: ${fechaCorta(diaEnMadrid(actualizado))} a las ${horaEnMadrid(actualizado)}.`),
    ponerPapeles(crear('table', { class: 'fuentes' },
      crear('caption', { class: 'oculto' }, 'Estado de cada fuente en vivo'),
      crear('thead', {}, crear('tr', {}, ['Fuente', 'Tipo', 'Tema', 'Estado', 'Titulares'].map((nombre) => crear('th', { scope: 'col' }, nombre)))),
      crear('tbody', {}, ordenadas.map(crearFuente)))),
  ];
}

function crearFuente({ nombre, tipo, tema, web, ok, titulares, error }) {
  return crear('tr', { class: ok ? null : 'caida' },
    crear('th', { scope: 'row' }, enlaceExterno(web, {}, nombre)),
    crear('td', {}, TIPOS_DE_FUENTE[tipo]?.nombre),
    crear('td', {}, buscarTema(tema).nombre),
    crear('td', {}, ok ? 'Funciona' : [crear('b', {}, 'Falla. '), error]),
    crear('td', {}, String(titulares), crear('span', { class: 'en-ficha' }, titulares === 1 ? ' titular' : ' titulares')));
}
