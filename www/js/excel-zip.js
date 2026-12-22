// Un .xlsx es un ZIP con varios XML dentro. Este ZIP va sin comprimir: así no hace falta ninguna librería.

const TABLA_CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  let valor = n;
  for (let i = 0; i < 8; i++) valor = valor & 1 ? 0xedb88320 ^ (valor >>> 1) : valor >>> 1;
  return valor;
});

/** La suma de comprobación que lleva cada archivo de un ZIP para saber si está entero. */
export function crc32(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = TABLA_CRC[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

const VERSION = 20;
const NOMBRES_EN_UTF8 = 0x0800;
const SIN_COMPRIMIR = 0;
// El formato obliga a poner fecha y no acepta el cero: 1 de enero de 1980, la primera posible.
const HORA = 0;
const FECHA = 0x0021;

/** archivos: { 'xl/workbook.xml': '<workbook…' }. Devuelve los bytes del ZIP. */
export function crearZip(archivos) {
  const codificador = new TextEncoder();
  const partes = [];
  const indice = [];
  let posicion = 0;

  for (const [ruta, texto] of Object.entries(archivos)) {
    const nombre = codificador.encode(ruta);
    const contenido = codificador.encode(texto);
    const ficha = [
      [2, VERSION], [2, NOMBRES_EN_UTF8], [2, SIN_COMPRIMIR], [2, HORA], [2, FECHA],
      [4, crc32(contenido)], [4, contenido.length], [4, contenido.length], [2, nombre.length], [2, 0],
    ];
    const cabecera = enBytes([4, 0x04034b50], ...ficha);
    partes.push(cabecera, nombre, contenido);
    // El índice del final repite la ficha y añade dónde empieza cada archivo.
    indice.push(enBytes([4, 0x02014b50], [2, VERSION], ...ficha, [2, 0], [2, 0], [2, 0], [4, 0], [4, posicion]), nombre);
    posicion += cabecera.length + nombre.length + contenido.length;
  }

  const cuantos = Object.keys(archivos).length;
  const final = enBytes([4, 0x06054b50], [2, 0], [2, 0], [2, cuantos], [2, cuantos], [4, medir(indice)], [4, posicion], [2, 0]);
  return juntar([...partes, ...indice, final]);
}

/** Números de 2 o 4 bytes, con el byte menos importante delante, como manda el formato. */
function enBytes(...campos) {
  const vista = new DataView(new ArrayBuffer(campos.reduce((total, [bytes]) => total + bytes, 0)));
  let posicion = 0;
  for (const [bytes, valor] of campos) {
    if (bytes === 2) vista.setUint16(posicion, valor, true);
    else vista.setUint32(posicion, valor, true);
    posicion += bytes;
  }
  return new Uint8Array(vista.buffer);
}

const medir = (trozos) => trozos.reduce((total, trozo) => total + trozo.length, 0);

function juntar(trozos) {
  const todo = new Uint8Array(medir(trozos));
  let posicion = 0;
  for (const trozo of trozos) {
    todo.set(trozo, posicion);
    posicion += trozo.length;
  }
  return todo;
}
