import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clasificar, debeDescartarse } from '../../scripts/lib/temas.mjs';

test('pone cada titular en su tema', () => {
  const casos = {
    'OpenAI presenta un modelo que se corrige solo': 'ia',
    'La DGT sufre un ciberataque y suspende trámites': 'informatica',
    'Ucrania lanza su primer misil balístico contra Rusia': 'geopolitica',
    'El Congreso convalida el decreto de vivienda': 'leyes',
    'El euríbor baja y abarata las hipotecas': 'economia',
    'El precio de la gasolina baja por tercera semana': 'precios',
    'Detenidos tres hombres por un atraco en Alicante': 'sucesos',
  };
  for (const [titulo, tema] of Object.entries(casos)) assert.equal(clasificar({ titulo }), tema, titulo);
});

test('un titular sin pistas se queda fuera en vez de ir a un tema cualquiera', () => {
  assert.equal(clasificar({ titulo: 'La masía donde comen cuatrocientos buitres' }), null);
});

test('la violencia machista, sexual o contra menores no sale nunca', () => {
  for (const titulo of [
    'Detenido por matar a su mujer en Sevilla',
    'Nuevo caso de violencia de género en Madrid',
    'Condenado por agresión sexual a una joven',
    'Una mujer asesinada a manos de su expareja',
  ]) assert.equal(debeDescartarse({ titulo }), 'violencia', titulo);
});

test('otros sucesos y las guerras sí salen', () => {
  for (const titulo of [
    'Muere un hombre apuñalado en una pelea en Valencia',
    'Un bombardeo mata a tres mujeres en Gaza',
    'Denuncian la violación del alto el fuego en Líbano',
  ]) assert.equal(debeDescartarse({ titulo }), null, titulo);
});

test('sin deporte, sorteos diarios ni especulación', () => {
  assert.equal(debeDescartarse({ titulo: 'El Real Madrid ficha a un delantero' }), 'deportes');
  assert.equal(debeDescartarse({ titulo: 'Comprobar la Bonoloto de hoy, martes' }), 'loteria');
  assert.equal(debeDescartarse({ titulo: 'El bitcoin supera los 100.000 dólares' }), 'especulacion');
  assert.equal(debeDescartarse({ titulo: 'Las mejores acciones para 2027' }), 'especulacion');
});
