// Precios con datos oficiales: euro (BCE), luz por horas (Red Eléctrica) y carburantes (Ministerio).
import { diaEnMadrid, sumarDias } from './horas.mjs';
import { ErrorDeFuente, MB } from './red.mjs';

const EURO = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml';
const LUZ = 'https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real';
const CARBURANTES = 'https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/';

export const FUENTES_DE_PRECIOS = [
  { id: 'precio-euro', nombre: 'Banco Central Europeo, cambio del euro', web: 'https://www.ecb.europa.eu/', leer: leerEuro },
  { id: 'precio-luz', nombre: 'Red Eléctrica, precio de la luz', web: 'https://www.ree.es/', leer: leerLuz },
  { id: 'precio-carburantes', nombre: 'Ministerio, precio de los carburantes', web: 'https://geoportalgasolineras.es/', leer: leerCarburantes },
].map((fuente) => ({ ...fuente, tipo: 'oficial', tema: 'precios' }));

/** Dólares por euro de los últimos 90 días. Devuelve { series: { euro: [[dia, valor]] } }. */
export async function leerEuro({ descargar }) {
  const puntos = puntosDelEuro(await descargar(EURO));
  if (puntos.length === 0) throw new ErrorDeFuente('Formato inesperado');
  return { series: { euro: puntos } };
}

export function puntosDelEuro(xml) {
  return xml.split(/<Cube time="/).slice(1).flatMap((dia) => {
    const fecha = dia.slice(0, 10);
    const valor = Number(/currency="USD" rate="([\d.]+)"/.exec(dia)?.[1]);
    return /^\d{4}-\d{2}-\d{2}$/.test(fecha) && valor > 0 ? [[fecha, valor]] : [];
  }).sort(porFecha);
}

/** Tarifa regulada (PVPC) de hoy y, si ya se conoce, la de mañana. */
export async function leerLuz({ ahora, descargarJson }) {
  const hoy = diaEnMadrid(ahora);
  const manana = sumarDias(hoy, 1);
  const pedir = async (dia, opciones) => {
    const url = `${LUZ}?start_date=${dia}T00:00&end_date=${dia}T23:59&time_trunc=hour`;
    return horasDeLuz(await descargarJson(url, opciones), dia);
  };
  const deHoy = await pedir(hoy);
  if (!deHoy) throw new ErrorDeFuente('Formato inesperado');
  // La de mañana sale hacia las 20:30. Antes, la API responde con un error, que no es un fallo.
  const deManana = await pedir(manana, { reintentos: 0 }).catch(() => null);
  return {
    luz: { hoy: deHoy, manana: deManana },
    series: { luz: [[hoy, redondear(media(deHoy.horas.map(({ precio }) => precio)), 4)]] },
  };
}

/** Respuesta de Red Eléctrica (€/MWh) → { fecha, horas: [{ hora, precio }] } en €/kWh, o null. */
export function horasDeLuz(respuesta, dia) {
  const pvpc = respuesta?.included?.find(({ type, id }) => /pvpc/i.test(type) || id === '1001');
  const horas = (pvpc?.attributes?.values ?? [])
    .filter(({ datetime, value }) => datetime?.startsWith(dia) && Number.isFinite(value))
    .map(({ datetime, value }) => ({ hora: Number(datetime.slice(11, 13)), precio: redondear(value / 1000, 5) }));
  // 23 y 25 son los días en que cambia la hora.
  return horas.length >= 23 && horas.length <= 25 ? { fecha: dia, horas } : null;
}

/** Media de todas las gasolineras de España. */
export async function leerCarburantes({ ahora, descargarJson }) {
  const respuesta = await descargarJson(CARBURANTES, { espera: 45_000, maximo: 40 * MB });
  const gasolineras = respuesta?.ListaEESSPrecio;
  if (!Array.isArray(gasolineras) || gasolineras.length < 1000) throw new ErrorDeFuente('Formato inesperado');
  const hoy = diaEnMadrid(ahora);
  return {
    series: {
      gasolina95: [[hoy, mediaDelProducto(gasolineras, 'Precio Gasolina 95 E5')]],
      diesel: [[hoy, mediaDelProducto(gasolineras, 'Precio Gasoleo A')]],
    },
  };
}

export function mediaDelProducto(gasolineras, producto) {
  const precios = gasolineras
    .map((gasolinera) => Number(String(gasolinera[producto] ?? '').replace(',', '.')))
    // Fuera de este margen es un error al teclear, no un precio.
    .filter((precio) => precio > 0.5 && precio < 4);
  if (precios.length === 0) throw new ErrorDeFuente('Formato inesperado');
  return redondear(media(precios), 3);
}

/**
 * Añade puntos a las series del historial. Un día que ya está se queda como está,
 * salvo que se pida `reemplazar`. No modifica lo que recibe.
 */
export function unirPuntos(precios, nuevos, { reemplazar = false, maximo = 400 } = {}) {
  return {
    ...precios,
    series: precios.series.map((serie) => {
      const puntos = new Map(serie.puntos);
      for (const [dia, valor] of nuevos[serie.id] ?? []) {
        if (reemplazar || !puntos.has(dia)) puntos.set(dia, valor);
      }
      return { ...serie, puntos: [...puntos].sort(porFecha).slice(-maximo) };
    }),
  };
}

function porFecha([a], [b]) {
  return a < b ? -1 : Number(a > b);
}

function media(numeros) {
  return numeros.reduce((suma, numero) => suma + numero, 0) / numeros.length;
}

function redondear(numero, decimales) {
  return Number(numero.toFixed(decimales));
}
