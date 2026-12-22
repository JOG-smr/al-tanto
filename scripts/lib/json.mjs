/** JSON con sangría, pero con cada punto de una serie ([día, valor]) en una sola línea. */
export function escribirJson(datos) {
  const texto = JSON.stringify(datos, null, 2);
  return `${texto.replace(/\[\s+("\d{4}-\d{2}-\d{2}"),\s+(-?[\d.e+-]+)\s+\]/g, '[$1, $2]')}\n`;
}
