// Lo que dice la vista de la luz con palabras: si la hora es barata y cuándo conviene gastar.
import { conUnidad } from './precios-formato.js';
import { compararConElDia, posicionDeAhora, tramoMasBarato } from './precios-calculos.js';

export const euros = (valor) => conUnidad(valor, { decimales: 4, unidad: '€' });
export const enMayuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

/** 'de 14 a 15 h'. La noche en que se atrasa el reloj, las 2 llegan dos veces. */
export function intervalo(horas, inicio, fin = inicio) {
  const segundaVez = inicio === fin && horas[inicio].repetida ? ', por segunda vez' : '';
  return `de ${horas[inicio].hora} a ${horas[fin].hora + 1} h${segundaVez}`;
}

export function fraseDeLaHora(horas, posicion) {
  const { tipo, unica, porciento, media } = compararConElDia(horas, posicion);
  if (tipo === 'igual') return 'Hoy cuesta lo mismo a todas horas.';
  if (tipo === 'barata') return unica ? 'Es la hora más barata de hoy.' : 'Es una de las horas más baratas de hoy.';
  if (tipo === 'cara') return unica ? 'Es la hora más cara de hoy.' : 'Es una de las horas más caras de hoy.';
  if (porciento === 0) return `Está en la media de hoy, ${euros(media)}.`;
  const cuanto = porciento === null ? '' : `un ${Math.abs(porciento)}\u00a0% `;
  return `Es ${cuanto}más ${tipo === 'menos' ? 'barata' : 'cara'} que la media de hoy, ${euros(media)}.`;
}

/**
 * Las tres horas seguidas más baratas de cada día. Si las de hoy ya han pasado, también
 * las mejores de lo que queda. `resaltar` es el tramo que se marca en las barras de cada día.
 */
export function mejoresHoras({ hoy, manana }, ahora) {
  const actual = hoy ? posicionDeAhora(hoy.horas, ahora) : -1;
  const deHoy = hoy && tramoMasBarato(hoy.horas);
  const yaHanPasado = Boolean(deHoy) && actual > deHoy.fin;
  const quedan = yaHanPasado ? tramoMasBarato(hoy.horas, 3, actual) : null;
  const deManana = manana && tramoMasBarato(manana.horas);
  return { deHoy, yaHanPasado, quedan, deManana, resaltar: { hoy: yaHanPasado ? quedan : deHoy, manana: deManana } };
}

/** El consejo, en trozos: textos y { fuerte: 'de 13 a 16 h.' } para lo que va en negrita. */
export function consejo({ deHoy, yaHanPasado, quedan, deManana }, { hoy, manana }) {
  const fuerte = ({ horas }, tramo) => ({ fuerte: `${intervalo(horas, tramo.inicio, tramo.fin)}.` });
  if (!deHoy) return deManana ? ['Las tres horas seguidas más baratas de mañana: ', fuerte(manana, deManana)] : [];
  const trozos = yaHanPasado
    ? [`Las tres horas seguidas más baratas de hoy, ${intervalo(hoy.horas, deHoy.inicio, deHoy.fin)}, ya han pasado.`]
    : ['Las tres horas seguidas más baratas de hoy: ', fuerte(hoy, deHoy)];
  if (quedan) trozos.push(' De lo que queda, las mejores son ', fuerte(hoy, quedan));
  if (deManana) trozos.push(' Mañana serán ', fuerte(manana, deManana));
  return trozos;
}
