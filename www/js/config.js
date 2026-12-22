// De dónde se leen los datos.
// En GitHub Pages y en local están junto a la app. En cualquier otra web (por
// ejemplo, un portfolio) se leen de la copia que GitHub publica cada hora, así
// que basta con subir la carpeta www una vez.
const COPIA_PUBLICADA = 'https://jog-smr.github.io/al-tanto/';
const EN_LOCAL = ['localhost', '127.0.0.1'];

const datosJuntoALaApp =
  location.hostname.endsWith('.github.io') || EN_LOCAL.includes(location.hostname);

export const BASE_DATOS = new URL('datos/', datosJuntoALaApp ? document.baseURI : COPIA_PUBLICADA).href;
export const REPOSITORIO = 'https://github.com/JOG-smr/al-tanto';
export const MINUTOS_ENTRE_REVISIONES = 10;
