// Reglas que tiene que cumplir cada archivo de datos/. Cada función devuelve la lista de problemas.
import { FIABILIDADES, IMPORTANCIAS, PUEDES_YA, TEMAS, TIPOS_DE_FUENTE } from '../../www/js/temas.js';

const ORDEN = TEMAS.map(({ id }) => id);
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const MOMENTO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/;

// Cada regla devuelve null si el valor vale, o qué le pasa.
const texto = (maximo) => (valor) => {
  if (typeof valor !== 'string' || valor.trim() === '') return 'tiene que ser un texto y no puede estar vacío';
  if (valor.length > maximo) return `tiene ${valor.length} caracteres y el máximo es ${maximo}: acórtalo`;
  if (/<\/?[a-z][^>]*>/i.test(valor)) return 'lleva etiquetas HTML: déjalo en texto normal';
  if (/&(?:[a-z]+|#\d+);/i.test(valor)) return 'lleva códigos como &amp;: escribe el carácter de verdad';
  if (/\b(undefined|NaN|null)\b|\[object/.test(valor)) return 'lleva restos de programación';
  return null;
};
const uno = (valores) => (valor) => (valores.includes(valor) ? null : `tiene que ser uno de estos: ${valores.join(', ')}`);
const enlace = (valor) => {
  try {
    if (new URL(valor).protocol === 'https:') return null;
  } catch { /* Se explica abajo. */ }
  return 'tiene que ser una dirección completa que empiece por https://';
};
const dia = (valor) => (DIA.test(valor) && existeElDia(valor) ? null : 'tiene que ser una fecha como 2026-12-22');
const momento = (valor) => (
  MOMENTO.test(valor) && existeElDia(valor.slice(0, 10)) && !Number.isNaN(Date.parse(valor))
    ? null
    : 'tiene que ser fecha y hora con zona, como 2026-12-22T13:45:00+01:00'
);
const plazo = (valor) => (dia(valor) && momento(valor) ? 'tiene que ser una fecha (2026-12-25) o fecha y hora con zona (2026-12-25T08:59:00+01:00)' : null);
const siNo = (valor) => (typeof valor === 'boolean' ? null : 'tiene que ser true o false');
const lista = (valor) => (Array.isArray(valor) ? null : 'tiene que ser una lista');
const identificador = (valor) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(valor) ? null : 'solo puede llevar minúsculas sin tildes, números y guiones');
const oNada = (regla) => (valor) => (valor === null ? null : regla(valor));
const decimales = (valor) => (Number.isInteger(valor) && valor >= 0 && valor <= 6 ? null : 'tiene que ser un número entero de 0 a 6');

function existeElDia(valor) {
  const fecha = new Date(`${valor}T12:00:00Z`);
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().startsWith(valor);
}

const NOTICIA = {
  id: identificador,
  tema: uno(ORDEN),
  titulo: texto(95),
  enlace,
  resumen: texto(700),
  importancia: uno(Object.keys(IMPORTANCIAS)),
  para_ti: texto(520),
  ya: oNada(uno(Object.keys(PUEDES_YA))),
  fiabilidad: uno(Object.keys(FIABILIDADES)),
  tipo_fuente: uno(Object.keys(TIPOS_DE_FUENTE)),
  fuente: texto(120),
  caduca: oNada(plazo),
};
const INFORME = { fecha: dia, generado: momento, completo: siNo, resumen: texto(320), noticias: lista };
const AVISO = {
  id: identificador, fecha: momento, hasta: momento, titulo: texto(95), texto: texto(400), que_hacer: texto(300),
  fiabilidad: uno(Object.keys(FIABILIDADES)), fuente: texto(80), enlace,
};
const SERIE = {
  id: (valor) => (/^[a-z0-9_]+$/.test(valor) ? null : 'solo puede llevar minúsculas, números y guiones bajos'),
  nombre: texto(60), unidad: texto(12), decimales, fuente: texto(80), enlace, nota: oNada(texto(200)), puntos: lista,
};

function revisarCampos(objeto, reglas, donde) {
  if (objeto === null || typeof objeto !== 'object' || Array.isArray(objeto)) return [`${donde}no tiene la forma esperada`];
  const problemas = [];
  for (const [campo, regla] of Object.entries(reglas)) {
    if (!(campo in objeto)) problemas.push(`${donde}falta "${campo}" (si no hay valor, pon null)`);
    else if (regla(objeto[campo])) problemas.push(`${donde}"${campo}" ${regla(objeto[campo])}`);
  }
  for (const campo of Object.keys(objeto)) {
    if (!(campo in reglas)) problemas.push(`${donde}sobra "${campo}": no es un campo conocido`);
  }
  return problemas;
}

function repetidos(elementos, donde) {
  const vistos = new Set();
  return elementos.flatMap(({ id }) => {
    if (!vistos.has(id)) {
      vistos.add(id);
      return [];
    }
    return [`${donde} "${id}" está repetido: cambia el id de uno de los dos`];
  });
}

export function revisarInforme(informe, archivo) {
  const problemas = revisarCampos(informe, INFORME, '');
  if (!Array.isArray(informe?.noticias)) return problemas;
  if (archivo !== `${informe.fecha}.json`) problemas.push(`el archivo se llama ${archivo}, pero dentro pone "fecha": "${informe.fecha}"`);
  if (informe.noticias.length === 0) problemas.push('no tiene ninguna noticia');

  let ultimo = 0;
  informe.noticias.forEach((noticia, indice) => {
    const donde = `noticia ${indice + 1} (${noticia?.titulo ?? 'sin título'}): `;
    problemas.push(...revisarCampos(noticia, NOTICIA, donde));
    const puesto = ORDEN.indexOf(noticia?.tema);
    if (puesto !== -1 && puesto < ultimo) problemas.push(`${donde}está fuera de sitio. El orden de los temas es: ${ORDEN.join(', ')}`);
    ultimo = Math.max(ultimo, puesto);
  });
  return [...problemas, ...repetidos(informe.noticias.filter(Boolean), 'el id de noticia')];
}

export function revisarAvisos(datos) {
  if (!Array.isArray(datos?.avisos)) return ['falta la lista "avisos"'];
  const problemas = [];
  datos.avisos.forEach((aviso, indice) => {
    const donde = `aviso ${indice + 1} (${aviso?.titulo ?? 'sin título'}): `;
    problemas.push(...revisarCampos(aviso, AVISO, donde));
    if (Date.parse(aviso?.hasta) <= Date.parse(aviso?.fecha)) problemas.push(`${donde}"hasta" tiene que ser posterior a "fecha"`);
    const anterior = datos.avisos[indice - 1];
    if (anterior && Date.parse(anterior.fecha) < Date.parse(aviso?.fecha)) problemas.push(`${donde}va antes: los avisos se ordenan del más nuevo al más antiguo`);
  });
  return [...problemas, ...repetidos(datos.avisos.filter(Boolean), 'el id de aviso')];
}

export function revisarPrecios(datos) {
  if (!Array.isArray(datos?.series)) return ['falta la lista "series"'];
  const problemas = [];
  for (const serie of datos.series) {
    const donde = `serie ${serie?.id ?? 'sin id'}: `;
    problemas.push(...revisarCampos(serie, SERIE, donde));
    let anterior = '';
    for (const punto of Array.isArray(serie?.puntos) ? serie.puntos : []) {
      const [cuando, valor] = Array.isArray(punto) ? punto : [];
      if (dia(cuando) || !Number.isFinite(valor) || valor < 0 || punto.length !== 2) {
        problemas.push(`${donde}el punto ${JSON.stringify(punto)} tiene que ser como ["2026-12-22", 1.433]`);
      } else if (cuando <= anterior) {
        problemas.push(`${donde}el punto del ${cuando} está repetido o desordenado: van del más antiguo al más nuevo`);
      }
      anterior = cuando ?? anterior;
    }
  }
  return [...problemas, ...repetidos(datos.series.filter(Boolean), 'el id de serie')];
}
