import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const WWW = new URL('../../www/', import.meta.url);

test('sin conexión están todos los módulos, ni uno más ni uno menos', async () => {
  const codigo = await readFile(new URL('sw.js', WWW), 'utf8');
  const lista = /const MODULOS = \[([\s\S]*?)\];/.exec(codigo)[1];
  const guardados = [...lista.matchAll(/'([\w-]+)'/g)].map(([, nombre]) => `${nombre}.js`).sort();
  assert.deepEqual(guardados, (await readdir(new URL('js/', WWW))).sort());
});
