import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerRuta, rutaDelInforme } from '../../www/js/rutas.js';

const ultimo = { vista: 'informe', dia: null, id: null };

test('sin ruta se abre el último informe', () => {
  for (const hash of ['', '#', '#/', '#/informe', '#/informe/']) {
    assert.deepEqual(leerRuta(hash), ultimo, hash);
  }
});

test('un informe lleva su día y, si acaso, su noticia', () => {
  assert.deepEqual(leerRuta('#/informe/2026-12-22'), { vista: 'informe', dia: '2026-12-22', id: null });
  assert.deepEqual(leerRuta('#/informe/2026-12-22/la-dgt-cae'), { vista: 'informe', dia: '2026-12-22', id: 'la-dgt-cae' });
});

test('las demás vistas', () => {
  for (const vista of ['directo', 'precios', 'dias', 'como-funciona']) {
    assert.deepEqual(leerRuta(`#/${vista}`), { vista, dia: null, id: null });
  }
});

test('un ancla normal no es una ruta', () => {
  assert.equal(leerRuta('#contenido'), null);
});

test('una dirección que no existe se reconoce como tal', () => {
  for (const hash of ['#/patata', '#/informe/ayer', '#/informe/2026-12-22/a/b', '#/directo/2026-12-22', '#//']) {
    assert.equal(leerRuta(hash).vista, 'desconocida', hash);
  }
});

test('una dirección mal escrita no rompe la app', () => {
  assert.deepEqual(leerRuta('#/informe/2026-12-22/50%'), { vista: 'informe', dia: '2026-12-22', id: '50%' });
});

test('la ruta que se escribe es la que se lee', () => {
  const id = 'año nuevo/2027';
  assert.deepEqual(leerRuta(rutaDelInforme('2026-12-31', id)), { vista: 'informe', dia: '2026-12-31', id });
  assert.equal(rutaDelInforme('2026-12-31'), '#/informe/2026-12-31');
});
