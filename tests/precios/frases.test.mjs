import { test } from 'node:test';
import assert from 'node:assert/strict';
import { horasDeLuz } from '../../www/js/precios-calculos.js';
import { consejo, mejoresHoras } from '../../www/js/precios-frases.js';

// Barata de madrugada y cara al anochecer, como un día normal.
const precios = Array.from({ length: 24 }, (_, h) => (h >= 2 && h < 5 ? 0.05 : h >= 18 && h < 23 ? 0.35 : 0.2));
const hoy = { fecha: '2026-12-22', horas: horasDeLuz({ fecha: '2026-12-22', horas: precios.map((precio, hora) => ({ hora, precio })) }) };
const aLas = (hora) => {
  const dias = { hoy, manana: null };
  return consejo(mejoresHoras(dias, new Date(`2026-12-22T${hora}:30:00+01:00`)), dias).map((trozo) => trozo.fuerte ?? trozo).join('');
};

test('aconseja las tres horas seguidas más baratas', () => {
  assert.equal(aLas('01'), 'Las tres horas seguidas más baratas de hoy: de 2 a 5 h.');
});

test('si ya han pasado, dice la hora más barata de las que quedan', () => {
  assert.match(aLas('19'), /ya han pasado\. De lo que queda, la más barata es de 23 a 24 h\.$/);
});
