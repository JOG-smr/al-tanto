// Fechas de fuera convertidas a momentos exactos. El ordenador de GitHub trabaja
// en hora UTC, así que todo lo que sea "hoy" se calcula con la hora de Madrid.
import { diaEnMadrid, horaEnMadrid, sumarDias } from '../../www/js/fechas.js';

export { diaEnMadrid, horaEnMadrid, sumarDias };

export const HORA = 3600_000;

/** Date → '2026-12-22T12:50:00Z' */
export function iso(momento) {
  return new Date(momento).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

/** Lo que marca el reloj en Madrid → momento exacto, en verano y en invierno. */
export function momentoEnMadrid(dia, hora = '00:00') {
  for (const desfase of ['+01:00', '+02:00']) {
    const momento = new Date(`${dia}T${hora}:00${desfase}`);
    if (diaEnMadrid(momento) === dia && horaEnMadrid(momento) === hora) return momento;
  }
  // Una hora que no existe (la noche en que se adelanta el reloj): vale la de invierno.
  return new Date(`${dia}T${hora}:00+01:00`);
}

const MESES = {
  jan: 1, ene: 1, feb: 2, mar: 3, apr: 4, abr: 4, may: 5, jun: 6, jul: 7, aug: 8, ago: 8,
  sep: 9, set: 9, oct: 10, nov: 11, dec: 12, dic: 12,
};
const ZONAS = {
  z: 0, ut: 0, utc: 0, gmt: 0, wet: 0, west: 60, cet: 60, cest: 120, met: 60, mest: 120,
  est: -300, edt: -240, cst: -360, cdt: -300, mst: -420, mdt: -360, pst: -480, pdt: -420,
};
const FECHA_CORREO = /^(?:[^\d\s]{2,12}\s)?(\d{1,2})[\s-](?:de\s)?([^\d\s-]{3,12})[\s-](?:de\s)?(\d{4}|\d{2})(?:[\sT](\d{1,2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s?(\S+)?)?/;
const FECHA_ISO = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?\s*(\S+)?)?/;

/**
 * 'Mon, 21 Dec 2026 23:01:11 +0100', '2026-12-22T12:50:00Z', '21 de Diciembre de 2026'…
 * → Date, o null si no se entiende. Sin zona horaria se supone que es la de Madrid.
 */
export function leerFecha(texto) {
  const limpio = String(texto ?? '').replace(/[,\u00a0]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  let partes = FECHA_ISO.exec(limpio);
  if (partes) return componer(partes[1], partes[2], partes[3], partes.slice(4));
  partes = FECHA_CORREO.exec(limpio);
  if (!partes) return null;
  const mes = MESES[partes[2].normalize('NFD').replace(/[^a-z]/gi, '').slice(0, 3).toLowerCase()];
  const ano = partes[3].length === 2 ? `20${partes[3]}` : partes[3];
  return mes ? componer(ano, mes, partes[1], partes.slice(4)) : null;
}

function componer(ano, mes, dia, [hora = '0', minuto = '0', segundo = '0', zona]) {
  const [a, m, d, h, min, s] = [ano, mes, dia, hora, minuto, segundo].map(Number);
  const utc = new Date(Date.UTC(a, m - 1, d, h, min, s));
  // Date convierte el 31 de febrero en marzo: si algo ha cambiado, la fecha estaba mal.
  if (utc.getUTCMonth() !== m - 1 || utc.getUTCDate() !== d || h > 23 || min > 59 || s > 60) return null;
  const minutos = desfase(zona);
  if (minutos !== null) return new Date(utc.getTime() - minutos * 60_000);
  const dosCifras = (numero) => String(numero).padStart(2, '0');
  const enMadrid = momentoEnMadrid(`${a}-${dosCifras(m)}-${dosCifras(d)}`, `${dosCifras(h)}:${dosCifras(min)}`);
  return new Date(enMadrid.getTime() + s * 1000);
}

function desfase(zona) {
  if (!zona) return null;
  const numerica = /^([+-])(\d{2}):?(\d{2})/.exec(zona);
  if (numerica) return (numerica[1] === '-' ? -1 : 1) * (Number(numerica[2]) * 60 + Number(numerica[3]));
  return ZONAS[zona.toLowerCase().replace(/[^a-z]/g, '')] ?? null;
}
