// La carta de ajuste: una barra de color por tema. Sirve de filtro y, con barras iguales, de pantalla de espera.
import { crear } from './dom.js';
import { TEMAS } from './temas.js';

/** Una barra por tema, más ancha cuantas más noticias trae. Avisa con el tema pulsado. */
export function crearCarta(grupos, [una, varias], alPulsar) {
  const barras = new Map(grupos.map(({ tema, noticias }) =>
    [tema.id, crearBarra(tema, noticias.length, noticias.length === 1 ? una : varias, () => alPulsar(tema.id))]));
  const nodo = crear('div', { class: 'carta', role: 'group', 'aria-label': 'Elegir un tema' }, ...barras.values());

  /** Marca el tema elegido; null si se ven todos. */
  function marcar(elegido) {
    nodo.classList.toggle('con-tema', elegido !== null);
    for (const [id, barra] of barras) barra.setAttribute('aria-pressed', String(id === elegido));
  }

  return { nodo, marcar, enfocar: (id) => barras.get(id)?.focus() };
}

function crearBarra({ id, nombre, tinta }, cuantas, deQue, alPulsar) {
  return crear('button', {
    type: 'button',
    'aria-pressed': 'false',
    'data-clave': `tema-${id}`,
    estilo: { '--n': cuantas, '--c': `var(--${id})`, '--t': tinta },
    onclick: alPulsar,
  }, crear('span', { class: 'carta-tema' }, nombre), ' ', crear('span', {}, String(cuantas), crear('span', { class: 'oculto' }, ` ${deQue}`)));
}

/** La de "no hay señal": todas las barras iguales. */
export function crearCartaIgual() {
  return crear('div', { class: 'carta carta-igual', 'aria-hidden': 'true' }, TEMAS.map(({ id }) => crear('i', { class: id })));
}
