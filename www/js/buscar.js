// El panel de búsqueda: se abre con el botón de la cabecera o con la tecla /.
import { crear } from './dom.js';
import { leerBusqueda } from './datos.js';
import { MAXIMO_DE_RESULTADOS, buscarNoticias, prepararIndice } from './buscador.js';
import { diaDeLaSemana, fechaLarga } from './fechas.js';
import { contar } from './filtrar.js';
import { rutaDelInforme } from './rutas.js';
import { buscarTema } from './temas.js';

const LETRAS_DEL_RESUMEN = 200; // busqueda.json trae los resúmenes recortados a esta medida.

export function prepararBuscador(boton) {
  const campo = crear('input', {
    type: 'text', id: 'buscar', inputmode: 'search', enterkeyhint: 'search', autocomplete: 'off', autocapitalize: 'off',
    spellcheck: 'false', 'aria-describedby': 'buscar-estado', oninput: buscar, onkeydown: bajarAlPrimero,
  });
  const estado = crear('p', { id: 'buscar-estado', class: 'buscador-estado', role: 'status' });
  const lista = crear('div', { class: 'resultados', onclick: cerrarAlElegir });
  const panel = crear('dialog', { class: 'buscador', 'aria-labelledby': 'buscar-titulo', onclick: cerrarAlPulsarFuera },
    crear('div', { class: 'buscador-caja' },
      crear('div', { class: 'buscador-campo' },
        crear('label', { for: 'buscar', id: 'buscar-titulo' }, 'Buscar en todos los informes'),
        campo,
        crear('button', { type: 'button', class: 'boton', onclick: () => panel.close() }, 'Cerrar')),
      estado, lista));
  document.body.append(panel);

  boton.addEventListener('click', abrir);
  document.addEventListener('keydown', (evento) => {
    const escribiendo = evento.target.closest?.('input, textarea, select, [contenteditable]');
    if (evento.key !== '/' || evento.ctrlKey || evento.metaKey || evento.altKey || escribiendo || panel.open) return;
    evento.preventDefault();
    abrir();
  });

  let datos = null; // Lo último descargado, para no volver a prepararlo si no ha cambiado.
  let indice = null;

  // <dialog> ya se encarga de cerrar con Esc, de no dejar salir el foco y de devolverlo al cerrar.
  function abrir() {
    panel.showModal();
    campo.select();
    buscar();
  }

  async function buscar() {
    if (!indice) estado.textContent = 'Cargando los informes…';
    try {
      const recientes = await leerBusqueda();
      if (recientes !== datos) {
        indice = prepararIndice(recientes);
        datos = recientes;
      }
      pintar();
    } catch {
      if (indice) return pintar();
      lista.replaceChildren();
      estado.textContent = 'No se han podido cargar los informes. Comprueba la conexión y escribe otra vez.';
    }
  }

  function pintar() {
    const resultado = buscarNoticias(indice, campo.value);
    lista.replaceChildren(...(resultado?.dias ?? []).map(crearDia));
    lista.scrollTop = 0;
    estado.textContent = explicar(resultado);
  }

  function explicar(resultado) {
    if (!resultado) return 'Escribe al menos dos letras. Da igual ponerlas con tildes o sin ellas.';
    if (resultado.total === 0) return `No hay nada sobre «${campo.value.trim()}». Prueba con menos palabras o con otra parecida.`;
    if (resultado.total > MAXIMO_DE_RESULTADOS) return `${contar(resultado.total, 'noticia', 'noticias')}. Se ven las ${MAXIMO_DE_RESULTADOS} más recientes: añade otra palabra para afinar.`;
    return contar(resultado.total, 'noticia', 'noticias');
  }

  function bajarAlPrimero(evento) {
    if (evento.key !== 'Enter' && evento.key !== 'ArrowDown') return;
    const primero = lista.querySelector('a');
    if (!primero) return;
    evento.preventDefault();
    primero.focus();
  }

  function cerrarAlElegir(evento) {
    if (evento.target.closest('a')) panel.close();
  }

  function cerrarAlPulsarFuera(evento) {
    if (evento.target === panel) panel.close();
  }
}

function crearDia({ dia, noticias }) {
  return crear('section', {},
    crear('h2', {}, fechaLarga(dia), crear('span', {}, ` ${diaDeLaSemana(dia)}`)),
    crear('ul', {}, noticias.map(crearResultado)));
}

function crearResultado({ dia, id, titulo, texto, tema: idDelTema }) {
  const tema = buscarTema(idDelTema);
  const cortado = texto.length >= LETRAS_DEL_RESUMEN;
  return crear('li', { estilo: { '--c': `var(--${tema.id})` } },
    crear('a', { href: rutaDelInforme(dia, id) }, titulo),
    crear('p', {}, crear('b', {}, `${tema.nombre}. `), cortado ? `${texto.trimEnd()}…` : texto));
}
