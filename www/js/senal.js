// Lo que se ve cuando no hay noticias que enseñar: cargando, sin señal o un informe que no existe.
import { crear } from './dom.js';
import { crearCartaIgual } from './carta.js';

export function crearEspera() {
  return crear('div', { class: 'senal' }, crearCartaIgual(), crear('p', { class: 'senal-texto', role: 'status' }, 'Cargando…'));
}

/** Carta de ajuste con un título grande, qué ha pasado y qué se puede hacer. */
export function crearSenal(titulo, mensaje, accion) {
  return crear('div', { class: 'senal' },
    crearCartaIgual(),
    crear('div', { class: 'portada' },
      crear('div', {},
        crear('h1', { tabindex: '-1', class: 'palabras' }, titulo),
        crear('p', { class: 'entradilla' }, mensaje),
        accion && crear('p', { class: 'senal-accion' }, accion))));
}

export function crearSinSenal(alReintentar) {
  const mensaje = navigator.onLine === false
    ? 'Parece que no tienes conexión a internet. Cuando vuelva, reintenta.'
    : 'No se han podido leer los datos. Suele ser un fallo pasajero de la web donde se guardan: espera un minuto y reintenta.';
  return crearSenal('Sin señal', mensaje, crear('button', { type: 'button', class: 'boton boton-lleno', onclick: alReintentar }, 'Reintentar'));
}
