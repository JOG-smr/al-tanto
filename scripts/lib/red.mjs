// Descargas con tiempo máximo, tamaño máximo y un reintento.

export const MB = 1024 * 1024;
const ESPERA_MAXIMA = 12_000;
const PAUSA_ANTES_DE_REINTENTAR = 1500;

// El programa se presenta con su nombre y sin datos de nadie.
const CABECERAS = {
  'User-Agent': 'AlTanto/1.0',
  Accept: 'application/rss+xml, application/atom+xml, application/xml;q=0.9, application/json;q=0.9, */*;q=0.5',
  'Accept-Language': 'es-ES,es;q=0.9,en;q=0.5',
};

/** Fallo de una fuente, con un mensaje corto que se enseña a la gente. */
export class ErrorDeFuente extends Error {
  constructor(mensaje, { pasajero = false, causa } = {}) {
    super(mensaje, { cause: causa });
    this.name = 'ErrorDeFuente';
    this.pasajero = pasajero;
  }
}

/**
 * Descarga una dirección y devuelve su texto bien descodificado.
 * Con `siNoExiste`, un 404 no es un fallo y devuelve ese valor.
 */
export async function descargar(url, opciones = {}) {
  const { reintentos = 1, siNoExiste } = opciones;
  for (let intento = 0; ; intento += 1) {
    try {
      return await pedir(url, opciones);
    } catch (error) {
      const fallo = explicar(error);
      if (fallo.estado === 404 && siNoExiste !== undefined) return siNoExiste;
      if (!fallo.pasajero || intento >= reintentos) throw fallo;
      await new Promise((seguir) => setTimeout(seguir, opciones.pausa ?? PAUSA_ANTES_DE_REINTENTAR));
    }
  }
}

export async function descargarJson(url, opciones = {}) {
  const cabeceras = { Accept: 'application/json', ...opciones.cabeceras };
  const texto = await descargar(url, { ...opciones, cabeceras });
  if (texto === opciones.siNoExiste) return texto;
  try {
    return JSON.parse(texto);
  } catch (error) {
    throw new ErrorDeFuente('Formato inesperado', { causa: error });
  }
}

async function pedir(url, { espera = ESPERA_MAXIMA, maximo = 6 * MB, cabeceras = {} }) {
  const respuesta = await fetch(url, {
    headers: { ...CABECERAS, ...cabeceras },
    signal: AbortSignal.timeout(espera),
  });
  if (!respuesta.ok) {
    await respuesta.body?.cancel();
    throw errorDeEstado(respuesta.status);
  }
  const bytes = await leerCuerpo(respuesta, maximo);
  return decodificar(bytes, respuesta.headers.get('content-type') ?? '');
}

async function leerCuerpo(respuesta, maximo) {
  const trozos = [];
  let total = 0;
  for await (const trozo of respuesta.body ?? []) {
    total += trozo.length;
    if (total > maximo) throw new ErrorDeFuente(`Ocupa más de ${Math.round(maximo / MB)} MB`);
    trozos.push(trozo);
  }
  return Buffer.concat(trozos);
}

function errorDeEstado(estado) {
  let mensaje = `Respuesta inesperada (${estado})`;
  if ([401, 403, 406, 451].includes(estado)) mensaje = `Rechaza la conexión (${estado})`;
  if ([404, 410].includes(estado)) mensaje = `Esa dirección ya no existe (${estado})`;
  if (estado === 429) mensaje = 'Pide que esperemos (429)';
  if (estado >= 500) mensaje = `Fallo de su servidor (${estado})`;
  const error = new ErrorDeFuente(mensaje, { pasajero: estado === 429 || estado >= 500 });
  error.estado = estado;
  return error;
}

function explicar(error) {
  if (error instanceof ErrorDeFuente) return error;
  const codigo = String(error.cause?.code ?? error.code ?? '');
  if (error.name === 'TimeoutError' || /TIMEOUT|TIMEDOUT/.test(codigo)) {
    return new ErrorDeFuente('No responde (tiempo agotado)', { pasajero: true, causa: error });
  }
  if (/ENOTFOUND|EAI_AGAIN/.test(codigo)) {
    return new ErrorDeFuente('No se encuentra su servidor', { pasajero: true, causa: error });
  }
  if (/CERT|SSL|TLS|SIGNATURE|SELF_SIGNED/.test(codigo)) {
    return new ErrorDeFuente(`Conexión segura no válida (${codigo})`, { causa: error });
  }
  return new ErrorDeFuente('No se puede conectar', { pasajero: true, causa: error });
}

/**
 * Bytes → texto. Si son UTF-8 correcto, es UTF-8 diga lo que diga la cabecera: un
 * texto con tildes en otra codificación casi nunca lo parece. Si no, se hace caso
 * a la cabecera o al prólogo del XML, y en último caso, a la de Windows.
 */
export function decodificar(bytes, tipoDeContenido = '') {
  const declarada = codificacionDeclarada(bytes, tipoDeContenido);
  if (declarada?.startsWith('utf-16')) return new TextDecoder(declarada).decode(bytes);
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    if (declarada && declarada !== 'utf-8') return new TextDecoder(declarada).decode(bytes);
  }
  // Dice ser UTF-8 (o no dice nada) y tiene errores: ¿unos pocos bytes rotos u otra codificación?
  const intento = new TextDecoder('utf-8').decode(bytes);
  const rotos = intento.split('\ufffd').length - 1;
  const buenos = (intento.match(/[^\u0000-\u007f\ufffd]/g) ?? []).length;
  return buenos >= rotos ? intento : new TextDecoder('windows-1252').decode(bytes);
}

function codificacionDeclarada(bytes, tipoDeContenido) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return 'utf-16le';
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return 'utf-16be';
  const cabecera = /charset\s*=\s*["']?([\w-]+)/i.exec(tipoDeContenido)?.[1];
  const principio = Buffer.from(bytes.subarray(0, 300)).toString('latin1');
  const prologo = /<\?xml[^>]*encoding\s*=\s*["']([\w-]+)/i.exec(principio)?.[1];
  // Si no están de acuerdo y uno de los dos no es UTF-8, ese es el que da una pista.
  const nombres = [cabecera, prologo].map(nombreNormal).filter(Boolean);
  return nombres.find((nombre) => nombre !== 'utf-8') ?? nombres[0];
}

function nombreNormal(nombre) {
  try {
    return nombre ? new TextDecoder(nombre).encoding : null;
  } catch {
    return null;
  }
}

/** Ejecuta las tareas a la vez, pero no más de `maximo`. Los resultados salen en el mismo orden. */
export async function porTurnos(tareas, maximo = 8) {
  const resultados = new Array(tareas.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < tareas.length) {
      const turno = siguiente;
      siguiente += 1;
      resultados[turno] = await tareas[turno]();
    }
  };
  await Promise.all(Array.from({ length: Math.min(maximo, tareas.length) }, trabajador));
  return resultados;
}
