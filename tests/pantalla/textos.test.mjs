import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sinCortes } from '../../www/js/textos.js';

test('la cifra no se separa de su unidad', () => {
  assert.equal(sinCortes('Cuesta 16,99 $, antes 1.099 €.'), 'Cuesta 16,99\u00a0$, antes 1.099\u00a0€.');
  assert.equal(sinCortes('Sube al 2,75 % con rachas de 90 km/h'), 'Sube al 2,75\u00a0% con rachas de 90\u00a0km/h');
});

test('lo demás se queda igual', () => {
  assert.equal(sinCortes('El 22 de diciembre hay 3 kilos'), 'El 22 de diciembre hay 3 kilos');
  assert.equal(sinCortes('Tengo 2 kgs'), 'Tengo 2 kgs');
});
