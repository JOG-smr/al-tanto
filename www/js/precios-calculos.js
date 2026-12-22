// Las cuentas de la vista de precios, sin nada de pantalla: así se pueden probar solas.
import { diaEnMadrid, finDelPlazo, horaEnMadrid, sumarDias } from './fechas.js';

const UNA_HORA = 3600000;
const UN_DIA = 24 * UNA_HORA;
const DIAS_DE_UN_MES = 30;
// Si no hay dato de hace 30 días justos, vale el más cercano de una semana arriba o abajo.
const MARGEN_DEL_MES = 7;
const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const hayNumero = (valor) => typeof valor === 'number' && Number.isFinite(valor);

// ---------- La luz, hora a hora ----------

/** Las horas de un día en Madrid: 24, o 23 y 25 los días en que cambia la hora. */
function relojDelDia(dia) {
  const inicio = finDelPlazo(sumarDias(dia, -1));
  const total = Math.round((finDelPlazo(dia) - inicio) / UNA_HORA);
  return Array.from({ length: total }, (_, i) => new Date(inicio.getTime() + i * UNA_HORA));
}

/**
 * Une cada precio con el momento en que empieza a valer:
 * [{ momento, hora: 14, precio: 0.1125, repetida: false }]. Una hora sin dato lleva precio null.
 */
export function horasDeLuz({ fecha, horas }) {
  const reloj = relojDelDia(fecha);
  const completo = horas.length === reloj.length;
  return reloj.map((momento, i) => {
    const hora = horaDelReloj(momento);
    const dato = completo ? horas[i] : horas.find((candidata) => candidata.hora === hora);
    return {
      momento,
      hora,
      precio: hayNumero(dato?.precio) ? dato.precio : null,
      repetida: i > 0 && horaDelReloj(reloj[i - 1]) === hora,
    };
  });
}

function horaDelReloj(momento) {
  return Number(horaEnMadrid(momento).slice(0, 2));
}

/** Los días que se pueden enseñar. `luz.json` puede ser de ayer si acaba de dar la medianoche. */
export function diasDeLuz(luz, ahora = new Date()) {
  const hoy = diaEnMadrid(ahora);
  const manana = sumarDias(hoy, 1);
  const dias = [luz?.hoy, luz?.manana]
    .filter((dia) => dia && SOLO_FECHA.test(dia.fecha) && dia.horas?.length)
    .map((dia) => ({ fecha: dia.fecha, horas: horasDeLuz(dia) }))
    .filter((dia) => dia.horas.some((hora) => hora.precio !== null));
  return {
    hoy: dias.find((dia) => dia.fecha === hoy) ?? null,
    manana: dias.find((dia) => dia.fecha === manana) ?? null,
  };
}

/** Posición de la hora en la que estamos, o -1 si ese día no es hoy. */
export function posicionDeAhora(horas, ahora = new Date()) {
  return horas.findIndex(({ momento }) => ahora >= momento && ahora - momento < UNA_HORA);
}

/** Posiciones de la hora más barata y la más cara, y precio medio. */
export function resumenDelDia(horas) {
  const conDato = horas.map((hora, posicion) => ({ posicion, precio: hora.precio })).filter(({ precio }) => precio !== null);
  const barata = conDato.reduce((a, b) => (b.precio < a.precio ? b : a));
  const cara = conDato.reduce((a, b) => (b.precio > a.precio ? b : a));
  const media = conDato.reduce((suma, { precio }) => suma + precio, 0) / conDato.length;
  return { barata: barata.posicion, cara: cara.posicion, media };
}

/** El grupo de horas seguidas con la media más baja: { inicio, fin, media }. null si no lo hay. */
export function tramoMasBarato(horas, cuantas = 3, desde = 0) {
  let mejor = null;
  for (let inicio = desde; inicio + cuantas <= horas.length; inicio++) {
    const precios = horas.slice(inicio, inicio + cuantas).map((hora) => hora.precio);
    if (precios.includes(null)) continue;
    const media = precios.reduce((suma, precio) => suma + precio, 0) / cuantas;
    // El margen evita que un error de redondeo prefiera el último de dos tramos iguales.
    if (!mejor || media < mejor.media - 1e-9) mejor = { inicio, fin: inicio + cuantas - 1, media };
  }
  return mejor;
}

/** Cómo está la hora de ahora comparada con el resto del día. */
export function compararConElDia(horas, posicion) {
  const { barata, cara, media } = resumenDelDia(horas);
  const { precio } = horas[posicion];
  const iguales = horas.filter((hora) => hora.precio === precio).length;
  if (horas[barata].precio === horas[cara].precio) return { tipo: 'igual', media };
  if (precio === horas[barata].precio) return { tipo: 'barata', unica: iguales === 1, media };
  if (precio === horas[cara].precio) return { tipo: 'cara', unica: iguales === 1, media };
  const porciento = media > 0 ? Math.round((precio / media - 1) * 100) : null;
  return { tipo: precio < media ? 'menos' : 'mas', porciento, media };
}

// ---------- Los precios de cada día ----------

/** Los puntos que sirven, del más antiguo al más nuevo y uno por día. */
export function puntosLimpios(puntos) {
  const porDia = new Map();
  for (const [dia, valor] of puntos ?? []) {
    if (SOLO_FECHA.test(dia) && hayNumero(valor)) porDia.set(dia, valor);
  }
  return [...porDia].sort(([a], [b]) => (a < b ? -1 : 1));
}

export function diasEntre(desde, hasta) {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / UN_DIA);
}

/** Lo que ha cambiado desde el dato anterior. null si solo hay un dato. */
export function cambioDesdeElAnterior(puntos) {
  return puntos.length < 2 ? null : cambio(puntos.at(-2), puntos.at(-1));
}

/** Lo que ha cambiado desde hace unos 30 días. null si el historial no llega tan atrás. */
export function cambioEnUnMes(puntos) {
  const ultimo = puntos.at(-1);
  const lejania = ([dia]) => Math.abs(diasEntre(dia, ultimo[0]) - DIAS_DE_UN_MES);
  const candidatos = puntos.slice(0, -1).filter((punto) => lejania(punto) <= MARGEN_DEL_MES);
  if (!candidatos.length) return null;
  return cambio(candidatos.reduce((a, b) => (lejania(b) < lejania(a) ? b : a)), ultimo);
}

function cambio([desde, antes], [, ahora]) {
  return {
    desde,
    diferencia: ahora - antes,
    // Desde cero no hay porcentaje posible.
    porcentaje: antes > 0 ? (ahora / antes - 1) * 100 : null,
  };
}

/** Los puntos del último mes, para la minigráfica. */
export function ultimoMes(puntos) {
  const ultimo = puntos.at(-1)?.[0];
  return puntos.filter(([dia]) => diasEntre(dia, ultimo) <= DIAS_DE_UN_MES);
}
