// Vista de precios: lo que cuesta la luz ahora, hora a hora, y la tabla con todos los demás.
import { crear } from './dom.js';
import { leerLuz, leerPrecios } from './datos.js';
import { conservarSitio } from './posicion.js';
import { diasDeLuz } from './precios-calculos.js';
import { portadaDePrecios } from './precios-luz.js';
import { tablaDePrecios } from './precios-tabla.js';

// Lo que ha elegido la persona. Se guarda fuera de la vista para que siga igual al volver a pintarla.
const eleccion = { dia: 'hoy', abiertas: new Set() };

/** Rellena el contenedor con la vista completa. Lanza SinSenal si no puede leer precios.json. */
export async function pintarPrecios(contenedor) {
  const datos = await leerDatos();
  contenedor.replaceChildren(crearVista(datos));
}

/**
 * Vuelve a leer los datos y rehace la vista sin perder el botón elegido, las filas abiertas,
 * el foco ni el sitio. Si no puede leerlos lanza SinSenal y deja en pantalla lo que ya había.
 */
export async function actualizarPrecios(contenedor) {
  const datos = await leerDatos();
  conservarSitio(() => contenedor.replaceChildren(crearVista(datos)));
}

async function leerDatos() {
  // La luz por horas es un extra: si falta, se enseña el resto.
  const [precios, luz] = await Promise.all([leerPrecios(), leerLuz().catch(() => null)]);
  return { series: precios.series, luz };
}

function crearVista({ series, luz }) {
  const vista = crear('div', { class: 'precios' }, crearPortada(), tablaDePrecios(series, eleccion.abiertas));
  return vista;

  function crearPortada() {
    const ahora = new Date();
    const dias = diasDeLuz(luz, ahora);
    if (!dias[eleccion.dia]) eleccion.dia = dias.hoy || !dias.manana ? 'hoy' : 'manana';
    return portadaDePrecios({
      dias,
      elegido: eleccion.dia,
      fuente: series.find(({ id }) => id === 'luz'),
      ahora,
      alElegir(dia) {
        eleccion.dia = dia;
        conservarSitio(() => vista.firstChild.replaceWith(crearPortada()));
      },
    });
  }
}
