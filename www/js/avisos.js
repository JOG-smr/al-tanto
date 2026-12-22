// La franja roja de avisos urgentes, que se ve en todas las vistas.
import { crear, enlaceExterno } from './dom.js';
import { conservarSitio } from './posicion.js';
import { sinCortes } from './textos.js';
import { avisosActivos, cuandoFueElAviso } from './vigencia.js';

/**
 * Prepara la franja. `recibir` guarda los avisos nuevos y `repasar`, que se llama cada minuto,
 * quita los que ya han terminado. Solo se repinta si algo cambia: la franja es aria-live, y
 * repintarla sin motivo haría que los lectores de pantalla la leyeran otra vez.
 */
export function prepararAvisos(franja) {
  let avisos = [];
  let pintado = '[]';

  function repasar(ahora = new Date()) {
    const activos = avisosActivos(avisos, ahora).map((aviso) => ({ ...aviso, cuando: cuandoFueElAviso(aviso.fecha, ahora) }));
    const contenido = JSON.stringify(activos);
    if (contenido === pintado) return;
    pintado = contenido;

    const [ultimo, ...anteriores] = activos;
    conservarSitio(() => {
      franja.replaceChildren(...(ultimo ? [crearAviso(ultimo), ...anteriores.map(crearPlegado)] : []));
    });
  }

  function recibir(nuevos) {
    avisos = nuevos;
    repasar();
  }

  return { recibir, repasar };
}

function crearAviso({ cuando, titulo, ...aviso }) {
  return crear('div', { class: 'aviso' },
    crear('p', { class: 'aviso-hora' }, cuando),
    crear('div', { class: 'aviso-cuerpo' }, crear('p', { class: 'aviso-titulo' }, sinCortes(titulo)), crearDetalle(aviso)));
}

function crearPlegado({ cuando, titulo, ...aviso }) {
  return crear('details', { class: 'aviso-plegado' },
    crear('summary', {}, crear('span', {}, crear('b', { class: 'aviso-hora' }, cuando), ` ${sinCortes(titulo)}`)),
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
