// Junta los titulares que cuentan lo mismo en medios distintos, los ordena y los limita.
import { createHash } from 'node:crypto';
import { TEMAS } from '../../www/js/temas.js';
import { sinTildes } from './texto.mjs';
import { HORA } from './horas.mjs';

const MAXIMO_POR_TEMA = 16;
const MAXIMO_POR_MEDIO = 5;
const HORAS_ENTRE_UNO_Y_OTRO = 36;
const FIABILIDAD = { oficial: 3, periodico: 2, redes: 1 };

// Palabras que salen en cualquier titular y no dicen de qué va.
const VACIAS = new Set(`a al algo ante antes asi aun aunque bajo cada casi como con contra cual cuando cuanto de del desde
  donde durante e el ella ellas ellos en entre era eran es esa esas ese eso esos esta estas este esto estos estan fue
  fueron ha han hasta hay he la las le les lo los mas me mi mientras muy ni no nos o os otra otras otro otros para pero
  poco por porque pues que quien quienes se sea segun ser sera si sido sin sobre solo son su sus tan tambien te tiene
  tienen toda todas todo todos tras tu tus un una unas uno unos va van y ya yo
  hoy ayer manana ano anos dia dias mes meses semana hora horas ahora vez dos tres nuevo nueva nuevos nuevas gran
  dice dicen asegura afirma anuncia explica claves directo ultima ultimo video fotos millones miles mil euros por ciento
  els les amb per una dels que del als i no ha mes com
  the an and are as at be by for from has have how in is it its of on or that this to was what when which who why will
  with you your after about over into new says his her their our not can could more than`.split(/\s+/));

/**
 * Recibe titulares sueltos y devuelve las noticias ya listas para directo.json.
 * Cada titular: { titulo, enlace, medio, tipo, tema, fecha, idioma, detalle, caduca } y, si acaso,
 * `temaFijo` (viene de una sección), `relevancia` (para ordenar lo que no va por fecha) y `clave`.
 */
export function agrupar(titulares) {
  const analizados = analizar(quitarRepetidos(titulares));
  const grupos = [];
  for (const titular of analizados.sort(porFiabilidad)) {
    const grupo = grupos.find((candidato) => encaja(titular, candidato));
    if (grupo) grupo.push(titular);
    else grupos.push([titular]);
  }
  return limitar(grupos.map(montarNoticia).sort(porInteres));
}

/** El mismo enlace en la portada y en una sección es una sola noticia; manda la sección. */
function quitarRepetidos(titulares) {
  const unicos = new Map();
  for (const titular of titulares) {
    const clave = titular.clave ?? titular.enlace.replace(/\/$/, '');
    const anterior = unicos.get(clave);
    if (!anterior || (titular.temaFijo && !anterior.temaFijo)) unicos.set(clave, titular);
  }
  return [...unicos.values()];
}

// ---------------------------------------------------------------------------
// Comparar titulares
// ---------------------------------------------------------------------------

/** Añade a cada titular sus palabras con peso y cuáles son nombres o cifras. */
function analizar(titulares) {
  const troceados = titulares.map(({ titulo }) => trocear(titulo));
  const nombres = nombresConocidos(troceados);

  const veces = new Map();
  for (const palabras of troceados) {
    for (const raiz of new Set(palabras.map((palabra) => palabra.raiz))) veces.set(raiz, (veces.get(raiz) ?? 0) + 1);
  }
  // Una palabra que sale en medio periódico ("Gobierno") pesa menos que una rara ("Bolbaite").
  const peso = (raiz) => Math.log(1 + titulares.length / veces.get(raiz));

  return titulares.map((titular, indice) => {
    const raices = new Map();
    const claves = new Set();
    for (const { raiz, tipo } of troceados[indice]) {
      raices.set(raiz, peso(raiz));
      if (tipo === 'cifra' || tipo === 'nombre' || (tipo === 'mayuscula' && nombres.has(raiz))) claves.add(raiz);
    }
    const total = [...raices.values()].reduce((suma, valor) => suma + valor, 0);
    return { ...titular, raices, claves, total, momento: new Date(titular.fecha).getTime() };
  });
}

