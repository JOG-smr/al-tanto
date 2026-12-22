// Los mismos datos de una gráfica en una tabla: se pueden leer, buscar y copiar.
import { crear } from './dom.js';

/** columnas: ['Hora', 'Precio']. filas: [['De 0 a 1 h', '0,1900 €'], ...] */
export function tablaDeDatos({ clave, nombre, columnas, filas }) {
  return crear('details', { class: 'grafica-datos' },
    crear('summary', { 'data-clave': clave }, 'Ver los datos en una tabla'),
    // Con muchas filas la tabla se desplaza por dentro: el foco deja hacerlo con el teclado.
    crear('div', { class: 'grafica-rollo', tabindex: '0', role: 'region', 'aria-label': nombre },
      crear('table', {},
        crear('thead', {}, crear('tr', {}, columnas.map((columna) => crear('th', { scope: 'col' }, columna)))),
        crear('tbody', {}, filas.map(([cabecera, ...celdas]) => crear('tr', {},
          crear('th', { scope: 'row' }, cabecera),
          celdas.map((celda) => crear('td', {}, celda))))))));
}
