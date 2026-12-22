// "Caduca pronto": lo que se acaba antes, con el tiempo que queda.
import { crear } from './dom.js';
import { conservarSitio } from './posicion.js';
import { rutaDelInforme } from './rutas.js';
import { sinCortes } from './textos.js';
import { plazosAbiertos } from './vigencia.js';

const A_LA_VISTA = 4;

export function crearCaducaPronto(plazos) {
  let desplegado = false;
  let pintado = null;

  const lista = crear('ol', { id: 'plazos' });
  const boton = crear('button', { type: 'button', class: 'boton', 'aria-controls': 'plazos', 'data-clave': 'mas-plazos', onclick: desplegar });
  const nodo = crear('section', { class: 'plazos', 'aria-labelledby': 'caduca-pronto' },
    crear('h2', { id: 'caduca-pronto' }, 'Caduca pronto'), lista, boton);

  function desplegar() {
    desplegado = !desplegado;
    repasar();
  }

  /** Quita lo que ya ha caducado y recalcula lo que queda. Se llama cada minuto. */
  function repasar(ahora = new Date()) {
    const abiertos = plazosAbiertos(plazos, ahora);
    const visibles = desplegado ? abiertos : abiertos.slice(0, A_LA_VISTA);

    const contenido = JSON.stringify([desplegado, abiertos.length, visibles.map(({ enlace, queda }) => [enlace, queda])]);
    if (contenido === pintado) return;
    pintado = contenido;

    conservarSitio(() => {
      nodo.hidden = abiertos.length === 0;
      lista.replaceChildren(...visibles.map(crearLinea));
      boton.hidden = abiertos.length <= A_LA_VISTA;
      boton.textContent = desplegado ? 'Ver menos' : `Ver ${abiertos.length - A_LA_VISTA} más`;
      boton.setAttribute('aria-expanded', String(desplegado));
    });
  }

  repasar();
  return { nodo, repasar };
}

function crearLinea({ dia, id, titulo, queda }) {
  return crear('li', {}, crear('b', {}, queda), crear('a', { href: rutaDelInforme(dia, id), 'data-clave': `plazo-${id}` }, sinCortes(titulo)));
}