function trocear(titulo) {
  // "EE. UU.", "EEUU" y "Estados Unidos" son la misma palabra.
  const texto = titulo.normalize('NFC')
    .replace(/\bEE\.?\s?UU\b\.?|\bEstados Unidos\b|\bEstats Units\b|\bUnited States\b|\bU\.S\.(?=\s|$)/g, 'EEUU');
  const palabras = [];
  let trasSigno = true;
  for (const [trozo] of texto.matchAll(/\p{L}[\p{L}\p{N}]*|\p{N}+(?:[.,]\p{N}+)*|[:.?!¿¡«“"‘']/gu)) {
    if (/^[^\p{L}\p{N}]/u.test(trozo)) {
      trasSigno = true;
      continue;
    }
    const tipo = tipoDePalabra(trozo, trasSigno);
    trasSigno = false;
    const simple = tipo === 'cifra' || tipo === 'numero' ? trozo.replace(/[.,]/g, '') : sinTildes(trozo);
    if (VACIAS.has(simple) || (simple.length < 3 && tipo !== 'cifra' && tipo !== 'nombre')) continue;
    // Seis letras bastan para que "ciberataque" y "ciberataques" cuenten como la misma.
    palabras.push({ raiz: simple.slice(0, tipo === 'cifra' ? 12 : 6), tipo });
  }
  return palabras;
}

function tipoDePalabra(trozo, trasSigno) {
  if (/^\p{N}/u.test(trozo)) {
    const esAno = /^20[23]\d$/.test(trozo);
    return trozo.length >= 2 && !esAno ? 'cifra' : 'numero';
  }
  if (/^.+\p{Lu}/u.test(trozo)) return 'nombre'; // BCE, OpenAI, miDGT
  if (/^\p{Lu}/u.test(trozo)) return trasSigno ? 'mayuscula' : 'nombre';
  return 'comun';
}

/**
 * La primera palabra siempre va en mayúscula, sea un nombre o no. Se toma por nombre
 * si en otro titular aparece en mayúscula en mitad de la frase.
 */
function nombresConocidos(troceados) {
  const nombres = new Set();
  for (const palabras of troceados) {
    const conMayuscula = palabras.filter(({ tipo }) => tipo === 'nombre' || tipo === 'mayuscula').length;
    // Los titulares en inglés Van Así Y No Sirven De Pista.
    if (palabras.length > 3 && conMayuscula / palabras.length > 0.7) continue;
    for (const { raiz, tipo } of palabras) if (tipo === 'nombre') nombres.add(raiz);
  }
  return nombres;
}

/** ¿Cuentan lo mismo? Hace falta bastante parecido y compartir algún nombre o cifra. */
function seParecen(uno, otro) {
  if (Math.abs(uno.momento - otro.momento) > HORAS_ENTRE_UNO_Y_OTRO * HORA) return false;
  let comunes = 0;
  let pesoComun = 0;
  for (const [raiz, peso] of uno.raices) {
    if (!otro.raices.has(raiz)) continue;
    comunes += 1;
    pesoComun += peso;
  }
  if (comunes < 3) return false;
  const clavesComunes = [...uno.claves].filter((clave) => otro.claves.has(clave)).length;
  if (clavesComunes === 0) return false;

  const delMasCorto = pesoComun / Math.min(uno.total, otro.total);
  const deLosDos = pesoComun / (uno.total + otro.total - pesoComun);
  // Si cada uno nombra algo que el otro no (Valencia y Alicante, 12 y 40), se exige más.
  const nombranCosasDistintas = clavesComunes < uno.claves.size && clavesComunes < otro.claves.size;
  return nombranCosasDistintas
    ? delMasCorto >= 0.68 && deLosDos >= 0.45
    : delMasCorto >= 0.5 && deLosDos >= 0.27;
}

/** Encaja si se parece al principal o a la mitad del grupo: así no se encadenan noticias distintas. */
function encaja(titular, grupo) {
  if (seParecen(titular, grupo[0])) return true;
  if (grupo.length < 3) return false;
  return grupo.filter((otro) => seParecen(titular, otro)).length >= grupo.length / 2;
}

// ---------------------------------------------------------------------------
// Montar, ordenar y limitar
// ---------------------------------------------------------------------------

function porFiabilidad(a, b) {
  return FIABILIDAD[b.tipo] - FIABILIDAD[a.tipo] || b.momento - a.momento;
}

function montarNoticia(grupo) {
  const [principal] = grupo;
  const tambien = new Map();
  for (const { medio, enlace } of grupo) {
    if (medio !== principal.medio && !tambien.has(medio)) tambien.set(medio, { medio, enlace });
  }
  return {
    id: identificador(principal.clave ?? principal.enlace),
    titulo: principal.titulo,
    enlace: principal.enlace,
    medio: principal.medio,
    tipo: principal.tipo,
    tema: temaDelGrupo(grupo),
    fecha: principal.fecha,
    idioma: principal.idioma ?? 'es',
    detalle: principal.detalle ?? null,
    caduca: principal.caduca ?? null,
    tambien: [...tambien.values()],
    relevancia: principal.relevancia ?? 0,
  };
}

/** El tema que más se repite en el grupo; si empatan, el del titular principal. */
function temaDelGrupo(grupo) {
  const votos = new Map();
  for (const { tema } of grupo) votos.set(tema, (votos.get(tema) ?? 0) + 1);
  const maximo = Math.max(...votos.values());
  return votos.get(grupo[0].tema) === maximo ? grupo[0].tema : [...votos].find(([, total]) => total === maximo)[0];
}

export function identificador(texto) {
  return createHash('sha256').update(texto).digest('hex').slice(0, 10);
}

const ORDEN_DE_TEMAS = new Map(TEMAS.map(({ id }, indice) => [id, indice]));

function porInteres(a, b) {
  return ORDEN_DE_TEMAS.get(a.tema) - ORDEN_DE_TEMAS.get(b.tema)
    || b.tambien.length - a.tambien.length
    || b.relevancia - a.relevancia
    || new Date(b.fecha) - new Date(a.fecha);
}

function limitar(noticias) {
  const porTema = new Map();
  const porMedio = new Map();
  const elegidas = [];
  for (const { relevancia, ...noticia } of noticias) {
    const enTema = porTema.get(noticia.tema) ?? 0;
    const claveMedio = `${noticia.tema}|${noticia.medio}`;
    const delMedio = porMedio.get(claveMedio) ?? 0;
    if (enTema >= MAXIMO_POR_TEMA || delMedio >= MAXIMO_POR_MEDIO) continue;
    porTema.set(noticia.tema, enTema + 1);
    porMedio.set(claveMedio, delMedio + 1);
    elegidas.push(noticia);
  }
  return elegidas;
}
