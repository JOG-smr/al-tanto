// Ofertas de juegos con los datos de las propias tiendas: Epic Games y Steam.
import { iso } from '../horas.mjs';

const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

/** 1499 → '14,99 €'. Las dos tiendas dan los precios en céntimos. */
export function enEuros(centimos) {
  return euros.format(centimos / 100).replace(/\s/g, ' ');
}

/** Juegos que Epic regala ahora mismo, con el momento en que acaba el regalo. */
export async function leerEpic(fuente, { ahora, descargarJson }) {
  const datos = await descargarJson(fuente.url);
  return datos.data.Catalog.searchStore.elements.flatMap((juego) => {
    const regalo = regaloActivo(juego.promotions, ahora);
    if (!regalo) return [];
    const precio = juego.price?.totalPrice;
    return [{
      titulo: `Gratis en Epic Games: ${juego.title}`,
      enlace: enlaceDeEpic(juego),
      fecha: regalo.startDate,
      vigente: true,
      caduca: regalo.endDate ? iso(regalo.endDate) : null,
      detalle: precio?.originalPrice > 0 && precio.currencyCode === 'EUR'
        ? `Ahora gratis, antes ${enEuros(precio.originalPrice)}`
        : 'Gratis con una cuenta de Epic',
      relevancia: 1,
    }];
  });
}

function regaloActivo(promociones, ahora) {
  const ofertas = (promociones?.promotionalOffers ?? []).flatMap((grupo) => grupo.promotionalOffers ?? []);
  // Epic llama "descuento 0" a pagar el 0 % del precio, es decir, a regalarlo.
  return ofertas.find((oferta) => oferta.discountSetting?.discountPercentage === 0
    && new Date(oferta.startDate) <= ahora
    && (!oferta.endDate || new Date(oferta.endDate) > ahora));
}

function enlaceDeEpic(juego) {
  const paginas = [...(juego.catalogNs?.mappings ?? []), ...(juego.offerMappings ?? [])];
  const pagina = paginas.find(({ pageType }) => pageType === 'productHome') ?? paginas[0];
  const nombre = (pagina?.pageSlug ?? juego.productSlug ?? '').replace(/\/home$/, '');
  return nombre && nombre !== '[]'
    ? `https://store.epicgames.com/es-ES/p/${encodeURIComponent(nombre)}`
    : 'https://store.epicgames.com/es-ES/free-games';
}

const TIPOS_DE_STEAM = { 0: 'app', 1: 'sub', 2: 'bundle' };
const REBAJA_MINIMA = 30;

/** Rebajas que Steam destaca en su portada, de la mayor a la menor. */
export async function leerSteam(fuente, { descargarJson }) {
  const { specials } = await descargarJson(fuente.url);
  const juegos = new Map(specials.items
    .filter((juego) => juego.discounted && juego.currency === 'EUR' && juego.discount_percent >= REBAJA_MINIMA)
    .map((juego) => [juego.id, juego]));
  return [...juegos.values()]
    .sort((a, b) => b.discount_percent - a.discount_percent)
    .map((juego) => ({
      titulo: `${juego.name}, un ${juego.discount_percent} % más barato en Steam`,
      enlace: `https://store.steampowered.com/${TIPOS_DE_STEAM[juego.type] ?? 'app'}/${juego.id}/`,
      vigente: true,
      caduca: juego.discount_expiration ? iso(juego.discount_expiration * 1000) : null,
      detalle: `Ahora ${enEuros(juego.final_price)}, antes ${enEuros(juego.original_price)}`,
    }));
}
