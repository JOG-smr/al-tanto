// La franja roja de avisos urgentes, que se ve en todas las vistas.
import { crear, enlaceExterno } from './dom.js';
import { conservarSitio } from './posicion.js';
import { sinCortes } from './textos.js';
import { avisosActivos, cuandoFueElAviso } from './vigencia.js';

/**
 * Prepara la franja. `recibir` guarda los avisos nuevos y `repasar`, que se llama cada minuto,
 * quita los que ya han terminado. Solo se repinta si algo cambia: la franja es aria-live, y
 * repintarla sin motivo haría que los lectores de pantalla la leyeran otra vez.
 * `desplegar` dice si el último aviso se ve entero o solo su título.
 */
export function prepararAvisos(franja) {
  let avisos = [];
  let pintado = '[]';
  let entero = true;

  function repasar(ahora = new Date()) {
    const activos = avisosActivos(avisos, ahora).map((aviso) => ({ ...aviso, cuando: cuandoFueElAviso(aviso.fecha, ahora) }));
    const contenido = JSON.stringify(activos);
    if (contenido === pintado) return;
    pintado = contenido;

    conservarSitio(() => {
      franja.replaceChildren(...activos.map((aviso, i) => crearAviso(aviso, i === 0 && entero)));
    });
  }

  function recibir(nuevos) {
    avisos = nuevos;
    repasar();
  }

  function desplegar(siONo) {
    if (siONo === entero) return;
    entero = siONo;
    if (franja.firstElementChild) franja.firstElementChild.open = entero;
  }

  return { recibir, repasar, desplegar };
}

function crearAviso({ cuando, titulo, ...aviso }, abierto) {
  return crear('details', { class: 'aviso', open: abierto },
    crear('summary', {}, crear('span', { class: 'aviso-hora' }, cuando), crear('span', { class: 'aviso-titulo' }, sinCortes(titulo))),
    crear('div', { class: 'aviso-cuerpo' }, crearDetalle(aviso)));
}

function crearDetalle({ texto, que_hacer: queHacer, enlace, fuente, fiabilidad }) {
  const procedencia = fiabilidad === 'oficial' ? 'Fuente oficial: ' : 'Fuente: ';
  return [
    crear('p', {}, sinCortes(texto)),
    crear('p', {}, queHacer && [crear('b', {}, 'Qué hacer: '), `${sinCortes(queHacer)} `],
      crear('span', { class: 'aviso-fuente' }, procedencia, enlaceExterno(enlace, {}, fuente))),
  ];
}
