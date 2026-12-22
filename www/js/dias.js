// Vista "Todos los días": el archivo de informes, por meses.
import { crear } from './dom.js';
import { leerIndice } from './datos.js';
import { TEMAS } from './temas.js';
import { diaDeLaSemana, fechaLarga } from './fechas.js';
import { agruparPorMes, contar } from './filtrar.js';
import { conservarSitio } from './posicion.js';
import { rutaDelInforme } from './rutas.js';
import { crearCabecera, ponerPapeles } from './piezas.js';
import { sinCortes } from './textos.js';

const COLUMNAS = [
  { clase: 'dia', nombre: 'Día' },
  { clase: 'q', nombre: 'Resumen' },
  { clase: 'cifra', nombre: 'Noticias' },
  { clase: 'cifra', nombre: 'Críticas' },
];

export async function abrirDias() {
  let { dias } = await leerIndice();
  const nodo = crear('div', {}, crearContenido(dias));

  return {
    titulo: 'Todos los días',
    nodo,
    pestanas: () => ({ actual: 'todos', resumen: resumir(dias) }),
    async actualizar() {
      const nuevo = await leerIndice();
      if (!nodo.isConnected || JSON.stringify(nuevo.dias) === JSON.stringify(dias)) return;
      dias = nuevo.dias;
      conservarSitio(() => nodo.replaceChildren(...crearContenido(dias)));
    },
  };
}

function crearContenido(dias) {
  return [
    crear('div', { class: 'portada' }, crear('div', {},
      crear('h1', { tabindex: '-1', class: 'palabras' }, 'Todos los días'),
      crear('p', { class: 'entradilla' }, dias.length ? 'Un informe por día. Elige uno para leerlo entero.' : 'Todavía no hay ningún informe. El primero sale a las 00:00.'))),
    dias.length > 0 && ponerPapeles(crear('table', { class: 'hoja hoja-dias' },
      crear('caption', { class: 'oculto' }, 'Informes guardados, por meses. El más nuevo, primero.'),
      crearCabecera(COLUMNAS),
      agruparPorMes(dias).map(crearMes))),
  ].filter(Boolean);
}

function crearMes({ mes, dias }) {
  return crear('tbody', {},
    crear('tr', { class: 'grupo' }, crear('th', { colspan: COLUMNAS.length, scope: 'rowgroup' }, mes, crear('span', {}, String(dias.length)))),
    dias.map(crearDia));
}

function crearDia({ fecha, resumen, total, criticas, completo, temas }) {
  return crear('tr', { id: `dia-${fecha}` },
    crear('th', { scope: 'row', class: 'dia noticia' },
      crear('a', { class: 'titulo', href: rutaDelInforme(fecha), 'data-clave': `dia-${fecha}` }, fechaLarga(fecha)),
      crear('span', { class: 'hasta' }, diaDeLaSemana(fecha), completo === false && ', provisional')),
    crear('td', { class: 'q' }, crear('p', {}, sinCortes(resumen)), crearTira(temas)),
    crear('td', { class: 'cifra' }, String(total), crear('span', { class: 'en-ficha' }, total === 1 ? ' noticia' : ' noticias')),
    crear('td', { class: 'cifra' }, String(criticas), crear('span', { class: 'en-ficha' }, criticas === 1 ? ' crítica' : ' críticas')));
}

/** La carta de ajuste de ese día, en pequeño: de un vistazo se ve de qué hubo más. */
function crearTira(temas) {
  const barras = TEMAS.filter(({ id }) => temas?.[id])
    .map(({ id, nombre }) => crear('i', { class: id, title: `${nombre}: ${temas[id]}`, estilo: { '--n': temas[id] } }));
  return crear('span', { class: 'tira', 'aria-hidden': 'true' }, barras);
}

function resumir(dias) {
  const noticias = dias.reduce((suma, { total }) => suma + total, 0);
  return `${contar(dias.length, 'informe', 'informes')}, ${contar(noticias, 'noticia', 'noticias')}`;
}
