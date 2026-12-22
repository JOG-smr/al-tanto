// La tabla de todos los precios. Cada fila se abre para ver su gráfica.
import { crear, enlaceExterno } from './dom.js';
import { fechaCorta, fechaLarga } from './fechas.js';
import { crearCabecera, ponerPapeles } from './piezas.js';
import { conSigno, conUnidad, porcentaje } from './precios-formato.js';
import { cambioDesdeElAnterior, cambioEnUnMes, puntosLimpios, ultimoMes } from './precios-calculos.js';
import { minigrafica } from './graficas.js';
import { detalleDelPrecio } from './precios-detalle.js';

const COLUMNAS = [
  { clase: 'precio-n', nombre: 'Número', oculto: true },
  { clase: 'precio-que', nombre: 'Qué es' },
  { clase: 'precio-valor', nombre: 'Último dato' },
  { clase: 'precio-fecha', nombre: 'Fecha' },
  { clase: 'precio-anterior', nombre: 'Último cambio' },
  { clase: 'precio-mes', nombre: 'En un mes' },
  { clase: 'precio-evolucion', nombre: 'Últimos 30 días' },
  { clase: 'precio-fuente', nombre: 'Fuente' },
];
const SIN_HISTORICO = 'Todavía no hay histórico';

/** abiertas: conjunto con los id de las filas abiertas. La tabla lo mantiene al día. */
export function tablaDePrecios(series, abiertas) {
  return ponerPapeles(crear('table', { class: 'precios-tabla' },
    crear('caption', { class: 'oculto' }, 'Último dato de cada precio, lo que ha cambiado y su fuente. Cada fila se abre para ver la gráfica.'),
    crearCabecera(COLUMNAS),
    crear('tbody', {},
      crear('tr', { class: 'precios-banda' }, crear('th', { colspan: COLUMNAS.length, scope: 'rowgroup' }, 'Todos los precios', crear('span', {}, series.length))),
      series.flatMap((serie, i) => crearFilas(serie, i + 1, abiertas)))));
}

/** La fila de un precio y, si está abierta, la de su gráfica justo debajo. */
function crearFilas(serie, orden, abiertas) {
  const puntos = puntosLimpios(serie.puntos);
  const idDelDetalle = `detalle-${serie.id}`;
  const boton = crear('button', { type: 'button', class: 'precio-nombre', 'data-clave': `precio-${serie.id}`, 'aria-controls': idDelDetalle }, serie.nombre);
  const fila = crear('tr', { id: `precio-${serie.id}`, class: 'precio' },
    crear('td', { class: 'precio-n' }, orden),
    crear('th', { class: 'precio-que', scope: 'row' }, boton, serie.nota && crear('span', { class: 'precio-nota' }, serie.nota)),
    celdasDeDatos(serie, puntos),
    crear('td', { class: 'precio-fuente' }, enlaceExterno(serie.enlace, { 'data-clave': `fuente-${serie.id}` }, serie.fuente)));

  let filaDelDetalle = crearDetalle();
  fila.addEventListener('click', (evento) => {
    // Pulsar un enlace o seleccionar una cifra para copiarla no abre la fila.
    if (evento.target.closest('a') || (evento.target !== boton && getSelection().toString())) return;
    if (!abiertas.delete(serie.id)) abiertas.add(serie.id);
    filaDelDetalle?.remove();
    filaDelDetalle = crearDetalle();
    if (filaDelDetalle) fila.after(filaDelDetalle);
  });
  return [fila, filaDelDetalle];

  function crearDetalle() {
    const abierta = abiertas.has(serie.id);
    boton.setAttribute('aria-expanded', abierta);
    if (!abierta) return null;
    return crear('tr', { class: 'precio-detalle' },
      crear('td', { id: idDelDetalle, colspan: COLUMNAS.length }, detalleDelPrecio(serie, puntos)));
  }
}

function celdasDeDatos(serie, puntos) {
  if (!puntos.length) return [crear('td', { class: 'precio-vacio', colspan: 5 }, 'Sin datos todavía')];
  const [dia, valor] = puntos.at(-1);
  const celdas = [
    crear('td', { class: 'precio-valor' }, conUnidad(valor, serie)),
    crear('td', { class: 'precio-fecha' }, fechaLarga(dia)),
  ];
  if (puntos.length === 1) return [...celdas, crear('td', { class: 'precio-vacio', colspan: 3 }, SIN_HISTORICO)];
  return [
    ...celdas,
    crear('td', { class: 'precio-anterior' }, textoDelCambio(cambioDesdeElAnterior(puntos), serie)),
    crear('td', { class: 'precio-mes' }, textoDelCambio(cambioEnUnMes(puntos), serie)),
    crear('td', { class: 'precio-evolucion' }, evolucion(ultimoMes(puntos), serie)),
  ];
}

function textoDelCambio(cambio, serie) {
  if (!cambio) return crear('span', { class: 'precio-nota' }, SIN_HISTORICO);
  const seNota = Math.abs(cambio.diferencia) >= 0.5 / 10 ** serie.decimales;
  const enPorcentaje = cambio.porcentaje === null ? '' : ` (${porcentaje(cambio.porcentaje)})`;
  return [
    crear('span', { class: 'precio-cambio' }, seNota ? `${conSigno(cambio.diferencia, serie)}${enPorcentaje}` : 'Sin cambios'), ' ',
    crear('span', { class: 'precio-nota' }, `desde el ${fechaCorta(cambio.desde)}`),
  ];
}

function evolucion(puntos, serie) {
  if (puntos.length < 2) return crear('span', { class: 'precio-nota' }, SIN_HISTORICO);
  const [primerDia, primero] = puntos[0];
  const [ultimoDia, ultimo] = puntos.at(-1);
  return minigrafica(puntos, `Del ${fechaCorta(primerDia)} al ${fechaCorta(ultimoDia)}, de ${conUnidad(primero, serie)} a ${conUnidad(ultimo, serie)}`);
}
