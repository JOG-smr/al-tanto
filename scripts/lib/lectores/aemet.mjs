// AEMET: avisos naranjas y rojos. Los amarillos son casi diarios y no se cuentan.
import { fechaCorta } from '../../../www/js/fechas.js';
import { diaEnMadrid, horaEnMadrid, iso, leerFecha } from '../horas.mjs';
import { leerFeed } from '../rss.mjs';

const TITULO = /nivel (naranja|rojo)\.\s*([^.]+)\.\s*(.+)$/i;
const MOMENTO = /(\d{2}:\d{2}) (\d{2})-(\d{2})-(\d{4}) [a-z]+ \(UTC([+-]\d{1,2})\)/gi;
const EN_CORRIENTE = {
  vientos: 'viento', lluvias: 'lluvia', nevadas: 'nieve', nieblas: 'niebla', costeros: 'temporal en la costa',
  'temperaturas máximas': 'calor', 'temperaturas mínimas': 'frío', deshielos: 'deshielo',
};
const enumerar = new Intl.ListFormat('es', { type: 'conjunction' });

export async function leerAemet(fuente, { descargar }) {
  const avisos = leerFeed(await descargar(fuente.url), { extras: ['description'] });
  // Hay un aviso por zona: se juntan los que son del mismo nivel y del mismo fenómeno.
  const juntos = new Map();
  for (const { titulo, fecha, extras } of avisos) {
    const [, nivel, fenomeno, zona] = TITULO.exec(titulo) ?? [];
    if (!nivel) continue;
    const [desde, hasta] = momentos(extras.description?.texto);
    const clave = `aemet|${nivel}|${fenomeno}|${desde ? diaEnMadrid(desde) : ''}`.toLowerCase();
    const aviso = juntos.get(clave) ?? { clave, nivel, fenomeno, zonas: new Set(), desde, hasta, fecha };
    aviso.zonas.add(zona.replace(/\.$/, '').toLowerCase().replace(/(castellón|valencia|alicante)/g, (nombre) => nombre[0].toUpperCase() + nombre.slice(1)));
    if (desde && desde < aviso.desde) aviso.desde = desde;
    if (hasta && hasta > aviso.hasta) aviso.hasta = hasta;
    juntos.set(clave, aviso);
  }
  return [...juntos.values()].map((aviso) => titular(aviso, fuente.web));
}

function titular({ clave, nivel, fenomeno, zonas, desde, hasta, fecha }, enlace) {
  const nombre = fenomeno.trim().toLowerCase();
  return {
    clave,
    titulo: `Aviso ${nivel.toLowerCase()} por ${EN_CORRIENTE[nombre] ?? nombre}: ${enumerar.format(zonas)}`,
    enlace,
    fecha,
    vigente: true,
    detalle: desde && hasta ? `Desde el ${enPalabras(desde)} hasta el ${enPalabras(hasta)}` : null,
    caduca: hasta ? iso(hasta) : null,
    relevancia: nivel.toLowerCase() === 'rojo' ? 2 : 1,
  };
}

function enPalabras(momento) {
  return `${fechaCorta(diaEnMadrid(momento))} a las ${horaEnMadrid(momento)}`;
}

/** '… de 10:00 22-12-2026 CET (UTC+1) a 05:59 23-12-2026 CET (UTC+1).' → [Date, Date] */
function momentos(descripcion) {
  return [...(descripcion ?? '').matchAll(MOMENTO)].map(([, hora, dia, mes, ano, desfase]) => {
    const zona = `${desfase[0]}${desfase.slice(1).padStart(2, '0')}:00`;
    return leerFecha(`${ano}-${mes}-${dia}T${hora}:00${zona}`);
  });
}
