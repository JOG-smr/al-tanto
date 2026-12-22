// Filtrar, agrupar y contar noticias. No toca la página, así que se puede probar con node.
import { TEMAS, buscarTema } from './temas.js';

const TODO = { id: 'todo', nombre: 'Todo', pasa: () => true };

export const FILTROS_DEL_INFORME = [
  TODO,
  { id: 'importante', nombre: 'Lo importante', pasa: ({ importancia }) => ['critica', 'alta'].includes(importancia) },
  { id: 'ya', nombre: 'Lo que puedes hacer ya', pasa: ({ ya }) => ['si', 'condiciones'].includes(ya) },
  { id: 'plazo', nombre: 'Con plazo', pasa: ({ caduca }) => Boolean(caduca) },
];

export const FILTROS_DEL_DIRECTO = [
  TODO,
  { id: 'oficial', nombre: 'Oficial', pasa: ({ tipo }) => tipo === 'oficial' },
  { id: 'periodico', nombre: 'Periódicos', pasa: ({ tipo }) => tipo === 'periodico' },
  { id: 'redes', nombre: 'Redes', pasa: ({ tipo }) => tipo === 'redes' },
];

/** Una noticia se ve si cumple a la vez el tema elegido (null: cualquiera) y el filtro. */
export function cumple(noticia, { tema, filtro }, filtros) {
  const delTema = tema === null || buscarTema(noticia.tema).id === tema;
  return delTema && filtros.find(({ id }) => id === filtro).pasa(noticia);
}

/** Agrupa en el orden fijo de los temas. Los temas sin noticias no salen. */
export function agruparPorTema(noticias) {
  return TEMAS
    .map((tema) => ({ tema, noticias: noticias.filter((noticia) => buscarTema(noticia.tema).id === tema.id) }))
    .filter((grupo) => grupo.noticias.length > 0);
}

/** Junta los días de cada mes: [{ mes: 'Diciembre de 2026', dias: [...] }] */
export function agruparPorMes(dias) {
  const meses = new Map();
  for (const dia of dias) {
    const mes = dia.fecha.slice(0, 7);
    if (!meses.has(mes)) meses.set(mes, []);
    meses.get(mes).push(dia);
  }
  return [...meses].map(([mes, delMes]) => ({ mes: nombreDelMes(mes), dias: delMes }));
}

const formatoMes = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', month: 'long', year: 'numeric' });

function nombreDelMes(mes) {
  const nombre = formatoMes.format(new Date(`${mes}-15T12:00:00Z`));
  return nombre[0].toUpperCase() + nombre.slice(1);
}

/** Los días que salen en las pestañas: los últimos y, si es más antiguo, el que se está viendo. */
export function diasDeLasPestanas(dias, diaActual, cuantos = 7) {
  const ultimos = dias.slice(0, cuantos).map(({ fecha }) => fecha);
  const falta = diaActual && !ultimos.includes(diaActual);
  return falta ? [...ultimos, diaActual] : ultimos;
}

export function contar(cantidad, singular, plural) {
  return `${cantidad.toLocaleString('es-ES')} ${cantidad === 1 ? singular : plural}`;
}

/** '52 noticias' o, con algo filtrado, '16 de 52 noticias'. */
export function recuento(visibles, total, [una, varias] = ['noticia', 'noticias']) {
  const todas = contar(total, una, varias);
  return visibles === total ? todas : `${visibles.toLocaleString('es-ES')} de ${todas}`;
}

export function mensajeSinResultados({ tema, filtro }, filtros, varias = 'noticias') {
  const { nombre } = filtros.find(({ id }) => id === filtro);
  if (tema === null) return `No hay ${varias} en «${nombre}».`;
  const delTema = `No hay ${varias} de ${buscarTema(tema).nombre}`;
  return filtro === 'todo' ? `${delTema}.` : `${delTema} en «${nombre}».`;
}

/** Hay algún suceso sobre suicidio: entonces se enseña el teléfono de ayuda. */
export function hablaDeSuicidio(noticias) {
  return noticias.some(({ tema, titulo }) => buscarTema(tema).id === 'sucesos' && /suicid/i.test(titulo));
}
