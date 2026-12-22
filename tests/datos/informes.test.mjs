import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { revisarAvisos, revisarInforme, revisarPrecios } from '../../scripts/lib/revisar.mjs';
import { canalDeAvisos, crearBusqueda, crearIndice, escapar } from '../../scripts/lib/indices.mjs';
import { FUENTES } from '../../scripts/fuentes.mjs';
import { LECTORES } from '../../scripts/lib/lectores/todos.mjs';
import { TEMAS } from '../../www/js/temas.js';

const noticia = (id, mas = {}) => ({
  id, tema: 'ofertas', titulo: `Noticia ${id}`, enlace: `https://ejemplo.es/${id}`, resumen: 'Qué ha pasado.', importancia: 'media',
  para_ti: 'Te afecta poco.', ya: null, fiabilidad: 'alta', tipo_fuente: 'periodico', fuente: 'Ejemplo', caduca: null, ...mas,
});
const informe = (fecha, noticias) => ({ fecha, generado: `${fecha}T23:50:00+01:00`, completo: true, resumen: 'Un día normal.', noticias });

test('un informe correcto no tiene problemas', () => {
  assert.deepEqual(revisarInforme(informe('2026-12-22', [noticia('a'), noticia('b', { tema: 'ia', ya: 'si' })]), '2026-12-22.json'), []);
});

test('avisa de cada fallo de un informe', () => {
  const problemas = (cambios, archivo = '2026-12-22.json') => revisarInforme(informe('2026-12-22', cambios), archivo).join('\n');
  assert.match(problemas([noticia('a')], '2026-12-21.json'), /el archivo se llama/);
  assert.match(problemas([noticia('a', { tema: 'ia' }), noticia('b')]), /fuera de sitio/);
  assert.match(problemas([noticia('a'), noticia('a')]), /repetido/);
  assert.match(problemas([noticia('a', { enlace: 'http://ejemplo.es' })]), /https/);
  assert.match(problemas([noticia('a', { resumen: 'Con <b>negrita</b>' })]), /HTML/);
  assert.match(problemas([noticia('a', { titulo: 'x'.repeat(96) })]), /máximo es 95/);
  assert.match(problemas([noticia('a', { importancia: 'enorme' })]), /tiene que ser uno de estos/);
  assert.match(problemas([noticia('a', { caduca: '2026-02-30' })]), /caduca/);
  assert.match(problemas([noticia('a', { nota: 'x' })]), /sobra "nota"/);
  assert.match(problemas([]), /ninguna noticia/);
});

test('revisa los avisos y los precios', () => {
  const aviso = {
    id: 'a', fecha: '2026-12-22T12:00:00+01:00', hasta: '2026-12-22T10:00:00+01:00', titulo: 'Aviso', texto: 'Texto.',
    que_hacer: 'Nada.', fiabilidad: 'oficial', fuente: 'AEMET', enlace: 'https://www.aemet.es/',
  };
  assert.match(revisarAvisos({ avisos: [aviso] }).join(), /posterior/);
  const serie = { id: 'euro', nombre: 'Euro', unidad: '$', decimales: 4, fuente: 'BCE', enlace: 'https://www.ecb.europa.eu/', nota: null };
  assert.deepEqual(revisarPrecios({ series: [{ ...serie, puntos: [['2026-12-21', 1.07], ['2026-12-22', 1.08]] }] }), []);
  assert.match(revisarPrecios({ series: [{ ...serie, puntos: [['2026-12-22', 1.07], ['2026-12-21', 1.08]] }] }).join(), /desordenado/);
});

test('el índice cuenta por temas y solo guarda los plazos abiertos', () => {
  const ahora = new Date('2026-12-22T12:00:00+01:00');
  const mismoEnlace = 'https://ejemplo.es/ayuda';
  const { dias, plazos } = crearIndice([
    informe('2026-12-22', [noticia('a', { caduca: '2026-12-25' }), noticia('b', { caduca: '2026-12-22T09:00:00+01:00' }), noticia('c', { importancia: 'critica', tema: 'ia' })]),
    informe('2026-12-21', [noticia('d', { caduca: '2026-12-23', enlace: mismoEnlace }), noticia('e', { caduca: '2026-12-22' })]),
  ], ahora);
  assert.deepEqual(dias[0].temas, { ofertas: 2, ia: 1 });
  assert.equal(dias[0].criticas, 1);
  assert.deepEqual(plazos.map(({ id }) => id), ['e', 'd', 'a']);
});

test('el buscador recibe un trozo corto de cada noticia', () => {
  const [entrada] = crearBusqueda([informe('2026-12-22', [noticia('a', { resumen: 'palabra '.repeat(80) })])]);
  assert.ok(entrada.texto.length <= 200);
  assert.equal(entrada.dia, '2026-12-22');
});

test('los canales RSS no se rompen con signos raros', () => {
  assert.equal(escapar('<a & "b">'), '&lt;a &amp; &quot;b&quot;&gt;');
  const xml = canalDeAvisos([{ id: 'a', fecha: '2026-12-22T12:00:00+01:00', titulo: 'I+D & <más>', texto: 'T', que_hacer: 'Q', enlace: 'https://ejemplo.es/?a=1&b=2' }], new Date());
  assert.match(xml, /I\+D &amp; &lt;más&gt;/);
  assert.match(xml, /a=1&amp;b=2/);
});

test('cada fuente tiene su lector, su tema y un nombre único', () => {
  const temas = new Set(TEMAS.map(({ id }) => id));
  assert.equal(new Set(FUENTES.map(({ id }) => id)).size, FUENTES.length);
  for (const { id, lector, tema, web } of FUENTES) {
    assert.ok(LECTORES[lector], id);
    assert.ok(tema === null || temas.has(tema), id);
    assert.match(web, /^https:/, id);
  }
});

test('la hoja de estilos tiene un color para cada tema', async () => {
  const css = await readFile(new URL('../../www/estilos.css', import.meta.url), 'utf8');
  for (const { id } of TEMAS) assert.match(css, new RegExp(`--${id}:`), id);
});
