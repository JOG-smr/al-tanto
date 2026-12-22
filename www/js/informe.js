// Vista del informe de un día.
import { crear, enlaceExterno } from './dom.js';
import { leerIndice, leerInforme } from './datos.js';
import { PUEDES_YA, TIPOS_DE_FUENTE } from './temas.js';
import { diaDeLaSemana, fechaLarga } from './fechas.js';
import { FILTROS_DEL_INFORME, contar } from './filtrar.js';
import { conservarSitio } from './posicion.js';
import { rutaDelInforme } from './rutas.js';
import { crearCaducaPronto } from './caduca-pronto.js';
import { crearHoja } from './hoja.js';
import { crearFiabilidad, crearImportancia, crearPlazo, repasarPlazos } from './piezas.js';
import { crearSenal } from './senal.js';
import { sinCortes } from './textos.js';

const COLUMNAS = [
  { clase: 'n', nombre: 'Número', oculto: true },
  { clase: 'noticia', nombre: 'Noticia' },
  { clase: 'q', nombre: 'Qué ha pasado' },
  { clase: 'imp', nombre: 'Importancia' },
  { clase: 'p', nombre: '¿Te afecta? ¿Puedes hacerlo ya?' },
  { clase: 'f', nombre: 'Fiabilidad y fuente' },
];

export async function abrirInforme(ruta) {
  const indice = await leerIndice();
  const ultimo = indice.dias[0]?.fecha;
  if (!ultimo) return sinInformes();

  const dia = ruta.dia ?? ultimo;
  if (!indice.dias.some(({ fecha }) => fecha === dia)) return informeQueNoExiste(dia, ultimo);

  let informe = await leerInforme(dia);
  const caduca = dia === ultimo ? crearCaducaPronto(indice.plazos) : null;
  let hoja = hacerHoja(informe);
  const portada = crear('div', { class: 'portada' }, crearTitular(informe), caduca?.nodo);
  const nodo = crear('div', {}, portada, hoja.nodo);

  return {
    titulo: `Informe del ${fechaLarga(dia)}`,
    nodo,
    dia,
    pestanas: () => ({ actual: dia, resumen: resumirCifras(informe) }),
    senalar: (id) => hoja.senalar(id),
    cadaMinuto(ahora) {
      caduca?.repasar(ahora);
      repasarPlazos(nodo, ahora);
    },
    async actualizar() {
      const nuevo = await leerInforme(dia);
      if (!nodo.isConnected || JSON.stringify(nuevo) === JSON.stringify(informe)) return;
      informe = nuevo;
      conservarSitio(() => {
        const nuevaHoja = hacerHoja(informe, hoja.elegido);
        hoja.nodo.replaceWith(nuevaHoja.nodo);
        hoja = nuevaHoja;
        portada.firstElementChild.replaceWith(crearTitular(informe));
      });
    },
  };
}

function hacerHoja(informe, elegido) {
  return crearHoja({
    noticias: informe.noticias,
    clase: 'hoja-informe',
    descripcion: `Noticias del ${fechaLarga(informe.fecha)} por temas. El título de cada una abre la fuente en otra pestaña.`,
    columnas: COLUMNAS,
    crearFila,
    filtros: FILTROS_DEL_INFORME,
    boton: crearBotonExcel(informe),
    elegido,
  });
}

function crearTitular({ fecha, resumen, completo }) {
  const semana = diaDeLaSemana(fecha);
  return crear('div', {},
    crear('h1', { tabindex: '-1' }, crear('time', { datetime: fecha }, fechaLarga(fecha))),
    crear('p', { class: 'entradilla' }, crear('b', {}, `${semana[0].toUpperCase()}${semana.slice(1)}.`), ` ${sinCortes(resumen)}`),
    crear('p', { class: 'nota' },
      completo === false && crear('b', {}, 'Informe provisional. Se completa a las 00:00. '),
      'Lo redacta una IA a partir de las fuentes enlazadas y puede tener errores. ',
      crear('a', { href: '#/como-funciona' }, 'Cómo funciona')));
}

function crearFila(noticia, numero) {
  const { id, titulo, enlace, caduca, resumen, importancia, ya, para_ti: paraTi, fiabilidad } = noticia;
  return crear('tr', { id: `noticia-${id}` },
    crear('td', { class: 'n' }, String(numero)),
    crear('th', { scope: 'row', class: 'noticia' }, enlaceExterno(enlace, { class: 'titulo', 'data-clave': `titulo-${id}` }, sinCortes(titulo)), crearPlazo(caduca)),
    crear('td', { class: 'q' }, crear('p', {}, sinCortes(resumen))),
    crear('td', { class: `imp ${importancia}` }, crearImportancia(importancia)),
    crear('td', { class: 'p' }, crear('p', {}, PUEDES_YA[ya] && crear('strong', { class: 'ya' }, PUEDES_YA[ya]), sinCortes(paraTi))),
    crear('td', { class: 'f' }, crearFiabilidad(fiabilidad), crear('span', { class: 'fuente' }, nombrarFuente(noticia))));
}

// Si la fiabilidad ya es "Oficial", repetir que la fuente es oficial no añade nada.
function nombrarFuente({ fiabilidad, tipo_fuente: tipo, fuente }) {
  const nombre = TIPOS_DE_FUENTE[tipo]?.nombre;
  return !nombre || (tipo === 'oficial' && fiabilidad === 'oficial') ? fuente : `${nombre}: ${fuente}`;
}

function crearBotonExcel(informe) {
  const error = crear('span', { class: 'fallo', role: 'status' });
  const boton = crear('button', { type: 'button', class: 'boton', 'data-clave': 'excel', onclick: descargar }, 'Descargar Excel');

  async function descargar() {
    error.textContent = '';
    try {
      const { descargarExcel } = await import('./excel.js');
      await descargarExcel(informe);
    } catch (causa) {
      console.error(causa);
      error.textContent = 'No se ha podido crear el Excel. Recarga la página y prueba otra vez.';
    }
  }

  return crear('div', { class: 'excel' }, error, boton);
}

function resumirCifras({ noticias }) {
  const criticas = noticias.filter(({ importancia }) => importancia === 'critica').length;
  return `${contar(noticias.length, 'noticia', 'noticias')}, ${contar(criticas, 'crítica', 'críticas')}`;
}

function informeQueNoExiste(dia, ultimo) {
  const enlace = crear('a', { class: 'boton boton-lleno', href: rutaDelInforme(ultimo) }, `Ver el último, del ${fechaLarga(ultimo)}`);
  return {
    titulo: `Sin informe del ${fechaLarga(dia)}`,
    nodo: crearSenal('Sin emisión', `No hay informe del ${fechaLarga(dia)}.`, enlace),
    pestanas: () => ({ actual: null, resumen: '' }),
  };
}

function sinInformes() {
  const enlace = crear('a', { class: 'boton boton-lleno', href: '#/directo' }, 'Ver los titulares en directo');
  return { titulo: 'Sin informes', nodo: crearSenal('Sin emisión', 'Todavía no hay ningún informe. El primero sale a las 00:00.', enlace) };
}
