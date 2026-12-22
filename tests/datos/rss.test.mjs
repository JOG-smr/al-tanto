import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerFeed } from '../../scripts/lib/rss.mjs';
import { decodificar } from '../../scripts/lib/red.mjs';
import { enlaceHttps, limpiarTexto, recortar } from '../../scripts/lib/texto.mjs';

test('lee un canal RSS con CDATA, entidades y categorías', () => {
  const [noticia] = leerFeed(`<?xml version="1.0"?><rss version="2.0"><channel><title>Medio</title><item>
    <title><![CDATA[Sube el <b>euríbor</b> &amp; baja el paro]]></title>
    <link>https://ejemplo.es/a?x=1&amp;y=2</link>
    <category>Economía</category>
    <pubDate>Tue, 22 Dec 2026 09:30:00 +0100</pubDate>
  </item></channel></rss>`);
  assert.equal(limpiarTexto(noticia.titulo), 'Sube el euríbor & baja el paro');
  assert.equal(noticia.enlace, 'https://ejemplo.es/a?x=1&y=2');
  assert.equal(new Date(noticia.fecha).toISOString(), '2026-12-22T08:30:00.000Z');
  assert.deepEqual(noticia.categorias, ['Economía']);
});

test('lee un canal Atom y se queda con el enlace de la noticia', () => {
  const [noticia] = leerFeed(`<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Hola a todos</title>
    <link rel="self" href="https://ejemplo.es/a.xml"/><link rel="alternate" href="https://ejemplo.es/a"/>
    <published>2026-12-22T10:00:00Z</published><updated>2026-12-22T12:00:00Z</updated></entry></feed>`);
  assert.equal(noticia.enlace, 'https://ejemplo.es/a');
  assert.equal(new Date(noticia.fecha).toISOString(), '2026-12-22T10:00:00.000Z');
});

test('una página de error en HTML no pasa por un canal vacío', () => {
  assert.throws(() => leerFeed('<!doctype html><html><body>Mantenimiento</body></html>'));
});

test('las tildes salen bien aunque el canal no esté en UTF-8', () => {
  const xml = '<?xml version="1.0" encoding="ISO-8859-1"?><t>España</t>';
  assert.match(decodificar(Buffer.from(xml, 'latin1')), /España/);
  assert.match(decodificar(Buffer.from(xml, 'utf8')), /España/);
});

test('solo se publican enlaces https', () => {
  assert.equal(enlaceHttps('http://ejemplo.es/a', 'https://ejemplo.es/'), 'https://ejemplo.es/a');
  assert.equal(enlaceHttps('javascript:alert(1)', 'https://ejemplo.es/'), null);
});

test('recortar no parte palabras', () => {
  const corto = recortar('Una frase bastante larga para este hueco', 20);
  assert.ok(corto.length <= 20);
  assert.match(corto, /^Una frase/);
});
