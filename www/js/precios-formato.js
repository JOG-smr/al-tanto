// Números escritos como en España: coma decimal, punto de miles y la unidad detrás.

// Espacio que no se parte: el número y su unidad siempre van en la misma línea.
const ESPACIO = '\u00a0';
const formatos = new Map();

function formatoDe(decimales, signo) {
  const clave = `${decimales} ${signo}`;
  if (!formatos.has(clave)) {
    formatos.set(clave, new Intl.NumberFormat('es-ES', {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
      signDisplay: signo,
      // Sin esto, 2.704 saldría sin punto y 11.171 con él, en la misma columna.
      useGrouping: 'always',
    }));
  }
  return formatos.get(clave);
}

// El signo menos de verdad: es tan ancho como el más y los lectores de pantalla lo leen.
const conMenos = (texto) => texto.replace('-', '−');

/** 11171 → '11.171' */
export function numero(valor, decimales = 0) {
  return conMenos(formatoDe(decimales, 'auto').format(valor));
}

/** 1.433 → '1,433 €/l' */
export function conUnidad(valor, { decimales, unidad }) {
  return `${numero(valor, decimales)}${ESPACIO}${unidad}`;
}

/** 0.001 → '+0,001 €'. De '€/l' solo queda la moneda, que es lo que cambia. */
export function conSigno(valor, { decimales, unidad }) {
  const moneda = unidad.split('/')[0];
  return `${conMenos(formatoDe(decimales, 'exceptZero').format(valor))}${ESPACIO}${moneda}`;
}

/** 0.0698 → '+0,07 %' */
export function porcentaje(valor) {
  return `${conMenos(formatoDe(2, 'exceptZero').format(valor))}${ESPACIO}%`;
}
