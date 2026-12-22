// Lo más compartido en Hacker News y en Mastodon, con sus API públicas.
import { HORA, iso } from '../horas.mjs';
import { limpiarTitulo } from '../texto.mjs';

const PUNTOS_MINIMOS = 150;
const enEspanol = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });

export async function leerHackerNews(fuente, { ahora, descargarJson }) {
  const desde = Math.floor((ahora.getTime() - 24 * HORA) / 1000);
  const filtros = encodeURIComponent(`created_at_i>${desde},points>${PUNTOS_MINIMOS}`);
  const { hits } = await descargarJson(`${fuente.url}?tags=story&numericFilters=${filtros}&hitsPerPage=100`);
  return hits.map((historia) => {
    const debate = `https://news.ycombinator.com/item?id=${historia.objectID}`;
    return {
      titulo: historia.title,
      // Si la web original no tiene https, se enlaza el debate, que sí lo tiene.
      enlace: /^https:\/\//.test(historia.url ?? '') ? historia.url : debate,
      fecha: iso(historia.created_at),
      detalle: `${enEspanol.format(historia.points)} puntos y ${enEspanol.format(historia.num_comments ?? 0)} comentarios`,
    };
  });
}

const IDIOMAS = new Set(['es', 'ca', 'en']);

export async function leerMastodon(fuente, { descargarJson }) {
  const enlaces = await descargarJson(fuente.url);
  return enlaces
    // Sin fecha de publicación no se sabe si es de hoy o de hace años.
    .filter((enlace) => enlace.type === 'link' && enlace.published_at && IDIOMAS.has(enlace.language))
    .map((enlace) => {
      const cuentas = Number(enlace.history?.[0]?.accounts ?? 0) + Number(enlace.history?.[1]?.accounts ?? 0);
      return {
        titulo: limpiarTitulo(enlace.title, enlace.provider_name ?? ''),
        enlace: enlace.url,
        fecha: iso(enlace.published_at),
        idioma: enlace.language,
        detalle: `Publicado en ${enlace.provider_name || new URL(enlace.url).hostname}, compartido por ${enEspanol.format(cuentas)} cuentas`,
      };
    });
}
