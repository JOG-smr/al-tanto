// De dónde salen los titulares de "En directo".
//
// Para añadir una fuente, copia una línea y cambia sus datos:
//   id      nombre corto y único, sin espacios ni tildes
//   nombre  cómo se lee en la app
//   tipo    'oficial' (gobiernos, organismos y empresas), 'periodico' o 'redes'
//   tema    uno de los temas de www/js/temas.js, o null para que lo decida lib/temas.mjs
//   web     su página principal
//   url     la dirección de su canal RSS o Atom; en una lista, se prueba la primera y luego las demás
// Opcionales:
//   lector  quién sabe leerla, si no es un canal normal (lista en lib/lectores/todos.mjs)
//   horas   cuántas horas vale un titular (24 si no se dice nada)
//   idioma  'es' si no se dice nada
//   maximo  cuántos titulares se cogen como mucho
// Se enseñan solo el titular, el medio y el enlace: la noticia se lee en su web.

const DOS_DIAS = 48;
const TRES_DIAS = 72;

const oficiales = [
  { id: 'boe', nombre: 'BOE', tema: 'leyes', web: 'https://www.boe.es/', lector: 'boe', horas: DOS_DIAS, maximo: 12 },
  { id: 'moncloa', nombre: 'La Moncloa', tema: null, web: 'https://www.lamoncloa.gob.es/', lector: 'moncloa', url: 'https://www.lamoncloa.gob.es/serviciosdeprensa/notasprensa/Paginas/index.aspx', horas: DOS_DIAS },
  { id: 'gva', nombre: 'Generalitat Valenciana', tema: 'leyes', web: 'https://comunica.gva.es/', url: ['https://comunica.gva.es/es/rss', 'https://comunica.gva.es/es/inicio/-/asset_publisher/rss'], horas: DOS_DIAS },
  { id: 'aemet', nombre: 'AEMET', tema: 'otros', web: 'https://www.aemet.es/es/eltiempo/prediccion/avisos?w=hoy&k=val', lector: 'aemet', url: 'https://www.aemet.es/documentos_d/eltiempo/prediccion/avisos/rss/CAP_AFAC77_RSS.xml' },
  { id: 'aesan', nombre: 'AESAN', tema: 'otros', web: 'https://www.aesan.gob.es/', lector: 'aesan', url: 'https://www.aesan.gob.es/alertas', horas: DOS_DIAS },
  { id: 'incibe', nombre: 'INCIBE', tema: 'informatica', web: 'https://www.incibe.es/', url: ['https://www.incibe.es/ciudadania/avisos/feed', 'https://www.incibe.es/feed/avisos-seguridad/all', 'https://www.incibe.es/incibe-cert/alerta-temprana/avisos/feed'], horas: TRES_DIAS },
  { id: 'bce', nombre: 'Banco Central Europeo', tema: 'economia', web: 'https://www.ecb.europa.eu/', url: 'https://www.ecb.europa.eu/rss/press.html', horas: TRES_DIAS, idioma: 'en' },
  { id: 'ine', nombre: 'INE', tema: 'economia', web: 'https://www.ine.es/', lector: 'ine', url: ['https://www.ine.es/dyngs/INEbase/es/rss/notas_prensa.xml', 'https://www.ine.es/rss/ine_notas.xml', 'https://www.ine.es/prensa/rss.xml'], horas: TRES_DIAS },
  { id: 'openai', nombre: 'OpenAI', tema: 'ia', web: 'https://openai.com/news/', url: ['https://openai.com/news/rss.xml', 'https://openai.com/blog/rss.xml'], horas: DOS_DIAS, idioma: 'en' },
  { id: 'google-ia', nombre: 'Google', tema: 'ia', web: 'https://blog.google/technology/ai/', url: ['https://blog.google/technology/ai/rss/', 'https://blog.google/innovation-and-ai/technology/ai/rss/'], horas: DOS_DIAS, idioma: 'en' },
  { id: 'deepmind', nombre: 'Google DeepMind', tema: 'ia', web: 'https://deepmind.google/', url: 'https://deepmind.google/blog/rss.xml', horas: TRES_DIAS, idioma: 'en' },
  { id: 'huggingface-blog', nombre: 'Hugging Face', tema: 'ia', web: 'https://huggingface.co/blog', url: 'https://huggingface.co/blog/feed.xml', horas: DOS_DIAS, idioma: 'en' },
  { id: 'github-novedades', nombre: 'GitHub', tema: 'informatica', web: 'https://github.blog/changelog/', url: 'https://github.blog/changelog/feed/', horas: DOS_DIAS, idioma: 'en', maximo: 4 },
];

