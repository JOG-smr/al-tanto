// Archivos que se calculan a partir de los informes: índice, buscador y canales RSS.
import { fechaLarga, finDelPlazo } from '../../www/js/fechas.js';
import { diaEnMadrid, iso, sumarDias } from './horas.mjs';
import { recortar } from './texto.mjs';

const APP = 'https://jog-smr.github.io/al-tanto/';
const DIAS_CON_PLAZOS = 60;
const AVISOS_EN_EL_CANAL = 30;
const INFORMES_EN_EL_CANAL = 30;

/** Los informes llegan ordenados, del más nuevo al más antiguo. */
export function crearIndice(informes, ahora) {
  return {
    generado: iso(ahora),
    dias: informes.map(({ fecha, resumen, completo, noticias }) => ({
      fecha,
      total: noticias.length,
      criticas: noticias.filter(({ importancia }) => importancia === 'critica').length,
      resumen,
      completo,
      temas: contarPorTema(noticias),
    })),
    plazos: plazosAbiertos(informes, ahora),
  };
}

function contarPorTema(noticias) {
  const temas = {};
  for (const { tema } of noticias) temas[tema] = (temas[tema] ?? 0) + 1;
  return temas;
}

function plazosAbiertos(informes, ahora) {
  const limite = sumarDias(diaEnMadrid(ahora), -DIAS_CON_PLAZOS);
  const vistos = new Set();
  const plazos = [];
  for (const { fecha, noticias } of informes) {
    if (fecha < limite) break;
    for (const { id, titulo, enlace, tema, caduca } of noticias) {
      // Si otro informe más nuevo ya habló de esto, manda lo que dijo ese, aunque ya no tenga plazo.
      if (vistos.has(enlace)) continue;
      vistos.add(enlace);
      if (caduca && finDelPlazo(caduca) > ahora) plazos.push({ dia: fecha, id, titulo, enlace, tema, caduca });
    }
  }
  return plazos.sort((a, b) => finDelPlazo(a.caduca) - finDelPlazo(b.caduca));
}

export function crearBusqueda(informes) {
  return informes.flatMap(({ fecha, noticias }) => noticias.map(({ id, tema, titulo, resumen }) => ({
    dia: fecha, id, tema, titulo, texto: recortar(resumen, 200),
  })));
}

export function canalDeAvisos(avisos, ahora) {
  return canal({
    archivo: 'avisos.xml',
    titulo: 'Al tanto: avisos urgentes',
    descripcion: 'Lo muy importante y lo que caduca pronto, en el momento.',
    ahora,
    elementos: avisos.slice(0, AVISOS_EN_EL_CANAL).map((aviso) => ({
      titulo: aviso.titulo,
      enlace: aviso.enlace,
      identificador: `al-tanto-aviso-${aviso.id}`,
      fecha: aviso.fecha,
      texto: `${aviso.texto} ${aviso.que_hacer}`,
    })),
  });
}

export function canalDeInformes(informes, ahora) {
  return canal({
    archivo: 'informes.xml',
    titulo: 'Al tanto: informe de cada día',
    descripcion: 'Lo que ha pasado hoy, sin encender la tele.',
    ahora,
    elementos: informes.slice(0, INFORMES_EN_EL_CANAL).map((informe) => ({
      titulo: `Informe del ${fechaLarga(informe.fecha)}`,
      enlace: `${APP}#/informe/${informe.fecha}`,
      identificador: `al-tanto-informe-${informe.fecha}${informe.completo ? '' : '-provisional'}`,
      fecha: informe.generado,
      texto: informe.resumen,
    })),
  });
}

function canal({ archivo, titulo, descripcion, elementos, ahora }) {
  const lineas = elementos.map((elemento) => `  <item>
    <title>${escapar(elemento.titulo)}</title>
    <link>${escapar(elemento.enlace)}</link>
    <guid isPermaLink="false">${escapar(elemento.identificador)}</guid>
    <pubDate>${new Date(elemento.fecha).toUTCString()}</pubDate>
    <description>${escapar(elemento.texto)}</description>
  </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${escapar(titulo)}</title>
  <link>${APP}</link>
  <description>${escapar(descripcion)}</description>
  <language>es</language>
  <lastBuildDate>${ahora.toUTCString()}</lastBuildDate>
  <atom:link href="${APP}${archivo}" rel="self" type="application/rss+xml"/>
${lineas.join('\n')}
</channel>
</rss>
`;
}

const ESPECIALES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

export function escapar(texto) {
  return String(texto)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/[&<>"']/g, (letra) => ESPECIALES[letra]);
}
