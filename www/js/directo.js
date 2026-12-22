// Vista "En directo": los titulares de las últimas 24 horas, tal como los publica cada medio.
import { crear, enlaceExterno } from './dom.js';
import { leerDirecto } from './datos.js';
import { TIPOS_DE_FUENTE } from './temas.js';
import { diaEnMadrid, fechaCorta, horaEnMadrid } from './fechas.js';
import { FILTROS_DEL_DIRECTO, contar } from './filtrar.js';
import { conservarSitio } from './posicion.js';
import { horasDesde } from './vigencia.js';
import { crearHoja } from './hoja.js';
import { crearPlazo, repasarPlazos } from './piezas.js';
import { sinCortes } from './textos.js';

const HORAS_PARA_AVISAR = 3;
const MEDIOS_A_LA_VISTA = 2;

const COLUMNAS = [
  { clase: 'hora', nombre: 'Hora' },
  { clase: 'noticia', nombre: 'Titular' },
  { clase: 'medio', nombre: 'Medio' },
  { clase: 'tipo', nombre: 'Tipo' },
];

export async function abrirDirecto() {
  let directo = await leerDirecto();
  let hoja = hacerHoja(directo);
  const nodo = crear('div', {}, crear('div', { class: 'portada' }, crearTitular(directo)), hoja.nodo);

  function repintar() {
    conservarSitio(() => {
      const nuevaHoja = hacerHoja(directo, hoja.elegido);
      nodo.replaceChildren(crear('div', { class: 'portada' }, crearTitular(directo)), nuevaHoja.nodo);
      hoja = nuevaHoja;
    });
  }

  return {
    titulo: 'En directo',
    nodo,
    cadaMinuto(ahora) {
      repasarPlazos(nodo, ahora);
      nodo.querySelector('.portada > div').replaceWith(crearTitular(directo, ahora));
    },
    async actualizar() {
      const nuevo = await leerDirecto();
      if (!nodo.isConnected || nuevo.actualizado === directo.actualizado) return;
      directo = nuevo;
      repintar();
    },
  };
}

function crearTitular({ actualizado }, ahora = new Date()) {
  const horas = horasDesde(actualizado, ahora);
  const dia = diaEnMadrid(actualizado);
  const cuando = dia === diaEnMadrid(ahora) ? 'Estos titulares son' : `Estos titulares son del ${fechaCorta(dia)},`;
  return crear('div', {},
    crear('h1', { tabindex: '-1' }, crear('time', { datetime: actualizado }, horaEnMadrid(actualizado))),
    crear('p', { class: 'entradilla' }, 'Titulares de las últimas 24 horas. Los recoge un programa cada hora, sin resumir ni comprobar.'),
    horas >= HORAS_PARA_AVISAR && crear('p', { class: 'nota' }, crear('b', {}, `${cuando} de hace ${contar(horas, 'hora', 'horas')}. `), 'El programa no ha podido actualizarlos desde entonces.'));
}

function hacerHoja({ noticias }, elegido) {
  return crearHoja({
    noticias,
    clase: 'hoja-directo',
    descripcion: 'Titulares de las últimas 24 horas por temas. Cada uno abre la noticia en otra pestaña.',
    columnas: COLUMNAS,
    crearFila,
    filtros: FILTROS_DEL_DIRECTO,
    nombres: ['titular', 'titulares'],
    elegido,
  });
}

function crearFila({ id, titulo, enlace, medio, tipo, fecha, idioma, detalle, caduca, tambien }) {
  const dia = diaEnMadrid(fecha);
  const extranjero = idioma && idioma !== 'es';
  return crear('tr', { id: `titular-${id}` },
    crear('td', { class: 'hora' },
      crear('time', { datetime: fecha }, horaEnMadrid(fecha), dia !== diaEnMadrid() && crear('span', {}, ` ${fechaCorta(dia)}`))),
    crear('th', { scope: 'row', class: 'noticia' },
      enlaceExterno(enlace, { class: 'titulo', lang: extranjero && idioma, 'data-clave': `titulo-${id}` }, sinCortes(titulo)),
      extranjero && crear('span', { class: 'idioma' }, ` en ${nombreDelIdioma(idioma)}`),
      detalle && crear('span', { class: 'detalle' }, sinCortes(detalle)),
      crearPlazo(caduca),
      tambien?.length > 0 && crearTambien(tambien)),
    crear('td', { class: 'medio' }, medio),
    crear('td', { class: 'tipo' }, TIPOS_DE_FUENTE[tipo]?.nombre));
}

/** 'Lo cuentan también El País, RTVE y 3 más'. El botón enseña los que faltan. */
function crearTambien(medios) {
  const enlaces = medios.map(({ medio, enlace }) => enlaceExterno(enlace, {}, medio));
  const linea = crear('span', { class: 'tambien' });
  const verbo = medios.length === 1 ? 'Lo cuenta también ' : 'Lo cuentan también ';
  const sobran = medios.length - MEDIOS_A_LA_VISTA;

  const todos = () => [verbo, ...separarConComas(enlaces)];
  if (sobran <= 0) {
    linea.append(...todos());
    return linea;
  }
  const boton = crear('button', { type: 'button', class: 'enlace', onclick: () => {
    linea.replaceChildren(...todos());
    enlaces[MEDIOS_A_LA_VISTA].focus();
  } }, `${sobran} más`);
  linea.append(verbo, ...separarConComas([...enlaces.slice(0, MEDIOS_A_LA_VISTA), boton]));
  return linea;
}

/** [a, b, c] → [a, ', ', b, ' y ', c] */
function separarConComas(nodos) {
  return nodos.flatMap((nodo, i) => {
    if (i === 0) return [nodo];
    return [i === nodos.length - 1 ? ' y ' : ', ', nodo];
  });
}

const idiomas = new Intl.DisplayNames(['es'], { type: 'language' });

function nombreDelIdioma(codigo) {
  try {
    return idiomas.of(codigo);
  } catch {
    return 'otro idioma';
  }
}
