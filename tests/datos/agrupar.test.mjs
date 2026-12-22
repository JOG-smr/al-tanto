import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agrupar } from '../../scripts/lib/agrupar.mjs';
import { prepararTitulares, titularesRescatados } from '../../scripts/lib/preparar.mjs';

const titular = (titulo, medio, mas = {}) => ({
  titulo, medio, enlace: `https://${medio.toLowerCase()}.es/${encodeURIComponent(titulo)}`, tipo: 'periodico', tema: 'informatica',
  temaFijo: false, fecha: '2026-12-22T09:00:00Z', idioma: 'es', detalle: null, caduca: null, ...mas,
});

test('junta la misma noticia contada por varios medios', () => {
  const noticias = agrupar([
    titular('La DGT sufre un ciberataque que limita sus servicios', 'Uno'),
    titular('Un ciberataque a la DGT limita los servicios de Tráfico', 'Dos'),
    titular('Xbox Live se cae en toda Europa durante dos horas', 'Tres'),
  ]);
  assert.equal(noticias.length, 2);
  const dgt = noticias.find(({ titulo }) => titulo.includes('DGT'));
  assert.equal(dgt.tambien.length, 1);
});

test('no junta sucesos parecidos en sitios distintos', () => {
  const noticias = agrupar([
    titular('Muere un hombre de 40 años en un incendio en Alicante', 'Uno', { tema: 'sucesos' }),
    titular('Muere un hombre de 72 años en un incendio en Lugo', 'Dos', { tema: 'sucesos' }),
  ]);
  assert.equal(noticias.length, 2);
});

const ahora = new Date('2026-12-22T12:00:00Z');
const fuente = { nombre: 'Uno', web: 'https://uno.es/', tipo: 'periodico', tema: null, horas: 24, maximo: 40, idioma: 'es' };
const encontrado = (titulo, fecha) => ({ titulo, enlace: 'https://uno.es/a', categorias: [], fecha });

test('descarta lo viejo, lo que no tiene fecha y lo que viene del futuro', () => {
  const titulo = 'OpenAI presenta un modelo nuevo';
  const cuantos = (fecha) => prepararTitulares([encontrado(titulo, fecha)], fuente, ahora).length;
  assert.equal(cuantos('2026-12-22T08:00:00Z'), 1);
  assert.equal(cuantos('2026-12-20T08:00:00Z'), 0);
  assert.equal(cuantos('2026-12-25T08:00:00Z'), 0);
  assert.equal(cuantos(null), 0);
});

test('si un medio no responde se conservan sus titulares de hoy', () => {
  const anterior = { noticias: [
    { id: '1', ...titular('Reciente', 'Uno'), tambien: [] },
    { id: '2', ...titular('Vieja', 'Uno', { fecha: '2026-12-20T09:00:00Z' }), tambien: [] },
    { id: '3', ...titular('De otro medio', 'Dos'), tambien: [] },
  ] };
  assert.deepEqual(titularesRescatados(anterior, new Set(['Uno']), ahora).map(({ titulo }) => titulo), ['Reciente']);
  assert.deepEqual(titularesRescatados(null, new Set(['Uno']), ahora), []);
});
