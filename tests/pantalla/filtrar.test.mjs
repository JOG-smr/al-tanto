import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FILTROS_DEL_DIRECTO, FILTROS_DEL_INFORME, agruparPorMes, agruparPorTema, cumple,
  diasDeLasPestanas, hablaDeSuicidio, mensajeSinResultados, recuento,
} from '../../www/js/filtrar.js';

const noticias = [
  { id: 1, tema: 'ia', importancia: 'alta', ya: 'si', caduca: null },
  { id: 2, tema: 'ofertas', importancia: 'media', ya: 'condiciones', caduca: '2026-12-25' },
  { id: 3, tema: 'sucesos', importancia: 'critica', ya: null, caduca: null },
  { id: 4, tema: 'ofertas', importancia: 'informativa', ya: 'no', caduca: null },
];
const quedan = (elegido, lista = noticias, filtros = FILTROS_DEL_INFORME) =>
  lista.filter((noticia) => cumple(noticia, { tema: null, filtro: 'todo', ...elegido }, filtros)).map(({ id }) => id);

test('cada filtro del informe deja pasar lo suyo', () => {
  assert.deepEqual(quedan({}), [1, 2, 3, 4]);
  assert.deepEqual(quedan({ filtro: 'importante' }), [1, 3]);
  assert.deepEqual(quedan({ filtro: 'ya' }), [1, 2]);
  assert.deepEqual(quedan({ filtro: 'plazo' }), [2]);
});

test('el tema y el filtro se combinan', () => {
  assert.deepEqual(quedan({ tema: 'ofertas' }), [2, 4]);
  assert.deepEqual(quedan({ tema: 'ofertas', filtro: 'ya' }), [2]);
  assert.deepEqual(quedan({ tema: 'sucesos', filtro: 'plazo' }), []);
});

test('el directo se filtra por tipo de fuente', () => {
  const titulares = [{ id: 'a', tema: 'ia', tipo: 'redes' }, { id: 'b', tema: 'ia', tipo: 'oficial' }, { id: 'c', tema: 'ia', tipo: 'periodico' }];
  assert.deepEqual(quedan({ filtro: 'oficial' }, titulares, FILTROS_DEL_DIRECTO), ['b']);
  assert.deepEqual(quedan({ filtro: 'periodico' }, titulares, FILTROS_DEL_DIRECTO), ['c']);
  assert.deepEqual(quedan({ filtro: 'redes' }, titulares, FILTROS_DEL_DIRECTO), ['a']);
});

test('los temas salen siempre en su orden, sin los vacíos y sin cambiar el orden de dentro', () => {
  const grupos = agruparPorTema(noticias).map(({ tema, noticias: lista }) => [tema.id, lista.map(({ id }) => id)]);
  assert.deepEqual(grupos, [['ofertas', [2, 4]], ['ia', [1]], ['sucesos', [3]]]);
});

test('un tema desconocido va a Otros en vez de perderse', () => {
  const [grupo] = agruparPorTema([{ id: 9, tema: 'deportes' }]);
  assert.equal(grupo.tema.id, 'otros');
  assert.deepEqual(quedan({ tema: 'otros' }, [{ id: 9, tema: 'deportes' }]), [9]);
});

test('los días se agrupan por meses', () => {
  const dias = [{ fecha: '2027-01-01' }, { fecha: '2026-12-31' }, { fecha: '2026-12-30' }];
  assert.deepEqual(agruparPorMes(dias).map(({ mes, dias: lista }) => [mes, lista.length]), [['Enero de 2027', 1], ['Diciembre de 2026', 2]]);
});

test('las pestañas enseñan los últimos 7 días y el que se está viendo', () => {
  const dias = Array.from({ length: 10 }, (_, i) => ({ fecha: `2026-12-${22 - i}` }));
  assert.equal(diasDeLasPestanas(dias, '2026-12-22').length, 7);
  assert.equal(diasDeLasPestanas(dias, null).length, 7);
  assert.deepEqual(diasDeLasPestanas(dias, '2026-12-13').slice(-2), ['2026-12-16', '2026-12-13']);
});

test('el recuento concuerda en número', () => {
  assert.equal(recuento(52, 52), '52 noticias');
  assert.equal(recuento(1, 1), '1 noticia');
  assert.equal(recuento(0, 52), '0 de 52 noticias');
  assert.equal(recuento(1, 1200, ['titular', 'titulares']), '1 de 1200 titulares');
});

test('si no queda nada se dice por qué', () => {
  assert.equal(mensajeSinResultados({ tema: 'sucesos', filtro: 'plazo' }, FILTROS_DEL_INFORME), 'No hay noticias de Sucesos en «Con plazo».');
  assert.equal(mensajeSinResultados({ tema: null, filtro: 'redes' }, FILTROS_DEL_DIRECTO, 'titulares'), 'No hay titulares en «Redes».');
});

test('el teléfono de ayuda sale solo con sucesos sobre suicidio', () => {
  assert.equal(hablaDeSuicidio([{ tema: 'sucesos', titulo: 'Investigan un posible Suicidio' }]), true);
  assert.equal(hablaDeSuicidio([{ tema: 'sucesos', titulo: 'Incendio en un almacén' }]), false);
  assert.equal(hablaDeSuicidio([{ tema: 'economia', titulo: 'Sería un suicidio económico' }]), false);
});
