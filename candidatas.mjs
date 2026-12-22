import { writeFile } from 'node:fs/promises';
const urls = `https://api2.rtve.es/rss/temas_noticias.xml
https://www.rtve.es/api/noticias.json?size=5
https://api.rtve.es/api/noticias.json?size=5
https://www.rtve.es/rss/temas_noticias.xml
https://www.rtve.es/rss/
https://ine.es/dyngs/Prensa/es/rssNovedades.xml
https://www.ine.es/dyngs/Prensa/es/rssNovedades.xml
https://dogv.gva.es/es/rss
https://dogv.gva.es/es
https://dogv.gva.es/es/inici
https://comunica.gva.es/es
https://comunica.gva.es/es/notes-de-premsa
https://comunica.gva.es/robots.txt
https://dogv.gva.es/robots.txt
https://www.boe.es/datosabiertos/api/boe/sumario/20261222
https://www.boe.es/rss/boe.php?s=1
https://www.boe.es/rss/canal.php?c=ultimas
https://www.boe.es/diario_boe/ultimo.php
https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroProvincia/46
https://energia.serviciosmin.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/FiltroProvincia/46
https://www.levante-emv.com/robots.txt
https://www.apuntmedia.es/rss
https://www.apuntmedia.es/noticies/rss
https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss/CAP_AFAC77_RSS.xml`.split('\n');
const salida = [];
for (const url of urls) {
  const t = Date.now();
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'AlTanto/1.0', 'Accept-Language': 'es-ES,es;q=0.9' }, signal: AbortSignal.timeout(25000) });
    const texto = await r.text();
    const canales = [...texto.matchAll(/(?:href|src)="([^"]*(?:rss|feed|atom)[^"]*)"/gi)].slice(0, 15).map((m) => m[1]);
    salida.push({ url, final: r.url, estado: r.status, tipo: r.headers.get('content-type'), ms: Date.now() - t, largo: texto.length, canales, principio: texto.slice(0, 1800) });
  } catch (e) { salida.push({ url, ms: Date.now() - t, error: `${e.name} ${e.message} ${e.cause?.code ?? ''}` }); }
}
await writeFile('candidatas.json', JSON.stringify(salida, null, 1));
