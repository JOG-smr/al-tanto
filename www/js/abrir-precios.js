// Vista "Precios". La pinta precios.js, que solo se descarga si alguien entra aquí.
import { crear } from './dom.js';

export async function abrirPrecios() {
  const { pintarPrecios, actualizarPrecios } = await import('./precios.js');
  const nodo = crear('div');
  await pintarPrecios(nodo);
  return { titulo: 'Precios', nodo, actualizar: () => actualizarPrecios(nodo) };
}
