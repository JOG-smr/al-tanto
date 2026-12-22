// Buscar en todos los informes. No toca la página, así que se puede probar con node.
import { buscarTema } from './temas.js';

export const LETRAS_MINIMAS = 2;
export const MAXIMO_DE_RESULTADOS = 40;

/** 'Informática' → 'informatica': así da igual escribir con tildes o sin ellas. */
export function simplificar(texto) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** Deja listo el texto de cada noticia una sola vez, para no repetirlo con cada letra que se escribe. */
export function prepararIndice(noticias) {
  return noticias
    .map((noticia) => ({
      ...noticia,
      buscable: simplificar(`${noticia.titulo} ${noticia.texto} ${buscarTema(noticia.tema).nombre}`),
    }))
    .sort((a, b) => b.dia.localeCompare(a.dia));
}

/**
 * Noticias que contienen todas las palabras, juntas por día y con el día más nuevo primero.
 * Devuelve null si todavía no hay letras suficientes para buscar.
 */
export function buscarNoticias(indice, consulta, maximo = MAXIMO_DE_RESULTADOS) {
  const limpia = simplificar(consulta).trim();
  if (limpia.length < LETRAS_MINIMAS) return null;

  const palabras = limpia.split(/\s+/);
  const encontradas = indice.filter(({ buscable }) => palabras.every((palabra) => buscable.includes(palabra)));

  const dias = new Map();
  for (const noticia of encontradas.slice(0, maximo)) {
    if (!dias.has(noticia.dia)) dias.set(noticia.dia, []);
    dias.get(noticia.dia).push(noticia);
  }
  return { total: encontradas.length, dias: [...dias].map(([dia, noticias]) => ({ dia, noticias })) };
}
