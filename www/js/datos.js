// Descarga de los datos. Cada archivo se pide una vez y se guarda en memoria;
// `olvidar()` obliga a pedirlos otra vez cuando la app revisa si hay novedades.
import { BASE_DATOS } from './config.js';

/** No se ha podido leer un archivo: sin conexión, no existe o viene roto. */
export class SinSenal extends Error {
  constructor(archivo, causa) {
    super(`No se ha podido leer ${archivo}`, { cause: causa });
    this.name = 'SinSenal';
  }
}

const pedidos = new Map();

function leer(archivo) {
  if (!pedidos.has(archivo)) {
    const pedido = descargar(archivo);
    pedidos.set(archivo, pedido);
    // Un fallo no se guarda: así "Reintentar" vuelve a pedirlo.
    pedido.catch(() => pedidos.delete(archivo));
  }
  return pedidos.get(archivo);
}

async function descargar(archivo) {
  try {
    const respuesta = await fetch(new URL(archivo, BASE_DATOS), { cache: 'no-cache' });
    if (!respuesta.ok) throw new Error(`Respuesta ${respuesta.status}`);
    return await respuesta.json();
  } catch (error) {
    throw new SinSenal(archivo, error);
  }
}

export function olvidar() {
  pedidos.clear();
}

export const leerIndice = () => leer('indice.json');
export const leerInforme = (dia) => leer(`informes/${dia}.json`);
export const leerAvisos = () => leer('avisos.json');
export const leerDirecto = () => leer('directo.json');
export const leerPrecios = () => leer('precios.json');
export const leerLuz = () => leer('luz.json');
export const leerFuentes = () => leer('fuentes.json');
export const leerBusqueda = () => leer('busqueda.json');
