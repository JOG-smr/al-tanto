// Canales RSS y Atom: el lector general y los que necesitan un arreglo propio.
import { diaEnMadrid, leerFecha } from '../horas.mjs';
import { leerFeed } from '../rss.mjs';
import { limpiarTexto } from '../texto.mjs';

export async function leerCanal(fuente, { descargar }) {
  return leerFeed(await descargar(fuente.url));
}

const FECHA_EN_EL_TITULO = /^(\d{1,2} \p{L}+ \d{2,4})\.\s*(.+)$/u;

/** El INE no pone fecha a sus noticias: la escribe en el titular ("26 Octubre 26. Hipotecas"). */
export async function leerIne(fuente, { descargar }) {
  return leerFeed(await descargar(fuente.url)).map((elemento) => {
    const [, fecha, titulo] = FECHA_EN_EL_TITULO.exec(limpiarTexto(elemento.titulo)) ?? [];
    const momento = leerFecha(fecha);
    return titulo && momento ? { ...elemento, titulo, fecha: diaEnMadrid(momento) } : elemento;
  });
}

const GRADOS_MINIMOS = 200;
const CHOLLOS_MAXIMOS = 8;

/**
 * Chollometro pone delante los "grados", que son los votos de la gente ("194° - Ventilador…"),
 * y aparte la tienda y el precio. Se cogen los chollos más votados.
 */
export async function leerChollometro(fuente, { descargar }) {
  const chollos = leerFeed(await descargar(fuente.url), { extras: ['pepper:merchant'] });
  return chollos
    .map(({ extras, ...chollo }) => {
      const [, grados, titulo] = /^(-?\d+)\s*°\s*-\s*(.+)$/.exec(chollo.titulo) ?? [];
      const { name: tienda, price: precio } = extras['pepper:merchant']?.atributos ?? {};
      const enTienda = [precio && limpiarTexto(precio).replace(/(\d)\s*€$/, '$1 €'), tienda && `en ${limpiarTexto(tienda)}`];
      return {
        ...chollo,
        titulo: titulo ?? chollo.titulo,
        grados: Number(grados ?? 0),
        detalle: enTienda.filter(Boolean).join(' ') || null,
      };
    })
    .filter(({ grados }) => grados >= GRADOS_MINIMOS)
    .sort((a, b) => b.grados - a.grados)
    .slice(0, CHOLLOS_MAXIMOS);
}
