import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buscarNoticias, prepararIndice, simplificar } from '../../www/js/buscador.js';

const indice = prepararIndice([
  { dia: '2026-12-20', id: 'a', tema: 'leyes', titulo: 'Ayudas al alquiler', texto: 'La Generalitat abre el plazo.' },
  { dia: '2026-12-22', id: 'b', tema: 'informatica', titulo: 'La DGT sufre un ciberataque', texto: 'Cae la aplicación miDGT.' },
  { dia: '2026-12-22', id: 'c', tema: 'ofertas', titulo: 'Móvil de España a buen precio', texto: 'Con ayudas de la tienda.' },
]);
const ids = (consulta) => buscarNoticias(indice, consulta)?.dias.flatMap(({ noticias }) => noticias.map(({ id }) => id));

test('da igual escribir con tildes, con mayúsculas o con eñe', () => {
  assert.equal(simplificar('ÁÉÍÓÚ Ñandú pingüino'), 'aeiou nandu pinguino');
  assert.deepEqual(ids('MOVIL'), ['c']);
  assert.deepEqual(ids('espana'), ['c']);
  assert.deepEqual(ids('aplicacion'), ['b']);
});

test('tienen que estar todas las palabras, en cualquier orden', () => {
  assert.deepEqual(ids('alquiler ayudas'), ['a']);
  assert.deepEqual(ids('ayudas ciberataque'), []);
});

test('primero sale el día más nuevo', () => {
  const { total, dias } = buscarNoticias(indice, 'ayudas');
  assert.equal(total, 2);
  assert.deepEqual(dias.map(({ dia }) => dia), ['2026-12-22', '2026-12-20']);
});

test('con menos de dos letras no se busca', () => {
  assert.equal(buscarNoticias(indice, ''), null);
  assert.equal(buscarNoticias(indice, ' a '), null);
  assert.notEqual(buscarNoticias(indice, 'la'), null);
});

test('enseña 40 como mucho, pero cuenta todas', () => {
  const muchas = prepararIndice(Array.from({ length: 60 }, (_, i) => ({ dia: '2026-12-01', id: String(i), tema: 'ia', titulo: 'Claude', texto: '' })));
  const { total, dias } = buscarNoticias(muchas, 'claude');
  assert.equal(total, 60);
  assert.equal(dias[0].noticias.length, 40);
});
