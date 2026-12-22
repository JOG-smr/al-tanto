// Las gráficas de la vista de precios, dibujadas en SVG y sin librerías.
// Se dibujan a su tamaño real y se rehacen si cambia el ancho: el texto nunca se deforma.
import { crearSvg } from './dom.js';
import { fechaCorta, fechaLarga } from './fechas.js';
import { numero } from './precios-formato.js';
import { diasEntre } from './precios-calculos.js';
import { crearLienzo } from './graficas-lienzo.js';
import {
  colocarRotulo, decimalesDeLasMarcas, dominioDeBarras, dominioDeLinea, escala, marcasDeFechas, marcasRedondas, masCercana, trozosSeguidos,
} from './graficas-escala.js';

const LETRA = 13;
const RENGLON = 16;

/**
 * Barras de valores que se pueden recorrer.
 * barras: [{ etiqueta: '14', donde: 'De 14 a 15 h', valor: 0.1125 | null, pasada: false }]
 * rotulos: [{ posicion, texto }], lo que se señala con palabras encima de su barra
 * actual: posición que lleva "Ahora" debajo, o -1
 * tramo: { inicio, fin } que se resalta con un fondo, o null
 */
export function graficaDeBarras({ clave, etiqueta, descripcion, barras, rotulos, actual, tramo, inicial, formatear }) {
  return crearLienzo({
    clave, etiqueta, descripcion, inicial,
    total: barras.length,
    leer: (i) => ({ donde: barras[i].donde, valor: barras[i].valor === null ? 'Sin dato' : formatear(barras[i].valor) }),
    dibujar: (ancho) => dibujarBarras(ancho, { barras, rotulos, actual, tramo, formatear }),
  });
}

function dibujarBarras(ancho, { barras, rotulos, actual, tramo, formatear }) {
  const altoDeRotulo = RENGLON * 2;
  const alto = ancho < 480 ? 232 : 272;
  const caja = { izquierda: 46, derecha: ancho, arriba: altoDeRotulo + 10, abajo: alto - 44 };
  const valores = barras.map((barra) => barra.valor ?? 0);
  const dominio = dominioDeBarras(valores);
  const y = escala(dominio, [caja.abajo, caja.arriba]);
  const paso = (caja.derecha - caja.izquierda) / barras.length;
  const grosor = Math.min(24, paso - 2);
  const centro = (i) => caja.izquierda + paso * (i + 0.5);

  const cuerpos = barras.map((barra, i) => {
    const cima = Math.min(y(valores[i]), y(0));
    return { x: centro(i) - grosor / 2, ancho: grosor, y: cima, alto: Math.abs(y(valores[i]) - y(0)) };
  });
  const rects = cuerpos.map((cuerpo, i) => crearSvg('rect', {
    class: barras[i].pasada ? 'grafica-barra es-pasada' : 'grafica-barra',
    x: cuerpo.x, y: cuerpo.y, width: cuerpo.ancho,
    // Una hora gratis deja una raya fina en vez de desaparecer.
    height: barras[i].valor === null ? 0 : Math.max(1.5, cuerpo.alto),
  }));

  const svg = crearSvg('svg', { class: 'grafica-dibujo', width: ancho, height: alto, viewBox: `0 0 ${ancho} ${alto}` },
    tramo && crearSvg('rect', {
      class: 'grafica-tramo', x: centro(tramo.inicio) - paso / 2, width: paso * (tramo.fin - tramo.inicio + 1),
      y: caja.arriba, height: caja.abajo - caja.arriba + 28,
    }),
    ejeVertical(marcasRedondas(dominio), y, caja, '€'),
    rects,
    crearSvg('line', { class: 'grafica-base', x1: caja.izquierda, x2: caja.derecha, y1: y(0), y2: y(0) }),
    dibujarRotulos(rotulos, cuerpos, { barras, formatear, alto: altoDeRotulo, limites: [caja.izquierda, ancho] }),
    ejeDeHoras(barras, actual, { centro, paso, y: caja.abajo, ancho }),
  );
  return {
    svg,
    marcar: (elegida) => rects.forEach((rect, i) => rect.classList.toggle('es-elegida', i === elegida)),
    cualEstaEn: (x) => Math.min(barras.length - 1, Math.max(0, Math.floor((x - caja.izquierda) / paso))),
  };
}

