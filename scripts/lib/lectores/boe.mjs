// BOE: disposiciones generales (sección 1) de hoy y de ayer, con su API de datos abiertos.
import { diaEnMadrid, sumarDias } from '../horas.mjs';
import { enMayusculaInicial, limpiarTexto, recortar } from '../texto.mjs';

const API = 'https://www.boe.es/datosabiertos/api/boe/sumario/';
const LARGO_MAXIMO = 160;
const ESPERA = 25_000; // Algunas veces tarda en contestar.

export async function leerBoe(_fuente, { ahora, descargarJson }) {
  const hoy = diaEnMadrid(ahora);
  const dias = [hoy, sumarDias(hoy, -1)];
  const sumarios = await Promise.all(dias.map((dia) => (
    // Los domingos y de madrugada no hay BOE del día: responde 404 y no es un fallo.
    descargarJson(`${API}${dia.replaceAll('-', '')}`, { siNoExiste: null, espera: ESPERA })
  )));
  return sumarios.flatMap((sumario, indice) => (sumario ? disposiciones(sumario, dias[indice]) : []));
}

function disposiciones(sumario, dia) {
  const titulares = [];
  for (const diario of lista(sumario.data.sumario.diario)) {
    const generales = lista(diario.seccion).filter((seccion) => seccion.codigo === '1');
    for (const departamento of generales.flatMap((seccion) => lista(seccion.departamento))) {
      if (esDeOtraComunidad(departamento.nombre)) continue;
      const anuncios = [...lista(departamento.item), ...lista(departamento.epigrafe).flatMap((epigrafe) => lista(epigrafe.item))];
      for (const anuncio of anuncios) {
        if (/^corrección de err/i.test(anuncio.titulo)) continue;
        titulares.push({
          titulo: tituloLegible(anuncio.titulo),
          enlace: anuncio.url_html,
          fecha: dia,
          detalle: nombreLegible(departamento.nombre),
        });
      }
    }
  }
  return titulares;
}

/** La API da un objeto suelto cuando solo hay uno, y una lista cuando hay varios. */
function lista(valor) {
  if (valor == null) return [];
  return Array.isArray(valor) ? valor : [valor];
}

function esDeOtraComunidad(nombre) {
  return /^(comunidad|junta|principado|generalitat de catalu)/i.test(nombre) && !/valencian/i.test(nombre);
}

/**
 * 'Real Decreto-ley 49/2026, de 21 de diciembre, por el que se prorrogan medidas…'
 * → 'Real Decreto-ley 49/2026: se prorrogan medidas…'
 */
export function tituloLegible(titulo) {
  const legible = limpiarTexto(titulo)
    .replace(/\.$/, '')
    .replace(/,? de \d{1,2} de \p{L}+(?: de \d{4})?,/u, ',')
    .replace(/^(\p{L}+), (?=del? )/u, '$1 ')
    .replace(/,? por (?:el|la|los|las) que (?=se )/u, ': ');
  return enMayusculaInicial(recortar(legible, LARGO_MAXIMO));
}

const EN_MINUSCULA = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y', 'e', 'con', 'para', 'a', 'en']);

/** 'MINISTERIO DE HACIENDA' → 'Ministerio de Hacienda' */
export function nombreLegible(nombre) {
  return limpiarTexto(nombre).toLowerCase().split(' ')
    .map((palabra, indice) => (indice > 0 && EN_MINUSCULA.has(palabra) ? palabra : enMayusculaInicial(palabra)))
    .join(' ');
}
