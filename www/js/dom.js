// Crear elementos sin innerHTML: los datos vienen de fuera y siempre entran como texto.

/**
 * crear('a', { class: 'titulo', href, estilo: { '--c': 'red' }, onclick }, 'texto', otroNodo)
 * Los atributos con null, undefined o false no se ponen. Los hijos vacíos se saltan.
 */
export function crear(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  ponerAtributos(nodo, atributos);
  nodo.append(...hijos.flat().filter((hijo) => hijo != null && hijo !== false && hijo !== ''));
  return nodo;
}

const SVG = 'http://www.w3.org/2000/svg';

export function crearSvg(etiqueta, atributos = {}, ...hijos) {
  const nodo = document.createElementNS(SVG, etiqueta);
  ponerAtributos(nodo, atributos);
  nodo.append(...hijos.flat().filter((hijo) => hijo != null && hijo !== false));
  return nodo;
}

function ponerAtributos(nodo, atributos) {
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor == null || valor === false) continue;
    if (nombre === 'estilo') {
      for (const [propiedad, v] of Object.entries(valor)) nodo.style.setProperty(propiedad, v);
    } else if (nombre.startsWith('on')) {
      nodo.addEventListener(nombre.slice(2), valor);
    } else {
      nodo.setAttribute(nombre, valor === true ? '' : valor);
    }
  }
}

/** Devuelve la dirección solo si es https; si no, null. Corta enlaces como javascript: */
export function enlaceSeguro(direccion) {
  try {
    const url = new URL(direccion);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/** Enlace a una web externa. Si la dirección no es segura, devuelve el texto sin enlace. */
export function enlaceExterno(direccion, atributos = {}, ...hijos) {
  const href = enlaceSeguro(direccion);
  if (!href) return crear('span', atributos, ...hijos);
  return crear('a', { ...atributos, href, target: '_blank', rel: 'noopener noreferrer' }, ...hijos);
}
