// Servidor local para probar la app: node scripts/servir.mjs [carpeta de datos] [puerto]
// Sirve www/ y, en /datos/, la carpeta indicada (por defecto, la del sitio ya construido).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = resolve(fileURLToPath(new URL('..', import.meta.url)));
const carpetaWeb = join(raiz, 'www');
const carpetaDatos = resolve(process.argv[2] ?? join(raiz, '_sitio', 'datos'));
const puerto = Number(process.argv[3] ?? 4173);

const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

function buscarArchivo(ruta) {
  const enDatos = ruta.startsWith('/datos/');
  const base = enDatos ? carpetaDatos : carpetaWeb;
  const relativa = enDatos ? ruta.slice('/datos/'.length) : ruta === '/' ? 'index.html' : ruta.slice(1);
  const archivo = normalize(join(base, relativa));
  // Evita que una dirección con ../ salga de la carpeta.
  return archivo.startsWith(base + sep) ? archivo : null;
}

createServer(async (peticion, respuesta) => {
  const ruta = decodeURIComponent(new URL(peticion.url, 'http://localhost').pathname);
  const archivo = buscarArchivo(ruta);
  try {
    const contenido = await readFile(archivo);
    respuesta.writeHead(200, {
      'Content-Type': tipos[extname(archivo)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    respuesta.end(contenido);
  } catch {
    respuesta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    respuesta.end('No encontrado');
  }
}).listen(puerto, '127.0.0.1', () => {
  console.log(`Al tanto en http://127.0.0.1:${puerto}  (datos: ${carpetaDatos})`);
});
