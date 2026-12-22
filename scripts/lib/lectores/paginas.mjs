// La Moncloa y AESAN no tienen canal RSS, así que se leen los enlaces de su página de noticias.
// Es más frágil que un canal: si cambian la web, `fuentes.json` dirá "Formato inesperado".
import { diaEnMadrid, leerFecha } from '../horas.mjs';
import { ErrorDeFuente } from '../red.mjs';
import { leerAtributos, trocear } from '../rss.mjs';
import { limpiarTexto } from '../texto.mjs';

/** Las notas de prensa llevan la fecha en su dirección: …/2026/211226-pensiones.aspx */
const NOTA_DE_PRENSA = /\/paginas\/(?:\d{4}\/)?(\d{2})(\d{2})(\d{2})-[^/]+\.aspx$/i;

export async function leerMoncloa(fuente, { descargar }) {
  const notas = enlacesDe(await descargar(fuente.url), NOTA_DE_PRENSA);
  return comprobar(notas.map(({ enlace, texto }) => {
    const [, dia, mes, ano] = NOTA_DE_PRENSA.exec(enlace);
    return { titulo: texto, enlace, fecha: `20${ano}-${mes}-${dia}` };
  }));
}

const ALERTA = /\/alertas\/20\d{2}_\w+$/;
const FECHA_DE_ALERTA = /\b\d{1,2} (?:de )?\p{L}+ (?:de )?20\d{2}\b/u;

export async function leerAesan(fuente, { descargar }) {
  const alertas = enlacesDe(await descargar(fuente.url), ALERTA);
  return comprobar(alertas.flatMap(({ enlace, texto }) => {
    // El enlace envuelve el icono, la fecha, el título y un "Ver más".
    const fecha = FECHA_DE_ALERTA.exec(texto)?.[0];
    const momento = leerFecha(fecha);
    if (!momento) return [];
    const titulo = texto.slice(texto.indexOf(fecha) + fecha.length)
      .replace(/ver más.*$/i, '').replace(/\(ref\..*$/i, '').trim();
    return [{ titulo, enlace, fecha: diaEnMadrid(momento) }];
  }));
}

function comprobar(titulares) {
  const validos = titulares.filter(({ titulo }) => titulo.length > 10);
  if (validos.length === 0) throw new ErrorDeFuente('Formato inesperado');
  return validos;
}

/** Enlaces de una página cuya dirección cumple el patrón, con el texto más largo que lleven. */
export function enlacesDe(html, patron) {
  const encontrados = new Map();
  let abierto = null;
  for (const trozo of trocear(html)) {
    if (trozo.tipo === 'texto') {
      abierto?.textos.push(trozo.texto);
    } else if (trozo.nombre === 'a') {
      if (abierto) guardar(encontrados, abierto);
      const enlace = trozo.cierra ? null : limpiarTexto(leerAtributos(trozo.atributos).href);
      abierto = enlace && patron.test(enlace) ? { enlace, textos: [] } : null;
    }
  }
  if (abierto) guardar(encontrados, abierto);
  return [...encontrados].map(([enlace, texto]) => ({ enlace, texto }));
}

function guardar(encontrados, { enlace, textos }) {
  const texto = limpiarTexto(textos.join(' '));
  if (texto.length > (encontrados.get(enlace)?.length ?? -1)) encontrados.set(enlace, texto);
}
