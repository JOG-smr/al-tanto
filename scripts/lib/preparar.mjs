// De lo que da cada fuente a titulares limpios, con su tema y dentro de plazo.
import { HORA, iso, leerFecha, momentoEnMadrid } from './horas.mjs';
import { clasificar, debeDescartarse } from './temas.mjs';
import { enlaceHttps, limpiarTexto, limpiarTitulo, recortar } from './texto.mjs';

const LARGO_MINIMO = 12;
const LARGO_MAXIMO = 200;
const SOLO_DIA = /^\d{4}-\d{2}-\d{2}$/;

export function prepararTitulares(encontrados, fuente, ahora) {
  const titulares = [];
  for (const encontrado of encontrados) {
    const titular = preparar(encontrado, fuente, ahora);
    if (titular) titulares.push(titular);
    if (titulares.length >= fuente.maximo) break;
  }
  return titulares;
}

function preparar(encontrado, fuente, ahora) {
  const titulo = recortar(limpiarTitulo(encontrado.titulo, fuente.nombre), LARGO_MAXIMO);
  const enlace = enlaceHttps(encontrado.enlace, fuente.web);
  if (titulo.length < LARGO_MINIMO || !enlace) return null;

  const momento = momentoDelTitular(encontrado, ahora);
  if (!encontrado.vigente && !estaEnPlazo(momento, fuente.horas, ahora)) return null;

  const datos = { titulo, enlace, categorias: encontrado.categorias, tema: fuente.tema };
  if (debeDescartarse(datos)) return null;
  const tema = clasificar(datos);
  if (!tema) return null;

  return {
    titulo,
    enlace,
    medio: fuente.nombre,
    tipo: fuente.tipo,
    tema,
    temaFijo: fuente.tema !== null,
    fecha: iso(momento ?? ahora),
    idioma: encontrado.idioma ?? fuente.idioma,
    detalle: encontrado.detalle ? recortar(limpiarTexto(encontrado.detalle), LARGO_MAXIMO) : null,
    caduca: encontrado.caduca ?? null,
    relevancia: encontrado.relevancia,
    clave: encontrado.clave,
  };
}

/** Si la fuente solo da el día, cuenta como publicado a mediodía (o ahora, si aún no ha llegado). */
function momentoDelTitular({ fecha }, ahora) {
  if (!fecha) return null;
  if (!SOLO_DIA.test(fecha)) return leerFecha(fecha);
  const mediodia = momentoEnMadrid(fecha, '12:00');
  return mediodia > ahora && mediodia - ahora < 12 * HORA ? ahora : mediodia;
}

function estaEnPlazo(momento, horas, ahora) {
  if (!momento) return false;
  const antiguedad = ahora - momento;
  return antiguedad >= -HORA && antiguedad <= horas * HORA;
}

/** Titulares de la hora anterior de los medios que ahora no responden, si tienen menos de un día. */
export function titularesRescatados(anterior, medios, ahora) {
  return (anterior?.noticias ?? [])
    .filter((noticia) => medios.has(noticia.medio) && estaEnPlazo(new Date(noticia.fecha), 24, ahora))
    .filter(({ caduca }) => !caduca || new Date(caduca) > ahora)
    .map(({ id, tambien, ...titular }) => ({ ...titular, temaFijo: true }));
}
