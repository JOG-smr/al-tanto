// Limpieza de los textos y enlaces que llegan de fuera.

const CON_NOMBRE = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', shy: '',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', uuml: 'ü', ntilde: 'ñ', ccedil: 'ç',
  Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Uuml: 'Ü', Ntilde: 'Ñ', Ccedil: 'Ç',
  agrave: 'à', egrave: 'è', igrave: 'ì', ograve: 'ò', ugrave: 'ù', Agrave: 'À', Egrave: 'È', Ograve: 'Ò',
  acirc: 'â', ecirc: 'ê', icirc: 'î', ocirc: 'ô', ucirc: 'û', auml: 'ä', euml: 'ë', iuml: 'ï', ouml: 'ö',
  Auml: 'Ä', Euml: 'Ë', Iuml: 'Ï', Ouml: 'Ö', atilde: 'ã', otilde: 'õ', aring: 'å', oslash: 'ø', szlig: 'ß',
  iquest: '¿', iexcl: '¡', laquo: '«', raquo: '»', ldquo: '“', rdquo: '”', bdquo: '„', lsquo: '‘', rsquo: '’', sbquo: '‚',
  ndash: '–', mdash: '—', hellip: '…', middot: '·', bull: '•', euro: '€', pound: '£', yen: '¥', cent: '¢',
  ordm: 'º', ordf: 'ª', deg: '°', sup2: '²', sup3: '³', frac12: '½', plusmn: '±', times: '×', divide: '÷',
  copy: '©', reg: '®', trade: '™', sect: '§', ensp: ' ', emsp: ' ', thinsp: ' ', zwnj: '', zwj: '\u200d',
};

const ENTIDAD = /&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z][a-z0-9]{1,15});/gi;

function traducirEntidad(completa, codigo) {
  if (codigo[0] !== '#') return CON_NOMBRE[codigo] ?? CON_NOMBRE[codigo.toLowerCase()] ?? completa;
  const numero = /^#x/i.test(codigo) ? parseInt(codigo.slice(2), 16) : Number(codigo.slice(1));
  const valido = numero > 0 && numero <= 0x10ffff && !(numero >= 0xd800 && numero <= 0xdfff);
  return valido ? String.fromCodePoint(numero) : ' ';
}

/** 'Caf&eacute; &amp;quot;solo&amp;quot;' → 'Café "solo"'. Algunos medios las escriben dos veces. */
export function decodificarEntidades(texto) {
  let actual = String(texto);
  for (let vuelta = 0; vuelta < 3 && actual.includes('&'); vuelta += 1) {
    const siguiente = actual.replace(ENTIDAD, traducirEntidad);
    if (siguiente === actual) break;
    actual = siguiente;
  }
  return actual;
}

/** Quita etiquetas HTML, caracteres invisibles y espacios repetidos. */
export function limpiarTexto(texto) {
  return decodificarEntidades(String(texto ?? '').slice(0, 5000))
    // Solo cuenta como etiqueta si detrás de < va una letra: así "2 < 3" se queda como está.
    .replace(/<\/?[a-z][^<>]{0,1000}>/gi, ' ')
    .replace(/[\u0000-\u001f\u007f-\u009f\u00a0\u200b\u200e\u200f\u2028-\u202e\u2060\ufeff]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/ ([,;:.!?»”])(?=\s|$)/g, '$1')
    .trim();
}

export function sinTildes(texto) {
  return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

const SEPARADOR_FINAL = /\s+[-–—|·]\s+/g;
const ETIQUETA_INICIAL = /^(?:en directo|directo|última hora|ultima hora|minuto a minuto|minut a minut|vídeo|video|fotos|podcast|exclusiva|live updates?|live)\s*[|:]\s*/i;

/**
 * Titular listo para enseñar: sin etiquetas, sin 'DIRECTO |' delante y sin el
 * nombre del medio detrás (' - El País', ' | Xataka').
 */
export function limpiarTitulo(texto, medio = '') {
  let titulo = limpiarTexto(texto).replace(ETIQUETA_INICIAL, '');
  const separadores = [...titulo.matchAll(SEPARADOR_FINAL)];
  const ultimo = separadores.at(-1);
  if (ultimo && ultimo.index > 0) {
    const coletilla = titulo.slice(ultimo.index + ultimo[0].length);
    if (esElMedio(coletilla, medio)) titulo = titulo.slice(0, ultimo.index);
  }
  return titulo.trim();
}

function esElMedio(coletilla, medio) {
  const simple = (texto) => sinTildes(texto).replace(/\.(es|com|net|org)$/, '').replace(/[^a-z0-9]/g, '');
  return medio !== '' && simple(coletilla) === simple(medio);
}

/** Corta por una palabra entera y pone puntos suspensivos. */
export function recortar(texto, maximo) {
  if (texto.length <= maximo) return texto;
  const trozo = texto.slice(0, maximo - 1);
  const espacio = trozo.lastIndexOf(' ');
  const corte = espacio > maximo * 0.6 ? trozo.slice(0, espacio) : trozo;
  // Un corte puede caer en mitad de un emoji y dejar medio carácter suelto.
  return `${corte.replace(/[\ud800-\udbff]$/, '').replace(/[\s,;:.(–—-]+$/, '')}…`;
}

export function enMayusculaInicial(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

const RASTREO = /^(utm_\w+|xtor|fbclid|gclid|mc_cid|mc_eid|at_medium|at_campaign|maca|ref_src|cmpid|src)$/i;

/**
 * Devuelve el enlace en https y sin parámetros de seguimiento, o null si no sirve.
 * Un enlace http solo se convierte si es de la propia web del medio, que ya sabemos
 * que funciona con https.
 */
export function enlaceHttps(enlace, web) {
  let url;
  try {
    url = new URL(String(enlace ?? '').trim(), web);
  } catch {
    return null;
  }
  if (url.protocol === 'http:' && web && mismoSitio(url.hostname, new URL(web).hostname)) url.protocol = 'https:';
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  for (const nombre of [...url.searchParams.keys()]) {
    if (RASTREO.test(nombre)) url.searchParams.delete(nombre);
  }
  if (/^#(xtor|utm_|ref=|rss)/i.test(url.hash)) url.hash = '';
  return url.href;
}

function mismoSitio(uno, otro) {
  const dominio = (nombre) => nombre.split('.').slice(-2).join('.');
  return dominio(uno) === dominio(otro);
}
