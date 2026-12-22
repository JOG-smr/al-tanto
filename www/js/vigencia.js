// Todo lo que depende de qué hora es: avisos activos, plazos que quedan y datos atrasados.
// No toca la página, así que se puede probar con node.
import { diaEnMadrid, fechaCorta, finDelPlazo, horaEnMadrid, textoDelPlazo, tiempoRestante } from './fechas.js';

const HORA = 60 * 60 * 1000;
const HORAS_PARA_AVISAR = 48;

/** Los avisos que valen ahora mismo, del más nuevo al más antiguo. */
export function avisosActivos(avisos, ahora = new Date()) {
  return avisos
    .filter(({ fecha, hasta }) => new Date(fecha) <= ahora && ahora < finDelPlazo(hasta))
    .sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
}

/** 'Aviso de las 13:45' si es de hoy; si no, 'Aviso del 21/12, 13:45'. */
export function cuandoFueElAviso(fecha, ahora = new Date()) {
  const dia = diaEnMadrid(fecha);
  const hora = horaEnMadrid(fecha);
  if (dia !== diaEnMadrid(ahora)) return `Aviso del ${fechaCorta(dia)}, ${hora}`;
  return hora.startsWith('01') ? `Aviso de la ${hora}` : `Aviso de las ${hora}`;
}

/** Los plazos que siguen abiertos, del que antes acaba al que más tarda, con lo que queda. */
export function plazosAbiertos(plazos, ahora = new Date()) {
  return plazos
    .map((plazo) => ({ ...plazo, queda: tiempoRestante(plazo.caduca, ahora) }))
    .filter((plazo) => plazo.queda !== null)
    .sort((a, b) => finDelPlazo(a.caduca) - finDelPlazo(b.caduca));
}

/** Cómo se enseña un plazo: 'abierto', 'pronto' (menos de 48 horas) o 'terminado'. */
export function estadoDelPlazo(caduca, ahora = new Date()) {
  const falta = finDelPlazo(caduca) - ahora;
  const texto = textoDelPlazo(caduca);
  if (falta <= 0) return { estado: 'terminado', texto: texto.replace('Hasta', 'Terminó') };
  return { estado: falta < HORAS_PARA_AVISAR * HORA ? 'pronto' : 'abierto', texto };
}

/** Horas completas que han pasado desde un momento. */
export function horasDesde(momento, ahora = new Date()) {
  return Math.floor((ahora - new Date(momento)) / HORA);
}
