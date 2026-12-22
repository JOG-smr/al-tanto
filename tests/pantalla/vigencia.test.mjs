import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosActivos, cuandoFueElAviso, estadoDelPlazo, horasDesde, plazosAbiertos } from '../../www/js/vigencia.js';

const ahora = new Date('2026-12-22T14:00:00+01:00');
const aviso = (id, fecha, hasta) => ({ id, fecha, hasta });

test('solo salen los avisos que valen ahora, el más nuevo primero', () => {
  const avisos = [
    aviso('viejo', '2026-12-22T09:00:00+01:00', '2026-12-22T23:59:00+01:00'),
    aviso('nuevo', '2026-12-22T13:45:00+01:00', '2026-12-23T23:59:00+01:00'),
    aviso('terminado', '2026-12-21T09:00:00+01:00', '2026-12-22T13:59:00+01:00'),
    aviso('futuro', '2026-12-22T18:00:00+01:00', '2026-12-23T23:59:00+01:00'),
  ];
  assert.deepEqual(avisosActivos(avisos, ahora).map(({ id }) => id), ['nuevo', 'viejo']);
});

test('un aviso deja de estar activo justo cuando termina', () => {
  const avisos = [aviso('a', '2026-12-22T13:00:00+01:00', '2026-12-22T14:00:00+01:00')];
  assert.equal(avisosActivos(avisos, ahora).length, 0);
});

test('el aviso dice la hora y, si no es de hoy, también el día', () => {
  assert.equal(cuandoFueElAviso('2026-12-22T13:45:00+01:00', ahora), 'Aviso de las 13:45');
  assert.equal(cuandoFueElAviso('2026-12-22T01:05:00+01:00', ahora), 'Aviso de la 01:05');
  assert.equal(cuandoFueElAviso('2026-12-21T13:45:00+01:00', ahora), 'Aviso del 21/12, 13:45');
});

test('el día del aviso se mira en Madrid, no en UTC', () => {
  const pasadaLaMedianoche = new Date('2026-12-23T00:10:00+01:00');
  assert.equal(cuandoFueElAviso('2026-12-22T23:30:00+01:00', pasadaLaMedianoche), 'Aviso del 22/12, 23:30');
});

test('los plazos caducados desaparecen y el más cercano va primero', () => {
  const plazos = [
    { id: 'dias', caduca: '2026-12-25T08:59:00+01:00' },
    { id: 'pasado', caduca: '2026-12-22T13:59:00+01:00' },
    { id: 'hoy', caduca: '2026-12-22' },
    { id: 'minutos', caduca: '2026-12-22T14:35:00+01:00' },
  ];
  assert.deepEqual(
    plazosAbiertos(plazos, ahora).map(({ id, queda }) => [id, queda]),
    [['minutos', '35 minutos'], ['hoy', '10 horas'], ['dias', '2 días']],
  );
});

test('un plazo de menos de 48 horas corre prisa, y uno pasado se dice', () => {
  assert.deepEqual(estadoDelPlazo('2026-12-24T13:59:00+01:00', ahora), { estado: 'pronto', texto: 'Hasta el 24/12 a las 13:59' });
  assert.deepEqual(estadoDelPlazo('2026-12-24T14:00:00+01:00', ahora), { estado: 'abierto', texto: 'Hasta el 24/12 a las 14:00' });
  assert.deepEqual(estadoDelPlazo('2026-12-21', ahora), { estado: 'terminado', texto: 'Terminó el 21/12' });
  assert.deepEqual(estadoDelPlazo('2026-12-22T14:00:00+01:00', ahora), { estado: 'terminado', texto: 'Terminó el 22/12 a las 14:00' });
});

test('una fecha sin hora vale hasta el final de ese día', () => {
  assert.equal(estadoDelPlazo('2026-12-22', new Date('2026-12-22T23:59:00+01:00')).estado, 'pronto');
  assert.equal(estadoDelPlazo('2026-12-22', new Date('2026-12-23T00:00:00+01:00')).estado, 'terminado');
});

test('horas desde la última actualización', () => {
  assert.equal(horasDesde('2026-12-22T12:59:00Z', ahora), 0);
  assert.equal(horasDesde('2026-12-22T09:30:00Z', ahora), 3);
});
