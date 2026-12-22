// Lector de canales RSS 2.0, RSS 1.0 (RDF) y Atom.
// Muchos canales traen XML con errores, así que en vez de exigir que sea perfecto
// se recorre una sola vez, de principio a fin, y se coge lo que hace falta. Va con
// indexOf y no con expresiones regulares para que nunca se quede colgado.
import { limpiarTexto } from './texto.mjs';
import { iso, leerFecha } from './horas.mjs';

const ELEMENTOS = new Set(['item', 'entry']);
const CAMPOS = new Set([
  'title', 'link', 'guid', 'id', 'category', 'subject',
  'pubdate', 'date', 'published', 'issued', 'created', 'updated', 'modified',
]);
// Otras etiquetas que van al lado de las anteriores. Si se abre una y la anterior no se ha
// cerrado, es que le falta el cierre.
const HERMANAS = new Set(['description', 'summary', 'content', 'content:encoded', 'author', 'creator', 'comments', 'enclosure']);
// De la mejor a la peor: la de publicación dice más que la del último cambio.
const FECHAS = ['pubdate', 'published', 'date', 'issued', 'created', 'updated', 'modified'];
// 'media:title' o 'itunes:title' no son el titular; 'dc:date' sí es la fecha.
const PREFIJOS_VALIDOS = new Set(['', 'dc', 'dcterms', 'atom', 'a10', 'rss']);
const LARGO_MAXIMO_ETIQUETA = 2000;
const PROFUNDIDAD_MAXIMA = 100;

/** El XML no es un canal de noticias: suele ser una página de error en HTML. */
export class NoEsUnCanal extends Error {}

/**
 * → [{ titulo, enlace, fecha, categorias }]. `fecha` en ISO o null si no viene o está mal.
 * En `extras` se piden otras etiquetas por su nombre: { extras: ['description'] } añade
 * a cada elemento extras.description = { texto, atributos }.
 */
export function leerFeed(xml, { extras = [] } = {}) {
  const pedidas = new Set(extras);
  const elementos = [];
  let raizReconocida = false;
  let actual = null;
  let abiertas = [];

  const cerrarElemento = () => {
    if (actual) elementos.push(actual);
    actual = null;
    abiertas = [];
  };

  for (const trozo of trocear(xml)) {
    if (trozo.tipo === 'texto') {
      abiertas[0]?.textos?.push(trozo.texto);
      continue;
    }

    const { nombre, cierra, vacia, atributos } = trozo;
    if (nombre === 'rss' || nombre === 'feed' || nombre === 'rdf' || nombre === 'channel') raizReconocida = true;

    if (ELEMENTOS.has(nombre)) {
      // Si empieza otro sin haber cerrado el anterior, el anterior se da por terminado.
      cerrarElemento();
      if (!cierra && !vacia) actual = { campos: new Map(), enlaces: [], categorias: [], extras: {} };
      continue;
    }
    if (!actual) continue;

    if (cierra) {
      const posicion = abiertas.findLastIndex((abierta) => abierta.nombre === nombre);
      if (posicion === -1) continue;
      if (posicion === 0) guardarCampo(actual, abiertas[0]);
      abiertas.length = posicion;
      continue;
    }

    const esCampo = CAMPOS.has(nombre);
    if ((esCampo || HERMANAS.has(nombre)) && CAMPOS.has(abiertas[0]?.nombre)) {
      guardarCampo(actual, abiertas[0]);
      abiertas = [];
    }
    const deLaNoticia = abiertas.length === 0;
    const extra = deLaNoticia && pedidas.has(nombre);
    if (deLaNoticia && esCampo) guardarAtributos(actual, nombre, atributos);
    if (extra) actual.extras[nombre] ??= { texto: '', atributos: leerAtributos(atributos) };
    if (!vacia && abiertas.length < PROFUNDIDAD_MAXIMA) {
      abiertas.push({ nombre, atributos, textos: (deLaNoticia && esCampo) || extra ? [] : null });
    }
  }
  cerrarElemento();

  if (!raizReconocida) throw new NoEsUnCanal('Formato inesperado');
  return elementos
    .map((elemento) => ({ ...terminar(elemento), ...(pedidas.size > 0 && { extras: elemento.extras }) }))
    .filter((elemento) => elemento.titulo && elemento.enlace);
}

function guardarAtributos(elemento, nombre, texto) {
  if (nombre === 'link') {
    const { href, rel = 'alternate', type = '' } = leerAtributos(texto);
    if (href) elemento.enlaces.push({ href, rel, html: type === '' || type.includes('html') });
  } else if (nombre === 'category') {
    const { term, label } = leerAtributos(texto);
    if (label ?? term) elemento.categorias.push(label ?? term);
  }
}

