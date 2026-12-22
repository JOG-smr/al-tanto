// Todas las fechas se enseñan en hora de Madrid, esté donde esté quien mira.
export const ZONA = 'Europe/Madrid';

const SOLO_FECHA = /^\d{4}-\d{2}-\d{2}$/;

const formatoDia = new Intl.DateTimeFormat('en-CA', { timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit' });
const formatoHora = new Intl.DateTimeFormat('es-ES', { timeZone: ZONA, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const formatoSemana = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', weekday: 'long' });

/** Día en Madrid como AAAA-MM-DD. */
export function diaEnMadrid(momento = new Date()) {
  return formatoDia.format(new Date(momento));
}

/** '2026-12-22' → '22/12/2026' */
export function fechaLarga(dia) {
  const [a, m, d] = dia.split('-');
  return `${d}/${m}/${a}`;
}

/** '2026-12-22' → '22/12' */
export function fechaCorta(dia) {
  return fechaLarga(dia).slice(0, 5);
}

/** '2026-12-22' → 'martes' */
export function diaDeLaSemana(dia) {
  return formatoSemana.format(new Date(`${dia}T12:00:00Z`));
}

/** Momento ISO → '13:17' */
export function horaEnMadrid(momento) {
  return formatoHora.format(new Date(momento));
}

/** Suma días a una fecha AAAA-MM-DD. */
export function sumarDias(dia, dias) {
  const fecha = new Date(`${dia}T12:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

/** Momento en que caduca algo. Una fecha sin hora vale hasta el final de ese día en Madrid. */
export function finDelPlazo(caduca) {
  if (!SOLO_FECHA.test(caduca)) return new Date(caduca);
  // Medianoche del día siguiente en Madrid: se prueba con los dos desfases posibles (+1 y +2).
  const siguiente = sumarDias(caduca, 1);
  for (const desfase of ['+01:00', '+02:00']) {
    const momento = new Date(`${siguiente}T00:00:00${desfase}`);
    if (diaEnMadrid(momento) === siguiente && horaEnMadrid(momento) === '00:00') return momento;
  }
  return new Date(`${siguiente}T00:00:00+01:00`);
}

/** 'Hasta el 25/12 a las 08:59' o 'Hasta el 07/01' */
export function textoDelPlazo(caduca) {
  if (SOLO_FECHA.test(caduca)) return `Hasta el ${fechaCorta(caduca)}`;
  return `Hasta el ${fechaCorta(diaEnMadrid(caduca))} a las ${horaEnMadrid(caduca)}`;
}

/** Lo que queda, en palabras: '35 minutos', '9 horas', '1 día', '3 días'. null si ya pasó. */
export function tiempoRestante(caduca, ahora = new Date()) {
  const minutos = Math.floor((finDelPlazo(caduca) - ahora) / 60000);
  if (minutos <= 0) return null;
  if (minutos < 60) return contar(minutos, 'minuto', 'minutos');
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return contar(horas, 'hora', 'horas');
  return contar(Math.floor(horas / 24), 'día', 'días');
}

function contar(cantidad, singular, plural) {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`;
}
