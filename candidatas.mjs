import { writeFile } from 'node:fs/promises';
import { FUENTES } from './scripts/fuentes.mjs';
const urls = [...FUENTES.filter((f) => Array.isArray(f.url)).flatMap((f) => f.url),
  'https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/',
  'https://sedeaplicaciones.minetur.gob.es/', 'https://geoportalgasolineras.es/', 'https://www.lavanguardia.com/rss/local/valencia.xml',
  'https://www.elperiodicodeespana.com/es/rss/rss_portada.xml', 'https://www.informacion.es/rss/', 'https://www.abc.es/rss/2.0/portada/', 'https://www.rtve.es/noticias/ultimas-noticias/', 'https://www.lasexta.com/rss/', 'https://www.antena3.com/rss/', 'https://www.lasprovincias.es/rss/2.0/?section=sucesos', 'https://www.lasprovincias.es/rss/2.0/sucesos/', 'https://www.20minutos.es/rss/sucesos/', 'https://www.europapress.es/rss/rss.aspx?ch=00066'];
const salida = [];
for (const url of urls) {
  const t = Date.now();
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'AlTanto/1.0', 'Accept-Language': 'es-ES,es;q=0.9' }, signal: AbortSignal.timeout(15000) });
    const texto = await r.text();
    const titulos = [...texto.matchAll(/<title>([\s\S]*?)<\/title>/g)].slice(0, 5).map((m) => m[1].trim());
    salida.push({ url, final: r.url, estado: r.status, tipo: r.headers.get('content-type'), ms: Date.now() - t, largo: texto.length, elementos: (texto.match(/<item|<entry/g) ?? []).length, fecha: /<(?:pubDate|updated)>([^<]*)/.exec(texto)?.[1], titulos });
  } catch (e) { salida.push({ url, ms: Date.now() - t, error: `${e.name} ${e.message} ${e.cause?.code ?? ''}` }); }
}
await writeFile('candidatas.json', JSON.stringify(salida, null, 1));
