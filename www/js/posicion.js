// Volver a pintar una parte de la página sin que quien lee pierda el sitio ni el foco.
const ALTO_DE_LO_FIJO = 80; // Las cabeceras de la tabla que se quedan arriba al bajar.

export function conservarSitio(repintar) {
  const clave = document.activeElement?.dataset.clave;
  const fila = filaQueSeLee();
  const alturaAntes = fila?.getBoundingClientRect().top;
  const desplazamiento = scrollY;

  repintar();

  const mismaFila = fila && document.getElementById(fila.id);
  if (mismaFila) scrollBy(0, mismaFila.getBoundingClientRect().top - alturaAntes);
  else scrollTo(0, desplazamiento);

  if (clave && document.activeElement?.dataset.clave !== clave) {
    document.querySelector(`[data-clave="${CSS.escape(clave)}"]`)?.focus({ preventScroll: true });
  }
}

/** La primera fila a la vista, o null si todavía no se ha bajado hasta la tabla. */
function filaQueSeLee() {
  const filas = [...document.querySelectorAll('main tr[id]')].filter((fila) => fila.offsetParent !== null);
  if (!filas.length || filas[0].getBoundingClientRect().top > 0) return null;
  return filas.find((fila) => fila.getBoundingClientRect().bottom > ALTO_DE_LO_FIJO) ?? null;
}
