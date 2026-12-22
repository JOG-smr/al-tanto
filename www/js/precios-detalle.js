// Lo que se ve al abrir una fila de la tabla: un resumen, la gráfica grande y sus datos.
import { crear } from './dom.js';
import { fechaCorta, fechaLarga } from './fechas.js';
import { conUnidad } from './precios-formato.js';
import { graficaDeLinea } from './graficas.js';
import { dominioDeLinea } from './graficas-escala.js';
import { tablaDeDatos } from './graficas-datos.js';

export function detalleDelPrecio(serie, puntos) {
  if (puntos.length < 2) return crear('p', {}, porQueNoHayGrafica(puntos));
  const resumen = resumenDelPeriodo(serie, puntos);
  const [suelo] = dominioDeLinea(puntos.map(([, valor]) => valor));
  return [
    crear('p', {}, resumen),
    suelo > 0 && crear('p', { class: 'precio-nota' }, 'El eje no empieza en cero, para que se vean los cambios pequeños.'),
    graficaDeLinea({
      clave: `linea-${serie.id}`,
      etiqueta: `Día, ${serie.nombre}`,
      descripcion: `${serie.nombre}. ${resumen}`,
      puntos,
      unidad: serie.unidad,
      formatear: (valor) => conUnidad(valor, serie),
    }),
    tablaDeDatos({
      clave: `datos-${serie.id}`,
      nombre: `${serie.nombre}, día a día`,
      columnas: ['Fecha', 'Precio'],
      filas: puntos.map(([dia, valor]) => [fechaLarga(dia), conUnidad(valor, serie)]).reverse(),
    }),
  ];
}

function porQueNoHayGrafica(puntos) {
  if (!puntos.length) return 'Todavía no se ha publicado ningún dato de este precio.';
  return `Solo hay un dato, el del ${fechaLarga(puntos[0][0])}. La gráfica saldrá cuando haya por lo menos dos.`;
}

function resumenDelPeriodo(serie, puntos) {
  const bajo = puntos.reduce((a, b) => (b[1] < a[1] ? b : a));
  const alto = puntos.reduce((a, b) => (b[1] > a[1] ? b : a));
  const desde = `Desde el ${fechaLarga(puntos[0][0])}`;
  if (bajo[1] === alto[1]) return `${desde} no ha cambiado: ${conUnidad(bajo[1], serie)}.`;
  return `${desde}, lo más bajo ha sido ${conUnidad(bajo[1], serie)} (${fechaCorta(bajo[0])}) y lo más alto, ${conUnidad(alto[1], serie)} (${fechaCorta(alto[0])}).`;
}