function dibujarRotulos(rotulos, cuerpos, { barras, formatear, alto, limites }) {
  const puestos = [];
  // Primero el de la barra más alta: tiene menos sitio donde elegir.
  return [...rotulos].sort((a, b) => cuerpos[a.posicion].y - cuerpos[b.posicion].y).map(({ posicion, texto }) => {
    const barra = cuerpos[posicion];
    const valor = formatear(barras[posicion].valor);
    const ancho = Math.max(texto.length, valor.length) * LETRA * 0.54;
    const sitio = colocarRotulo({ barra, barras: cuerpos, puestos, ancho, alto, limites });
    puestos.push(sitio);
    const pie = sitio.y + alto;
    const centro = barra.x + barra.ancho / 2;
    // El texto se pega al lado por el que toca su barra.
    const anclaje = Math.abs(sitio.x + ancho / 2 - centro) < 1 ? 'middle' : centro > sitio.x + ancho / 2 ? 'end' : 'start';
    const x = { start: sitio.x, middle: sitio.x + ancho / 2, end: sitio.x + ancho }[anclaje];
    return crearSvg('g', { class: 'grafica-rotulo', 'text-anchor': anclaje },
      barra.y - pie > 16 && crearSvg('line', { x1: centro, x2: centro, y1: pie + 1, y2: barra.y - 3 }),
      crearSvg('text', { class: 'grafica-nombre', x, y: sitio.y + RENGLON - 4 }, texto),
      crearSvg('text', { x, y: sitio.y + RENGLON * 2 - 4 }, valor));
  });
}

function ejeDeHoras(barras, actual, { centro, paso, y, ancho }) {
  const cadaCuantas = [1, 2, 3, 4, 6].find((cuantas) => cuantas * paso >= 21) ?? 6;
  const renglon = y + 19;
  const etiquetas = barras.map((barra, i) => {
    const pisaLaActual = actual >= 0 && i !== actual && Math.abs(i - actual) * paso < 24;
    if (i !== actual && (i % cadaCuantas !== 0 || pisaLaActual)) return null;
    return crearSvg('text', { class: i === actual ? 'grafica-marca es-actual' : 'grafica-marca', x: centro(i), y: renglon, 'text-anchor': 'middle' }, barra.etiqueta);
  });
  if (actual < 0) return etiquetas;
  const x = Math.min(Math.max(centro(actual), 20), ancho - 20);
  return [
    crearSvg('rect', { class: 'grafica-actual', x: centro(actual) - 11, y: y + 5, width: 22, height: 19, rx: 2 }),
    ...etiquetas,
    crearSvg('text', { class: 'grafica-nombre', x, y: renglon + 21, 'text-anchor': 'middle' }, 'Ahora'),
  ];
}

/** Línea de un precio a lo largo de los días. puntos: [['2026-12-22', 1.433]], al menos dos. */
export function graficaDeLinea({ clave, etiqueta, descripcion, puntos, unidad, formatear }) {
  return crearLienzo({
    clave, etiqueta, descripcion,
    total: puntos.length,
    inicial: puntos.length - 1,
    leer: (i) => ({ donde: fechaLarga(puntos[i][0]), valor: formatear(puntos[i][1]) }),
    dibujar: (ancho) => dibujarLinea(ancho, puntos, unidad),
  });
}

