// La parte de arriba de la vista: lo que cuesta la luz ahora y las barras de cada hora.
import { crear, enlaceExterno } from './dom.js';
import { fechaLarga } from './fechas.js';
import { conUnidad } from './precios-formato.js';
import { posicionDeAhora, resumenDelDia } from './precios-calculos.js';
import { consejo, enMayuscula, euros, fraseDeLaHora, intervalo, mejoresHoras } from './precios-frases.js';
import { graficaDeBarras } from './graficas.js';
import { tablaDeDatos } from './graficas-datos.js';

const NOMBRES = { hoy: 'hoy', manana: 'mañana' };

/**
 * dias: { hoy, manana }, cada uno { fecha, horas } o null.
 * elegido: 'hoy' o 'manana'. alElegir(dia): se ha pulsado uno de los dos botones.
 */
export function portadaDePrecios({ dias, elegido, fuente, ahora, alElegir }) {
  const mejores = mejoresHoras(dias, ahora);
  const hayLuz = dias[elegido] !== null;
  return crear('section', { class: 'precios-portada' },
    crear('div', { class: 'precios-ahora' }, luzAhora(dias.hoy, ahora), consejoDestacado(mejores, dias)),
    crear('section', { class: 'precios-luz', 'aria-labelledby': 'precios-luz-nombre' },
      crear('div', { class: 'precios-luz-cabecera' },
        crear('h2', { id: 'precios-luz-nombre' }, 'Luz por horas'),
        dias.hoy && dias.manana && botonesDeDia(elegido, alElegir)),
      hayLuz ? luzDelDia(NOMBRES[elegido], dias[elegido], elegido === 'hoy' ? mejores.deHoy : mejores.deManana, ahora) : avisoSinLuz(),
      hayLuz && pieDeLuz(dias, fuente)));
}

function luzAhora(hoy, ahora) {
  const posicion = hoy ? posicionDeAhora(hoy.horas, ahora) : -1;
  const precio = hoy?.horas[posicion]?.precio ?? null;
  if (precio === null) {
    return [
      titulo('Precios'),
      crear('p', { class: 'entradilla' }, 'Cómo van la luz, la gasolina, el euro, la memoria RAM y los metales. Solo datos publicados, sin previsiones.'),
    ];
  }
  return [
    titulo(euros(precio)),
    crear('p', { class: 'entradilla' },
      `por kWh cuesta la luz ahora mismo, ${intervalo(hoy.horas, posicion)}. ${fraseDeLaHora(hoy.horas, posicion)}`),
  ];
}

const titulo = (texto) => crear('h1', { tabindex: '-1', 'data-clave': 'precios-titulo' }, texto);

function consejoDestacado(mejores, dias) {
  const trozos = consejo(mejores, dias);
  return trozos.length > 0 && crear('p', { class: 'precios-consejo' },
    trozos.map((trozo) => (trozo.fuerte ? crear('strong', {}, trozo.fuerte) : trozo)));
}

function luzDelDia(nombre, { fecha, horas }, tramo, ahora) {
  const { barata, cara, media } = resumenDelDia(horas);
  const actual = posicionDeAhora(horas, ahora);
  const distintas = horas[barata].precio !== horas[cara].precio;
  const conPrecio = (i) => `${intervalo(horas, i)}: ${euros(horas[i].precio)}`;
  return [
    graficaDeBarras({
      clave: 'precios-luz',
      etiqueta: `Hora de ${nombre}`,
      descripcion: `Precio de la luz de ${nombre}, ${fechaLarga(fecha)}, hora a hora. `
        + (distintas ? `La más barata, ${conPrecio(barata)}. La más cara, ${conPrecio(cara)}. ` : '')
        + `Media del día: ${euros(media)}.`,
      barras: horas.map(({ hora, precio }, i) => ({
        etiqueta: String(hora),
        donde: i === actual ? `Ahora, ${intervalo(horas, i)}` : enMayuscula(intervalo(horas, i)),
        valor: precio,
        pasada: i < actual,
      })),
      rotulos: distintas ? [{ posicion: barata, texto: 'La más barata' }, { posicion: cara, texto: 'La más cara' }] : [],
      actual,
      tramo,
      inicial: actual >= 0 ? actual : barata,
      formatear: euros,
    }),
    tablaDeDatos({
      clave: 'precios-luz-datos',
      nombre: `Precio de la luz de ${nombre} por horas`,
      columnas: ['Hora', 'Precio por kWh'],
      filas: horas.map(({ precio }, i) => [enMayuscula(intervalo(horas, i)), precio === null ? 'Sin dato' : euros(precio)]),
    }),
  ];
}

function botonesDeDia(elegido, alElegir) {
  const boton = (dia) => crear('button', {
    type: 'button', class: 'boton', 'data-clave': `precios-dia-${dia}`, 'aria-pressed': String(dia === elegido), onclick: () => alElegir(dia),
  }, enMayuscula(NOMBRES[dia]));
  return crear('div', { class: 'precios-dias', role: 'group', 'aria-label': 'Día' }, boton('hoy'), boton('manana'));
}

function pieDeLuz(dias, fuente) {
  return crear('p', { class: 'nota' },
    'Con fondo gris, las tres horas seguidas más baratas. Es la tarifa regulada (PVPC): si tu contrato es del mercado libre, pagas otro precio. Fuente: ',
    enlaceExterno(fuente?.enlace, { 'data-clave': 'precios-luz-fuente' }, fuente?.fuente ?? 'Red Eléctrica'), '.',
    !dias.manana && ' Los precios de mañana salen hacia las 20:30.');
}

function avisoSinLuz() {
  return crear('p', { class: 'nota' }, 'Ahora mismo no hay precios de la luz por horas. Se vuelve a intentar cada pocos minutos.');
}
