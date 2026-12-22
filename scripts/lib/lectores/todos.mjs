// Nombre de cada lector, tal como se escribe en el campo `lector` de fuentes.mjs.
//
// Un lector recibe la fuente y las herramientas ({ ahora, descargar, descargarJson, claveDeGitHub })
// y devuelve titulares: { titulo, enlace, fecha } y, si los tiene, categorias, idioma, detalle, caduca,
// relevancia y clave. `fecha` puede ser solo el día. Con `vigente: true` el titular vale mientras la
// fuente lo siga dando (una rebaja, un aviso del tiempo), sin mirar cuántas horas tiene.
import { leerAemet } from './aemet.mjs';
import { leerBoe } from './boe.mjs';
import { leerCanal, leerChollometro, leerIne } from './canales.mjs';
import { leerEpic, leerSteam } from './juegos.mjs';
import { leerAesan, leerMoncloa } from './paginas.mjs';
import { leerHackerNews, leerMastodon } from './redes.mjs';
import { leerGitHub, leerModelosDeHuggingFace } from './repositorios.mjs';

export const LECTORES = {
  canal: leerCanal,
  aemet: leerAemet,
  aesan: leerAesan,
  boe: leerBoe,
  chollometro: leerChollometro,
  epic: leerEpic,
  github: leerGitHub,
  hackernews: leerHackerNews,
  huggingface: leerModelosDeHuggingFace,
  ine: leerIne,
  mastodon: leerMastodon,
  moncloa: leerMoncloa,
  steam: leerSteam,
};