function dibujarLinea(ancho, puntos, unidad) {
  const alto = ancho < 480 ? 220 : 280;
  const dominio = dominioDeLinea(puntos.map(([, valor]) => valor));
  const marcas = marcasRedondas(dominio);
  const textos = marcas.map((marca) => numero(marca, decimalesDeLasMarcas(marcas)));
  const caja = { izquierda: Math.max(...textos.map((texto) => texto.length)) * LETRA * 0.56 + 24, derecha: ancho - 8, arriba: 10, abajo: alto - 30 };
  const y = escala(dominio, [caja.abajo, caja.arriba]);
  const primerDia = puntos[0][0];
  const ultimoDia = puntos.at(-1)[0];
  const x = escala([0, diasEntre(primerDia, ultimoDia)], [caja.izquierda + 8, caja.derecha]);
  const sitioDe = (dia) => x(diasEntre(primerDia, dia));
  const posiciones = puntos.map(([dia]) => sitioDe(dia));

  const guia = crearSvg('line', { class: 'grafica-guia', y1: caja.arriba, y2: caja.abajo });
  const punto = crearSvg('circle', { class: 'grafica-punto', r: 5 });
  // Con pocos datos se ve cada uno; con muchos, los puntos taparían la línea.
  const sueltos = puntos.length <= 31 && ancho / puntos.length > 20
    ? puntos.map(([, valor], i) => crearSvg('circle', { class: 'grafica-dato', cx: posiciones[i], cy: y(valor), r: 3 }))
    : [];

  const svg = crearSvg('svg', { class: 'grafica-dibujo', width: ancho, height: alto, viewBox: `0 0 ${ancho} ${alto}` },
    ejeVertical(marcas, y, caja, unidad.split('/')[0]),
    ejeDeFechas(primerDia, ultimoDia, sitioDe, ancho, caja.abajo),
    guia,
    crearSvg('path', { class: 'grafica-linea', d: camino(puntos, sitioDe, y) }),
    sueltos,
    punto,
  );
  return {
    svg,
    marcar(i) {
      guia.setAttribute('x1', posiciones[i]);
      guia.setAttribute('x2', posiciones[i]);
      punto.setAttribute('cx', posiciones[i]);
      punto.setAttribute('cy', y(puntos[i][1]));
    },
    cualEstaEn: (sitio) => masCercana(posiciones, sitio),
  };
}

function camino(puntos, x, y) {
  return trozosSeguidos(puntos)
    .map((trozo) => trozo.map(([dia, valor]) => `${x(dia).toFixed(1)} ${y(valor).toFixed(1)}`))
    // Un dato suelto entre dos huecos se repite para que quede un punto a la vista.
    .map((trozo) => `M${(trozo.length > 1 ? trozo : [trozo[0], trozo[0]]).join('L')}`)
    .join('');
}

function ejeVertical(marcas, y, caja, moneda) {
  const decimales = decimalesDeLasMarcas(marcas);
  return marcas.map((marca) => [
    crearSvg('line', { class: 'grafica-raya', x1: caja.izquierda, x2: caja.derecha, y1: y(marca), y2: y(marca) }),
    crearSvg('text', { class: 'grafica-marca', x: caja.izquierda - 8, y: y(marca) + 4, 'text-anchor': 'end' }, `${numero(marca, marca === 0 ? 0 : decimales)} ${moneda}`),
  ]).flat();
}

function ejeDeFechas(primerDia, ultimoDia, sitioDe, ancho, y) {
  const conAno = primerDia.slice(0, 4) !== ultimoDia.slice(0, 4);
  const marcas = marcasDeFechas(primerDia, ultimoDia, Math.max(2, Math.floor(ancho / (conAno ? 110 : 75))));
  return marcas.map((dia, i) => [
    crearSvg('line', { class: 'grafica-raya', x1: sitioDe(dia), x2: sitioDe(dia), y1: y, y2: y + 5 }),
    crearSvg('text', {
      class: 'grafica-marca', x: i === marcas.length - 1 ? ancho : sitioDe(dia), y: y + 21,
      // La última fecha está pegada al borde: hacia la izquierda cabe entera.
      'text-anchor': i === marcas.length - 1 ? 'end' : 'middle',
    }, conAno ? fechaLarga(dia) : fechaCorta(dia)),
  ]).flat();
}

/** La evolución en pequeño, para una celda de la tabla. Necesita al menos dos puntos. */
export function minigrafica(puntos, descripcion) {
  const [ancho, alto, margen] = [150, 38, 5];
  const y = escala(dominioDeLinea(puntos.map(([, valor]) => valor)), [alto - margen, margen]);
  const x = escala([0, diasEntre(puntos[0][0], puntos.at(-1)[0])], [margen, ancho - margen]);
  const sitioDe = (dia) => x(diasEntre(puntos[0][0], dia));
  const [ultimoDia, ultimoValor] = puntos.at(-1);
  return crearSvg('svg', { class: 'minigrafica', width: ancho, height: alto, viewBox: `0 0 ${ancho} ${alto}`, role: 'img', 'aria-label': descripcion },
    crearSvg('path', { class: 'grafica-linea', d: camino(puntos, sitioDe, y) }),
    crearSvg('circle', { class: 'grafica-punto', cx: sitioDe(ultimoDia), cy: y(ultimoValor), r: 3.5 }));
}
