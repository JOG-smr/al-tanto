// El marco común de las gráficas grandes: la barra de lectura, el dibujo y el mando invisible
// que permite recorrer los datos con ratón, dedo o teclado.
import { crear } from './dom.js';

/**
 * opciones:
 *   clave        nombre único del mando, para devolverle el foco si la vista se rehace
 *   etiqueta     nombre del mando para lectores de pantalla ("Hora", "Día")
 *   descripcion  resumen en texto de lo que enseña la gráfica
 *   total        cuántos datos hay
 *   inicial      el que se lee mientras nadie elige otro
 *   leer(i)      devuelve { donde, valor } del dato i
 *   dibujar(ancho)  devuelve { svg, marcar(i), cualEstaEn(x) }
 */
export function crearLienzo({ clave, etiqueta, descripcion, total, inicial, leer, dibujar }) {
  const donde = crear('span', { class: 'grafica-donde' });
  const valor = crear('strong', { class: 'grafica-valor' });
  const mando = crear('div', {
    class: 'grafica-mando', role: 'slider', tabindex: '0', 'data-clave': clave,
    'aria-label': etiqueta, 'aria-valuemin': 1, 'aria-valuemax': total,
  });
  const hoja = crear('div', { class: 'grafica-hoja' }, mando);
  let dibujo = null;
  let elegido = inicial;

  function elegir(posicion) {
    elegido = Math.min(total - 1, Math.max(0, posicion));
    const lectura = leer(elegido);
    donde.textContent = lectura.donde;
    valor.textContent = lectura.valor;
    mando.setAttribute('aria-valuenow', elegido + 1);
    mando.setAttribute('aria-valuetext', `${lectura.donde}: ${lectura.valor}`);
    dibujo?.marcar(elegido);
  }

  function redibujar(ancho) {
    dibujo?.svg.remove();
    dibujo = dibujar(ancho);
    dibujo.svg.setAttribute('role', 'img');
    dibujo.svg.setAttribute('aria-label', descripcion);
    hoja.prepend(dibujo.svg);
    dibujo.marcar(elegido);
  }

  escucharMando(mando, {
    ir: (cambio) => elegir(elegido + cambio),
    elegirEn: (x) => dibujo && elegir(dibujo.cualEstaEn(x)),
    alPrincipio: () => elegir(0),
    alFinal: () => elegir(total - 1),
    soltar: () => elegir(inicial),
    saltoLargo: Math.max(2, Math.round(total / 8)),
  });
  avisarDelAncho(hoja, redibujar);
  elegir(inicial);
  return crear('div', { class: 'grafica' }, crear('div', { class: 'grafica-lectura' }, donde, valor), hoja);
}

function escucharMando(mando, { ir, elegirEn, alPrincipio, alFinal, soltar, saltoLargo }) {
  const teclas = {
    ArrowLeft: () => ir(-1), ArrowDown: () => ir(-1), PageDown: () => ir(-saltoLargo), Home: alPrincipio,
    ArrowRight: () => ir(1), ArrowUp: () => ir(1), PageUp: () => ir(saltoLargo), End: alFinal,
  };
  mando.addEventListener('keydown', (evento) => {
    // Alt y flecha es "atrás" en el navegador: no hay que quitárselo.
    if (evento.altKey || evento.ctrlKey || evento.metaKey || !teclas[evento.key]) return;
    evento.preventDefault();
    teclas[evento.key]();
  });
  const seguir = (evento) => elegirEn(evento.clientX - mando.getBoundingClientRect().left);
  mando.addEventListener('pointerdown', seguir);
  mando.addEventListener('pointermove', seguir);
  mando.addEventListener('pointerleave', (evento) => {
    if (evento.pointerType === 'mouse' && document.activeElement !== mando) soltar();
  });
  mando.addEventListener('blur', soltar);
}

/** Avisa del ancho al aparecer en pantalla y cada vez que cambia. */
function avisarDelAncho(nodo, alCambiar) {
  let anterior = 0;
  new ResizeObserver(([entrada]) => {
    const ancho = Math.floor(entrada.contentRect.width);
    if (ancho === 0 || ancho === anterior) return;
    anterior = ancho;
    alCambiar(ancho);
  }).observe(nodo);
}