function guardarCampo(elemento, { nombre, atributos, textos }) {
  const texto = textos?.join('').trim();
  if (!texto) return;
  if (elemento.extras[nombre]) elemento.extras[nombre].texto ||= limpiarTexto(texto);
  if (!CAMPOS.has(nombre)) return;
  if (nombre === 'category' || nombre === 'subject') {
    elemento.categorias.push(texto);
  } else if (nombre === 'guid') {
    // El guid vale como enlace, salvo que el canal diga que no lo es.
    if (leerAtributos(atributos).ispermalink !== 'false') elemento.campos.set('guid', texto);
  } else if (!elemento.campos.has(nombre)) {
    elemento.campos.set(nombre, texto);
  }
}

function terminar({ campos, enlaces, categorias }) {
  const alternativo = enlaces.filter((enlace) => enlace.rel === 'alternate');
  const candidatos = [
    campos.get('link'),
    alternativo.find((enlace) => enlace.html)?.href ?? alternativo[0]?.href,
    campos.get('guid'),
    campos.get('id'),
  ];
  const enlace = candidatos.map((candidato) => limpiarTexto(candidato)).find(pareceEnlace) ?? null;
  const fechas = FECHAS.map((nombre) => leerFecha(campos.get(nombre))).filter(Boolean);
  return {
    titulo: limpiarTexto(campos.get('title')),
    enlace,
    fecha: fechas.length > 0 ? iso(fechas[0]) : null,
    categorias: [...new Set(categorias.map((categoria) => limpiarTexto(categoria)).filter(Boolean))],
  };
}

function pareceEnlace(texto) {
  return /^(https?:)?\/\/\S+$/i.test(texto) || /^\/[^\s/]\S*$/.test(texto);
}

export function leerAtributos(texto) {
  const atributos = {};
  for (const [, nombre, , dobles, simples] of texto.matchAll(/([a-z][\w:.-]{0,40})\s{0,5}=\s{0,5}("([^"]*)"|'([^']*)')/gi)) {
    atributos[nombre.toLowerCase()] = dobles ?? simples;
  }
  return atributos;
}

/** Parte el XML (o el HTML) en etiquetas y textos. Los comentarios y las instrucciones se saltan. */
export function* trocear(xml) {
  let posicion = 0;
  while (posicion < xml.length) {
    const menor = xml.indexOf('<', posicion);
    if (menor === -1) {
      yield { tipo: 'texto', texto: xml.slice(posicion) };
      return;
    }
    if (menor > posicion) yield { tipo: 'texto', texto: xml.slice(posicion, menor) };

    if (xml.startsWith('<![CDATA[', menor)) {
      const fin = xml.indexOf(']]>', menor);
      yield { tipo: 'texto', texto: xml.slice(menor + 9, fin === -1 ? undefined : fin) };
      if (fin === -1) return;
      posicion = fin + 3;
    } else if (xml.startsWith('<!--', menor)) {
      posicion = despuesDe(xml, '-->', menor);
    } else if (xml.startsWith('<?', menor)) {
      posicion = despuesDe(xml, '?>', menor);
    } else if (/[a-z/!]/i.test(xml[menor + 1] ?? '')) {
      const fin = finDeEtiqueta(xml, menor + 1);
      const etiqueta = leerEtiqueta(xml.slice(menor + 1, fin));
      if (etiqueta) yield etiqueta;
      posicion = fin + 1;
    } else {
      yield { tipo: 'texto', texto: '<' };
      posicion = menor + 1;
    }
  }
}

function despuesDe(xml, marca, desde) {
  const fin = xml.indexOf(marca, desde);
  return fin === -1 ? xml.length : fin + marca.length;
}

/** Busca el > que cierra la etiqueta, sin contar los que van entre comillas. */
function finDeEtiqueta(xml, desde) {
  let comilla = null;
  const tope = Math.min(xml.length, desde + LARGO_MAXIMO_ETIQUETA);
  for (let i = desde; i < tope; i += 1) {
    const letra = xml[i];
    if (comilla) {
      if (letra === comilla) comilla = null;
    } else if (letra === '"' || letra === "'") {
      comilla = letra;
    } else if (letra === '>') {
      return i;
    }
  }
  // Comillas sin cerrar: se toma el primer > que haya.
  const primero = xml.indexOf('>', desde);
  return primero === -1 ? xml.length : primero;
}

function leerEtiqueta(contenido) {
  const cierra = contenido.startsWith('/');
  const [, prefijo = '', nombre] = /^\/?\s*(?:([\w.-]{1,40}):)?([\w.-]{1,60})/.exec(contenido) ?? [];
  if (!nombre) return null;
  const corto = nombre.toLowerCase();
  const conocido = PREFIJOS_VALIDOS.has(prefijo.toLowerCase()) || corto === 'rdf';
  return {
    tipo: 'etiqueta',
    nombre: conocido ? corto : `${prefijo.toLowerCase()}:${corto}`,
    cierra,
    vacia: !cierra && contenido.endsWith('/'),
    atributos: contenido.slice(0, LARGO_MAXIMO_ETIQUETA),
  };
}