const ofertas = [
  { id: 'epic', nombre: 'Epic Games', tipo: 'oficial', tema: 'ofertas', web: 'https://store.epicgames.com/es-ES/free-games', lector: 'epic', url: 'https://store-site-backend-static-ipv4.ak.epicgames.com/freeGamesPromotions?locale=es-ES&country=ES&allowCountries=ES' },
  { id: 'steam', nombre: 'Steam', tipo: 'oficial', tema: 'ofertas', web: 'https://store.steampowered.com/specials', lector: 'steam', url: 'https://store.steampowered.com/api/featuredcategories?cc=es&l=spanish' },
  { id: 'chollometro', nombre: 'Chollometro', tipo: 'redes', tema: 'ofertas', web: 'https://www.chollometro.com/', lector: 'chollometro', url: ['https://www.chollometro.com/rss/populares', 'https://www.chollometro.com/rss/hot', 'https://www.chollometro.com/rss'], horas: TRES_DIAS },
  { id: 'compradiccion', nombre: 'Compradicción', tipo: 'periodico', tema: 'ofertas', web: 'https://www.compradiccion.com/', url: ['https://feeds.weblogssl.com/compradiccion', 'https://www.compradiccion.com/feedburner.xml'], horas: 36, maximo: 6 },
];

const repositorios = [
  { id: 'github-nuevos', nombre: 'GitHub', tipo: 'oficial', busqueda: 'stars:>300', maximo: 8 },
  { id: 'github-agentes', nombre: 'GitHub', tipo: 'oficial', busqueda: 'topic:ai-agents stars:>50', maximo: 5 },
  { id: 'github-mcp', nombre: 'GitHub', tipo: 'oficial', busqueda: 'topic:mcp stars:>50', maximo: 4 },
  { id: 'github-claude-code', nombre: 'GitHub', tipo: 'oficial', busqueda: 'topic:claude-code stars:>50', maximo: 4 },
].map((fuente) => ({ ...fuente, tema: 'repos', web: 'https://github.com/search', lector: 'github', idioma: 'en', horas: 14 * 24 }));

const modelos = [
  { id: 'huggingface-modelos', nombre: 'Hugging Face', tipo: 'oficial', tema: 'repos', web: 'https://huggingface.co/models?sort=trending', lector: 'huggingface', url: 'https://huggingface.co/api/models?sort=trendingScore&direction=-1&limit=20', maximo: 5 },
];

/** Varias secciones del mismo medio: comparten nombre y web. */
function secciones(nombre, web, lista, comunes = {}) {
  return lista.map(([id, tema, url]) => ({ id, nombre, web, tema, url, ...comunes }));
}

