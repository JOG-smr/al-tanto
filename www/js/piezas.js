// Piezas pequeñas que se repiten en varias vistas.
import { crear, crearSvg } from './dom.js';
import { FIABILIDADES, IMPORTANCIAS } from './temas.js';
import { estadoDelPlazo } from './vigencia.js';

/** Barras de cobertura, como las del móvil. El nivel se lee siempre al lado, así que el dibujo es un adorno. */
export function crearCobertura(encendidas) {
  const barras = [0, 1, 2, 3].map((i) => {
    const alto = 4 + i * 4;
    const apagada = i >= encendidas;
    return crearSvg('rect', { x: i * 5, y: 16 - alto, width: 3.6, height: alto, fill: 'currentColor', opacity: apagada ? 0.22 : null });
  });
  return crearSvg('svg', { viewBox: '0 0 19 16', 'aria-hidden': 'true' }, barras);
}

export function crearImportancia(nivel) {
  const { nombre } = IMPORTANCIAS[nivel] ?? IMPORTANCIAS.informativa;
  return crear('span', { class: `nivel ${nivel}` }, segunElAncho(nombre, `Importancia ${nombre.toLowerCase()}`));
}

export function crearFiabilidad(nivel) {
  const { nombre, barras } = FIABILIDADES[nivel] ?? FIABILIDADES.baja;
  return crear('span', { class: 'fiab' }, crearCobertura(barras), crear('span', {}, segunElAncho(nombre, `Fiabilidad ${nombre.toLowerCase()}`)));
}

// En la tabla ancha basta con "Alta", porque la columna ya dice de qué. En las fichas del móvil
// no hay columnas y "Alta" podría ser la importancia o la fiabilidad.
function segunElAncho(enTabla, enFicha) {
  return [crear('span', { class: 'en-tabla' }, enTabla), crear('span', { class: 'en-ficha' }, enFicha)];
}

/** 'Hasta el 25/12 a las 08:59', en rojo si corre prisa, o 'Terminó el…' en gris. */
export function crearPlazo(caduca, ahora = new Date()) {
  if (!caduca) return null;
  const plazo = crear('span', { 'data-caduca': caduca });
  pintarPlazo(plazo, ahora);
  return plazo;
}

/** Pone al día los plazos que ya están en la página. */
export function repasarPlazos(nodo, ahora) {
  for (const plazo of nodo.querySelectorAll('[data-caduca]')) pintarPlazo(plazo, ahora);
}

function pintarPlazo(plazo, ahora) {
  const { estado, texto } = estadoDelPlazo(plazo.dataset.caduca, ahora);
  plazo.className = `hasta ${estado}`;
  if (plazo.textContent !== texto) plazo.textContent = texto;
}

/**
 * Los navegadores dejan de tratar una tabla como tabla cuando el CSS la convierte en fichas
 * (display: grid). Escribir los papeles a mano hace que los lectores de pantalla la sigan leyendo.
 */
export function ponerPapeles(tabla) {
  const papeles = { thead: 'rowgroup', tbody: 'rowgroup', tr: 'row', td: 'cell', 'thead th': 'columnheader', 'tbody th': 'rowheader' };
  tabla.setAttribute('role', 'table');
  for (const [selector, papel] of Object.entries(papeles)) {
    for (const nodo of tabla.querySelectorAll(selector)) nodo.setAttribute('role', papel);
  }
  return tabla;
}

export function crearCabecera(columnas) {
  const celdas = columnas.map(({ clase, nombre, oculto }) =>
    crear('th', { scope: 'col', class: clase }, oculto ? crear('span', { class: 'oculto' }, nombre) : nombre));
  return [
    crear('colgroup', {}, columnas.map(({ clase }) => crear('col', { class: `col-${clase}` }))),
    crear('thead', {}, crear('tr', {}, celdas)),
  ];
}
