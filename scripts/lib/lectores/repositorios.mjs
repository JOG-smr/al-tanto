// Repositorios nuevos con más estrellas en GitHub y modelos en tendencia en Hugging Face.
import { diaEnMadrid, sumarDias } from '../horas.mjs';
import { limpiarTexto, recortar } from '../texto.mjs';

const DIAS_COMO_NUEVO = 14;
const LARGO_MAXIMO = 150;
const enEspanol = new Intl.NumberFormat('es-ES', { useGrouping: 'always' });

// Las estrellas se compran, y con ellas se disfrazan programas que roban cuentas.
const SOSPECHOSO = /\b(crack(ed|s)?|keygen|cheats?|aimbot|wallhack|executor|robux|free nitro|account generator|uncensored|abliterated|nsfw|undress|deepnude|stealer|drainer|follower bot)\b/i;

/** `fuente.busqueda` es el texto de búsqueda de GitHub, como 'topic:mcp stars:>50'. */
export async function leerGitHub(fuente, { ahora, descargarJson, claveDeGitHub }) {
  const desde = sumarDias(diaEnMadrid(ahora), -DIAS_COMO_NUEVO);
  const consulta = encodeURIComponent(`created:>${desde} ${fuente.busqueda}`);
  const cabeceras = { Accept: 'application/vnd.github+json' };
  if (claveDeGitHub) cabeceras.Authorization = `Bearer ${claveDeGitHub}`;
  const { items } = await descargarJson(
    `https://api.github.com/search/repositories?q=${consulta}&sort=stars&order=desc&per_page=20`,
    { cabeceras },
  );
  return items
    .filter((repo) => !repo.archived && !repo.fork && !SOSPECHOSO.test(textoDe(repo)))
    .slice(0, fuente.maximo)
    .map((repo, puesto) => ({
      titulo: tituloDelRepo(repo),
      enlace: repo.html_url,
      // La fecha del último cambio dice si el proyecto sigue vivo; la de creación va en el detalle.
      fecha: repo.pushed_at,
      detalle: detalleDelRepo(repo),
      // El primero de cada lista vale más que el segundo de cualquier otra: así se alternan.
      relevancia: 1 / (puesto + 1),
    }));
}

function textoDe(repo) {
  return [repo.full_name.replace(/[-_/]/g, ' '), repo.description, ...(repo.topics ?? [])].join(' ');
}

function tituloDelRepo({ name, description }) {
  const explicacion = limpiarTexto(description).replace(/:[a-z0-9_+-]{2,30}:/g, '').replace(/\s+/g, ' ').trim();
  return recortar(explicacion ? `${name}: ${explicacion}` : `${name}, repositorio nuevo sin descripción`, LARGO_MAXIMO);
}

function detalleDelRepo({ stargazers_count: estrellas, language, license, created_at: creado }) {
  const [, mes, dia] = diaEnMadrid(creado).split('-');
  const partes = [`${enEspanol.format(estrellas)} estrellas`, language, licencia(license), `creado el ${dia}/${mes}`];
  return partes.filter(Boolean).join(', ');
}

function licencia(datos) {
  if (!datos) return 'sin licencia';
  return datos.spdx_id && datos.spdx_id !== 'NOASSERTION' ? `licencia ${datos.spdx_id}` : 'licencia propia';
}

const TAREAS = {
  'text-generation': 'para escribir y programar',
  'image-text-to-text': 'que entiende texto e imágenes',
  'any-to-any': 'que entiende texto, imagen y voz',
  'text-to-image': 'para crear imágenes',
  'image-to-image': 'para editar imágenes',
  'text-to-video': 'para crear vídeos',
  'image-to-video': 'para convertir imágenes en vídeo',
  'text-to-speech': 'para leer textos en voz alta',
  'automatic-speech-recognition': 'para transcribir voz',
  'text-to-audio': 'para crear sonido y música',
  'text-to-3d': 'para crear objetos en 3D',
  'image-to-3d': 'para crear objetos en 3D',
  'image-segmentation': 'para recortar imágenes',
  'object-detection': 'para reconocer objetos',
};

export async function leerModelosDeHuggingFace(fuente, { descargarJson }) {
  const modelos = await descargarJson(fuente.url);
  const vistos = new Set();
  return modelos
    .filter(({ id, tags = [] }) => {
      // El mismo modelo se publica en varios tamaños (GGUF, FP8…): vale con el primero.
      const base = id.split('/').at(-1).toLowerCase().replace(/[-_.](gguf|awq|gptq|fp8|fp16|bnb|mlx|4bit|8bit|int4|int8|nvfp4).*$/, '');
      if (vistos.has(base) || tags.includes('not-for-all-audiences') || SOSPECHOSO.test(id.replace(/[-_/]/g, ' '))) return false;
      vistos.add(base);
      return true;
    })
    .slice(0, fuente.maximo)
    .map(({ id, likes, downloads, pipeline_tag: tarea, tags = [] }, puesto) => {
      const [autor, nombre] = id.split('/');
      const permiso = tags.find((etiqueta) => etiqueta.startsWith('license:'))?.slice('license:'.length);
      return {
        titulo: [`${nombre}, modelo de IA de ${autor}`, TAREAS[tarea]].filter(Boolean).join(' '),
        enlace: `https://huggingface.co/${id}`,
        vigente: true,
        detalle: [`${enEspanol.format(likes)} me gusta`, `${enEspanol.format(downloads)} descargas`, permiso && `licencia ${permiso}`]
          .filter(Boolean).join(', '),
        relevancia: 1 / (puesto + 1),
      };
    });
}
