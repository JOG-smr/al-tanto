import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { crearExcel, numeroDeDia } from '../../www/js/excel.js';
import { crc32 } from '../../www/js/excel-zip.js';
import { escaparXml } from '../../www/js/excel-hoja.js';

const carpeta = new URL('../../datos/informes/', import.meta.url);

test('la suma de comprobación es la del formato ZIP', () => {
  assert.equal(crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('las fechas son las de Excel', () => {
  assert.equal(numeroDeDia('2026-12-22'), 46378);
});

test('los textos no pueden romper el archivo', () => {
  assert.doesNotMatch(escaparXml('<a> & "b"\u0001'), /[<>\u0001]|&(?!amp;|lt;|gt;|quot;|apos;|#)/);
});

test('el último informe se convierte en un Excel con todas sus noticias', async () => {
  const ultimo = (await readdir(carpeta)).filter((nombre) => nombre.endsWith('.json')).sort().at(-1);
  const informe = JSON.parse(await readFile(new URL(ultimo, carpeta), 'utf8'));
  const bytes = Buffer.from(await crearExcel(informe).arrayBuffer());
  assert.equal(bytes.subarray(0, 2).toString(), 'PK');
  const contenido = bytes.toString('utf8');
  for (const { titulo } of informe.noticias) assert.ok(contenido.includes(escaparXml(titulo)), titulo);
});
