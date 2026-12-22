// La hoja de noticias: carta de ajuste, filtros y tabla. La usan el informe y el directo;
// cada vista pone sus columnas, sus filtros y la forma de sus filas.
import { crear } from './dom.js';
import { crearCarta } from './carta.js';
import { agruparPorTema, cumple, hablaDeSuicidio, mensajeSinResultados, recuento } from './filtrar.js';
import { crearCabecera, ponerPapeles } from './piezas.js';

const SIN_FILTROS = { tema: null, filtro: 'todo' };

export function crearHoja({ noticias, clase, descripcion, columnas, crearFila, filtros, boton, nombres = ['noticia', 'noticias'], elegido: anterior }) {
  const elegido = { ...SIN_FILTROS, ...anterior };
  let numero = 0;
  const porTemas = agruparPorTema(noticias);
  const grupos = porTemas.map(crearGrupo);
  // Al refrescar puede haber desaparecido el tema que se estaba mirando.
  if (!grupos.some(({ tema }) => tema.id === elegido.tema)) elegido.tema = null;

  const carta = crearCarta(porTemas, nombres, (tema) => elegir({ tema: tema === elegido.tema ? null : tema }));
  const todosLosTemas = crear('button', { type: 'button', class: 'enlace', 'data-clave': 'todos-los-temas', onclick: verTodosLosTemas }, 'Todos los temas');
  const botones = new Map(filtros.map(({ id, nombre }) => [id, crear('button', {
    type: 'button', class: 'boton', 'data-clave': `filtro-${id}`, onclick: () => elegir({ filtro: id }),
  }, nombre)]));
  const cuantas = crear('p', { class: 'cuantas', role: 'status' });

  const tabla = ponerPapeles(crear('table', { class: `hoja ${clase}` },
    crear('caption', { class: 'oculto' }, descripcion), crearCabecera(columnas), grupos.map(({ cuerpo }) => cuerpo)));
  const porQue = crear('p', {});
  const vacia = crear('div', { class: 'vacia' }, porQue,
    crear('button', { type: 'button', class: 'boton boton-lleno', onclick: quitarFiltros }, 'Quitar los filtros'));

  const nodo = crear('div', {},
    carta.nodo,
    crear('div', { class: 'filtros' },
      crear('div', { class: 'filtros-botones', role: 'group', 'aria-label': `Filtrar ${nombres[1]}` }, ...botones.values()),
      cuantas, todosLosTemas, boton),
    tabla, vacia);
  aplicar();

  function crearGrupo({ tema, noticias: delTema }) {
    const cuenta = crear('span', {});
    const filas = delTema.map((noticia) => ({ noticia, fila: crearFila(noticia, ++numero) }));
    const cuerpo = crear('tbody', { estilo: { '--c': `var(--${tema.id})`, '--t': tema.tinta } },
      crear('tr', { class: 'grupo' }, crear('th', { colspan: columnas.length, scope: 'rowgroup' }, tema.nombre, cuenta)),
      hablaDeSuicidio(delTema) && crearTelefonoDeAyuda(columnas.length),
      filas.map(({ fila }) => fila));
    return { tema, filas, cuerpo, cuenta };
  }

  function elegir(cambio) {
    Object.assign(elegido, cambio);
    aplicar();
  }

  // Estos dos botones desaparecen al pulsarlos: el foco pasa a un sitio que sigue estando.
  function verTodosLosTemas() {
    const tema = elegido.tema;
    elegir({ tema: null });
    carta.enfocar(tema);
  }

  function quitarFiltros() {
    elegir(SIN_FILTROS);
    botones.get('todo').focus();
  }

  function aplicar() {
    let visibles = 0;
    for (const { filas, cuerpo, cuenta } of grupos) {
      for (const { noticia, fila } of filas) fila.hidden = !cumple(noticia, elegido, filtros);
      const delGrupo = filas.filter(({ fila }) => !fila.hidden).length;
      cuerpo.hidden = delGrupo === 0;
      cuenta.textContent = String(delGrupo);
      visibles += delGrupo;
    }
    carta.marcar(elegido.tema);
    todosLosTemas.hidden = elegido.tema === null;
    for (const [id, filtro] of botones) filtro.setAttribute('aria-pressed', String(id === elegido.filtro));
    cuantas.textContent = recuento(visibles, noticias.length, nombres);
    tabla.hidden = visibles === 0;
    vacia.hidden = visibles > 0;
    porQue.textContent = visibles > 0 ? '' : mensajeSinResultados(elegido, filtros, nombres[1]);
  }

  /** Baja hasta una noticia y la deja seleccionada, como una celda. Devuelve false si no está. */
  function senalar(id) {
    tabla.querySelector('.senalada')?.classList.remove('senalada');
    const encontrada = grupos.flatMap(({ filas }) => filas).find(({ noticia }) => noticia.id === id);
    if (!encontrada) return false;
    const { fila } = encontrada;
    if (fila.hidden) elegir(SIN_FILTROS);
    fila.classList.add('senalada');
    fila.scrollIntoView({ block: 'start' });
    const titulo = fila.querySelector('th');
    titulo.tabIndex = -1;
    titulo.focus({ preventScroll: true });
    return true;
  }

  return { nodo, elegido, senalar };
}

function crearTelefonoDeAyuda(columnas) {
  return crear('tr', { class: 'ayuda' }, crear('td', { colspan: columnas },
    'Si tú o alguien cercano lo está pasando mal, llama al ', crear('a', { href: 'tel:024' }, '024'), '. Es gratis y atiende las 24 horas.'));
}
