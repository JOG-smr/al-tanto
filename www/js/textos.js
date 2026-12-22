// Retoques de texto. No toca la página, así que se puede probar con node.

const UNIDADES = '€|\\$|%|°C|GB|TB|MB|kWh|km|kg';
const CIFRA_Y_UNIDAD = new RegExp(`(\\d) (?=(?:${UNIDADES})(?![\\p{L}]))`, 'gu');

/** '16,99 €' no se parte al final de una línea: el espacio de en medio pasa a ser de los que no cortan. */
export function sinCortes(texto) {
  return texto.replace(CIFRA_Y_UNIDAD, '$1\u00a0');
}
