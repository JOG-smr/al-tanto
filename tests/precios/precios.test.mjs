import { test } from 'node:test';
import assert from 'node:assert/strict';
import { horasDeLuz, mediaDelProducto, puntosDelEuro, unirPuntos } from '../../scripts/lib/precios.mjs';
import { cambioEnUnMes, horasDeLuz as ponerHoras, posicionDeAhora, resumenDelDia, tramoMasBarato } from '../../www/js/precios-calculos.js';

test('lee el cambio del euro y lo ordena por fecha', () => {
  const xml = `<Cube><Cube time="2026-12-22"><Cube currency="USD" rate="1.0712"/></Cube>
    <Cube time="2026-12-21"><Cube currency="USD" rate="1.07"/><Cube currency="JPY" rate="160"/></Cube></Cube>`;
  assert.deepEqual(puntosDelEuro(xml), [['2026-12-21', 1.07], ['2026-12-22', 1.0712]]);
});

test('pasa la luz de €/MWh a €/kWh y descarta días a medias', () => {
  const valores = Array.from({ length: 24 }, (_, h) => ({ datetime: `2026-12-22T${String(h).padStart(2, '0')}:00:00.000+01:00`, value: 100 + h }));
  const respuesta = (values) => ({ included: [{ type: 'PVPC', id: '1001', attributes: { values } }] });
  assert.deepEqual(horasDeLuz(respuesta(valores), '2026-12-22').horas[1], { hora: 1, precio: 0.101 });
  assert.equal(horasDeLuz(respuesta(valores.slice(0, 5)), '2026-12-22'), null);
  assert.equal(horasDeLuz({}, '2026-12-22'), null);
});

test('la media de la gasolina no cuenta los errores al teclear', () => {
  const gasolineras = [{ p: '1,400' }, { p: '1,500' }, { p: '14,99' }, { p: '' }];
  assert.equal(mediaDelProducto(gasolineras, 'p'), 1.45);
});

test('unir puntos respeta el historial y deja una entrada por día', () => {
  const precios = { series: [{ id: 'euro', puntos: [['2026-12-21', 1]] }, { id: 'cobre', puntos: [] }] };
  const nuevos = { euro: [['2026-12-22', 3], ['2026-12-21', 2]] };
  assert.deepEqual(unirPuntos(precios, nuevos).series[0].puntos, [['2026-12-21', 1], ['2026-12-22', 3]]);
  assert.deepEqual(unirPuntos(precios, nuevos, { reemplazar: true }).series[0].puntos, [['2026-12-21', 2], ['2026-12-22', 3]]);
  assert.deepEqual(precios.series[0].puntos, [['2026-12-21', 1]]);
});

const dia = (fecha, total) => ponerHoras({ fecha, horas: Array.from({ length: total }, (_, i) => ({ hora: i, precio: 0.2 - i / 1000 })) });

test('encuentra las horas más baratas', () => {
  const horas = dia('2026-12-22', 24);
  assert.equal(resumenDelDia(horas).barata, 23);
  assert.equal(tramoMasBarato(horas).inicio, 21);
  assert.equal(posicionDeAhora(horas, new Date('2026-12-22T14:30:00+01:00')), 14);
  assert.equal(posicionDeAhora(horas, new Date('2026-12-23T14:30:00+01:00')), -1);
});

test('los días de cambio de hora tienen 23 y 25 horas', () => {
  assert.equal(dia('2026-03-29', 23).length, 23);
  const otono = dia('2026-10-25', 25);
  assert.equal(otono.length, 25);
  assert.equal(otono.filter(({ repetida }) => repetida).length, 1);
});

test('el cambio en un mes busca el dato más cercano a 30 días', () => {
  const cambio = cambioEnUnMes([['2026-11-21', 100], ['2026-11-26', 50], ['2026-12-22', 110]]);
  assert.equal(cambio.desde, '2026-11-21');
  assert.equal(Math.round(cambio.porcentaje), 10);
  assert.equal(cambioEnUnMes([['2026-12-21', 1], ['2026-12-22', 1]]), null);
});
