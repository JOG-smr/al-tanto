// Las pestañas de abajo: un informe por día, como las hojas de un libro de Excel.
import { crear } from './dom.js';
import { diaDeLaSemana, fechaCorta } from './fechas.js';
import { diasDeLasPestanas } from './filtrar.js';
import { conservarSitio } from './posicion.js';
import { rutaDelInforme } from './rutas.js';

export function prepararPestanas(barra) {
  let pintado = null;

  /** `actual` es el día abierto, 'todos' en el archivo o null si no hay ninguno. */
  function pintar(dias, { actual, resumen }) {
    const contenido = JSON.stringify([dias.map(({ fecha }) => fecha), actual, resumen]);
    mostrar(true);
    if (contenido === pintado) return;
    pintado = contenido;

    const abierto = actual === 'todos' ? null : actual;
    conservarSitio(() => barra.replaceChildren(
      crear('div', { class: 'hojas-dias' },
        diasDeLasPestanas(dias, abierto).map((dia) => crearPestana(rutaDelInforme(dia), fechaCorta(dia), dia === actual, diaDeLaSemana(dia))),
        crearPestana('#/dias', 'Todos los días', actual === 'todos')),
      resumen && crear('p', {}, resumen)));

    // En el móvil no caben todas: que se vea la que está abierta.
    const activa = barra.querySelector('[aria-current]');
    const fila = barra.firstElementChild;
    if (activa) fila.scrollLeft = activa.offsetLeft - (fila.clientWidth - activa.offsetWidth) / 2;
  }

  function mostrar(si) {
    barra.hidden = !si;
    document.body.classList.toggle('con-pestanas', si);
  }

  return { pintar, ocultar: () => mostrar(false) };
}

function crearPestana(href, texto, activa, semana) {
  return crear('a', { href, 'aria-current': activa && 'page', title: semana, 'data-clave': `pestana-${texto}` }, texto);
}