const periodicos = [
  ...secciones('elDiario.es', 'https://www.eldiario.es/', [
    ['eldiario', null, 'https://www.eldiario.es/rss/'],
    ['eldiario-economia', 'economia', 'https://www.eldiario.es/rss/economia/'],
    ['eldiario-tecnologia', 'informatica', 'https://www.eldiario.es/rss/tecnologia/'],
    ['eldiario-valencia', null, 'https://www.eldiario.es/rss/comunitat-valenciana/'],
  ]),
  ...secciones('El País', 'https://elpais.com/', [
    ['elpais', null, 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada'],
    ['elpais-internacional', 'geopolitica', 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/internacional/portada'],
    ['elpais-economia', 'economia', 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/economia/portada'],
    ['elpais-tecnologia', 'informatica', 'https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/tecnologia/portada'],
  ]),
  ...secciones('El Mundo', 'https://www.elmundo.es/', [
    ['elmundo', null, 'https://e00-elmundo.uecdn.es/elmundo/rss/portada.xml'],
    ['elmundo-internacional', 'geopolitica', 'https://e00-elmundo.uecdn.es/elmundo/rss/internacional.xml'],
  ]),
  ...secciones('La Vanguardia', 'https://www.lavanguardia.com/', [
    ['lavanguardia', null, 'https://www.lavanguardia.com/rss/home.xml'],
    ['lavanguardia-sucesos', 'sucesos', 'https://www.lavanguardia.com/rss/sucesos.xml'],
    ['lavanguardia-economia', 'economia', 'https://www.lavanguardia.com/rss/economia.xml'],
    ['lavanguardia-internacional', 'geopolitica', 'https://www.lavanguardia.com/rss/internacional.xml'],
  ]),
  ...secciones('20minutos', 'https://www.20minutos.es/', [
    ['20minutos', null, 'https://www.20minutos.es/rss/'],
    ['20minutos-sucesos', 'sucesos', ['https://www.20minutos.es/rss/sucesos/', 'https://www.20minutos.es/rss/nacional/']],
    ['20minutos-valencia', null, 'https://www.20minutos.es/rss/valencia/'],
  ]),
  ...secciones('RTVE', 'https://www.rtve.es/noticias/', [
    ['rtve', null, 'https://api2.rtve.es/rss/temas_noticias.xml'],
    ['rtve-mundo', 'geopolitica', 'https://api2.rtve.es/rss/temas_mundo.xml'],
    ['rtve-economia', 'economia', 'https://api2.rtve.es/rss/temas_economia.xml'],
  ]),
  ...secciones('Europa Press', 'https://www.europapress.es/', [
    ['europapress', null, 'https://www.europapress.es/rss/rss.aspx'],
    ['europapress-valencia', null, 'https://www.europapress.es/rss/rss.aspx?ch=00288'],
    ['europapress-portaltic', 'informatica', 'https://www.europapress.es/rss/rss.aspx?ch=00564'],
  ]),
  ...secciones('El Confidencial', 'https://www.elconfidencial.com/', [
    ['elconfidencial', null, 'https://rss.elconfidencial.com/espana/'],
    ['elconfidencial-tecnologia', 'informatica', 'https://rss.elconfidencial.com/tecnologia/'],
  ]),
  { id: 'euronews', nombre: 'Euronews', tema: 'geopolitica', web: 'https://es.euronews.com/', url: 'https://es.euronews.com/rss?format=mrss&level=theme&name=news' },
  { id: 'bbc', nombre: 'BBC Mundo', tema: 'geopolitica', web: 'https://www.bbc.com/mundo', url: 'https://feeds.bbci.co.uk/mundo/rss.xml' },
  { id: 'dw', nombre: 'DW', tema: 'geopolitica', web: 'https://www.dw.com/es/', url: ['https://rss.dw.com/xml/rss-sp-all', 'https://rss.dw.com/rdf/rss-sp-all'] },
  { id: 'france24', nombre: 'France 24', tema: 'geopolitica', web: 'https://www.france24.com/es/', url: 'https://www.france24.com/es/rss' },
  { id: 'valenciaplaza', nombre: 'Valencia Plaza', tema: null, web: 'https://valenciaplaza.com/', url: ['https://valenciaplaza.com/feed', 'https://valenciaplaza.com/rss', 'https://valenciaplaza.com/rss/feed'] },
  { id: 'levante', nombre: 'Levante-EMV', tema: null, web: 'https://www.levante-emv.com/', url: ['https://www.levante-emv.com/rss/section/13069', 'https://www.levante-emv.com/rss', 'https://www.levante-emv.com/elementosInt/rss/1'] },
  { id: 'lasprovincias', nombre: 'Las Provincias', tema: null, web: 'https://www.lasprovincias.es/', url: ['https://www.lasprovincias.es/rss/2.0/portada/', 'https://www.lasprovincias.es/rss/2.0/?section=ultima-hora'] },
  { id: 'xataka', nombre: 'Xataka', tema: 'informatica', web: 'https://www.xataka.com/', url: ['https://www.xataka.com/feedburner.xml', 'https://feeds.weblogssl.com/xataka2'] },
  { id: 'genbeta', nombre: 'Genbeta', tema: 'informatica', web: 'https://www.genbeta.com/', url: ['https://www.genbeta.com/feedburner.xml', 'https://feeds.weblogssl.com/genbeta'] },
  { id: 'chapuzas', nombre: 'El Chapuzas Informático', tema: 'informatica', web: 'https://elchapuzasinformatico.com/', url: 'https://elchapuzasinformatico.com/feed/' },
  { id: 'profesionalreview', nombre: 'Profesional Review', tema: 'informatica', web: 'https://www.profesionalreview.com/', url: 'https://www.profesionalreview.com/feed/' },
  { id: 'eleconomista', nombre: 'elEconomista', tema: 'economia', web: 'https://www.eleconomista.es/', url: ['https://www.eleconomista.es/rss/rss-economia.php', 'https://www.eleconomista.es/rss/rss-portada.php'] },
  { id: 'cincodias', nombre: 'Cinco Días', tema: 'economia', web: 'https://cincodias.elpais.com/', url: 'https://feeds.elpais.com/mrss-s/pages/ep/site/cincodias.elpais.com/portada' },
  { id: 'maldita', nombre: 'Maldita', tema: 'otros', web: 'https://maldita.es/', url: ['https://maldita.es/feed/', 'https://maldita.es/malditobulo/feed/'], horas: 36, maximo: 4 },
  { id: 'newtral', nombre: 'Newtral', tema: 'otros', web: 'https://www.newtral.es/', url: ['https://www.newtral.es/feed/', 'https://www.newtral.es/zona-verificacion/fakes/feed/'], horas: 36, maximo: 4 },
];

const redes = [
  { id: 'meneame', nombre: 'Menéame', tema: null, web: 'https://www.meneame.net/', url: ['https://www.meneame.net/rss', 'https://www.meneame.net/rss?status=published'] },
  { id: 'hackernews', nombre: 'Hacker News', tema: 'informatica', web: 'https://news.ycombinator.com/', lector: 'hackernews', url: 'https://hn.algolia.com/api/v1/search_by_date', idioma: 'en', maximo: 12 },
  { id: 'mastodon-es', nombre: 'Mastodon', tema: null, web: 'https://masto.es/explore/links', lector: 'mastodon', url: ['https://masto.es/api/v1/trends/links?limit=20', 'https://mastodon.social/api/v1/trends/links?limit=20'] },
];

export const FUENTES = [
  ...oficiales.map((fuente) => ({ tipo: 'oficial', ...fuente })),
  ...ofertas,
  ...repositorios,
  ...modelos,
  ...periodicos.map((fuente) => ({ tipo: 'periodico', ...fuente })),
  ...redes.map((fuente) => ({ tipo: 'redes', ...fuente })),
].map((fuente) => ({ horas: 24, idioma: 'es', maximo: 40, lector: 'canal', ...fuente }));
