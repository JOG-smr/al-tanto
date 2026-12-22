// Las matemáticas de las gráficas: pasar de valores a puntos de la pantalla. Sin nada de pantalla.
import { diasEntre } from './precios-calculos.js';
import { sumarDias } from './fechas.js';

/** Devuelve una función que coloca cada valor entre `desde` y `hasta`, en píxeles. */
export function escala([minimo, maximo], [desde, hasta]) {
  const paso = maximo === minimo ? 0 : (hasta - desde) / (maximo - minimo);
  return (valor) => desde + (valor - minimo) * paso;
}

/** Las barras se comparan por su altura, así que su eje siempre pasa por el cero. */
export function dominioDeBarras(valores) {
  const minimo = Math.min(0, ...valores);
  const maximo = Math.max(0, ...valores);
  return minimo === maximo ? [0, 1] : [minimo, maximo];
}

/** Las líneas enseñan el cambio: el eje se ajusta a los datos, con un poco de aire. */
export function dominioDeLinea(valores) {
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const aire = minimo === maximo ? Math.abs(minimo) * 0.05 || 1 : (maximo - minimo) * 0.1;
  // Un precio que nunca ha sido negativo no necesita un eje por debajo de cero.
  return [minimo >= 0 ? Math.max(0, minimo - aire) : minimo - aire, maximo + aire];
}

/** Números redondos para las marcas del eje: 0, 0,1, 0,2, 0,3. */
export function marcasRedondas([minimo, maximo], cuantas = 4) {
  const paso = pasoRedondo((maximo - minimo) / cuantas);
  const primera = Math.ceil(minimo / paso - 1e-9);
  const ultima = Math.floor(maximo / paso + 1e-9);
  // toPrecision quita restos como 0,30000000000000004.
  return Array.from({ length: ultima - primera + 1 }, (_, i) => Number(((primera + i) * paso).toPrecision(12)));
}

/** El paso de 1, 2 o 5 (o esos mismos por 10, 100, 0,1...) que más se acerca al pedido. */
function pasoRedondo(aproximado) {
  const potencia = 10 ** Math.floor(Math.log10(aproximado));
  const veces = aproximado / potencia;
  return (veces < 1.5 ? 1 : veces < 3.5 ? 2 : veces < 7.5 ? 5 : 10) * potencia;
}

/** Los decimales justos para que ninguna marca salga redondeada. */
export function decimalesDeLasMarcas(marcas) {
  return Math.max(0, ...marcas.map((marca) => (String(marca).split('.')[1] ?? '').length));
}

const SALTOS_DE_DIAS = [1, 2, 7, 14, 30, 61, 91, 182, 365, 730, 1826];

/** Fechas repartidas por el eje. Se cuentan hacia atrás para que el último día siempre salga. */
export function marcasDeFechas(primerDia, ultimoDia, maximo) {
  const total = diasEntre(primerDia, ultimoDia);
  const salto = SALTOS_DE_DIAS.find((dias) => Math.floor(total / dias) + 1 <= maximo) ?? SALTOS_DE_DIAS.at(-1);
  const marcas = [];
  for (let atras = 0; atras <= total; atras += salto) marcas.unshift(sumarDias(ultimoDia, -atras));
  return marcas;
}

/** Corta la línea donde faltan muchos días, para no inventar lo que pasó en medio. */
export function trozosSeguidos(puntos, diasDeHueco = 10) {
  const trozos = [];
  puntos.forEach((punto, i) => {
    if (i === 0 || diasEntre(puntos[i - 1][0], punto[0]) > diasDeHueco) trozos.push([]);
    trozos.at(-1).push(punto);
  });
  return trozos;
}

/** La posición de la lista que queda más cerca de un punto de la pantalla. */
export function masCercana(posiciones, x) {
  return posiciones.reduce((mejor, posicion, i) => (Math.abs(posicion - x) < Math.abs(posiciones[mejor] - x) ? i : mejor), 0);
}

/**
 * Busca sitio para un rótulo encima de su barra sin pisar las barras vecinas ni otros rótulos.
 * Prueba a centrarlo, a empezarlo en la barra y a terminarlo en ella, y se queda con lo más bajo.
 * `barras`: [{ x, ancho, y }]. `puestos`: rótulos ya colocados. Devuelve { x, y, ancho, alto }.
 */
export function colocarRotulo({ barra, barras, puestos, ancho, alto, limites: [izquierda, derecha], aire = 6 }) {
  const centro = barra.x + barra.ancho / 2;
  const candidatos = [centro - ancho / 2, barra.x, barra.x + barra.ancho - ancho]
    .map((x) => Math.min(Math.max(x, izquierda), derecha - ancho))
    .map((x) => ({ x, ancho, alto, y: sitioLibre(x) }));
  return candidatos.reduce((a, b) => (b.y > a.y ? b : a));

  function sitioLibre(x) {
    const tapadas = barras.filter((otra) => otra.x < x + ancho && otra.x + otra.ancho > x);
    let y = Math.min(barra.y, ...tapadas.map((otra) => otra.y)) - aire - alto;
    // De abajo arriba, para que saltar uno no deje el rótulo encima del siguiente.
    for (const puesto of [...puestos].sort((a, b) => b.y - a.y)) {
      const seCruzan = puesto.x < x + ancho + aire && puesto.x + puesto.ancho + aire > x;
      if (seCruzan && y < puesto.y + puesto.alto && y + alto > puesto.y) y = puesto.y - alto - aire;
    }
    return y;
  }
}
