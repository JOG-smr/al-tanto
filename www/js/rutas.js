// Las direcciones de cada vista van detrás de #, para que la app funcione en
// cualquier alojamiento y carpeta sin configurar nada en el servidor.

const DIA = /^\d{4}-\d{2}-\d{2}$/;
const VISTAS_SIN_DIA = ['directo', 'precios', 'dias', 'como-funciona'];

/**
 * '#/informe/2026-12-22/mi-noticia' → { vista: 'informe', dia: '2026-12-22', id: 'mi-noticia' }
 * Sin día es el último informe. Devuelve null si lo que hay tras # no es una ruta de la app.
 */
export function leerRuta(hash) {
  if (hash === '' || hash === '#') return informe();
  if (!hash.startsWith('#/')) return null;

  const [vista, dia, id, ...sobra] = hash.slice(2).split('/').map(descodificar);
  if (sobra.length === 0) {
    if (vista === '' && dia === undefined) return informe();
    if (vista === 'informe' && !dia) return informe();
    if (vista === 'informe' && DIA.test(dia)) return informe(dia, id || null);
    if (VISTAS_SIN_DIA.includes(vista) && !dia) return { vista, dia: null, id: null };
  }
  return { vista: 'desconocida', dia: null, id: null };
}

export function rutaDelInforme(dia, id) {
  return id ? `#/informe/${dia}/${encodeURIComponent(id)}` : `#/informe/${dia}`;
}

function informe(dia = null, id = null) {
  return { vista: 'informe', dia, id };
}

function descodificar(parte) {
  try {
    return decodeURIComponent(parte);
  } catch {
    return parte; // Un % suelto no es motivo para romper la página.
  }
}
