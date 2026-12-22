# Al tanto

Lo que ha pasado hoy, sin encender la tele. Una web de noticias que explica cada una, dice cuánto importa, si te afecta y cuánto te puedes fiar, y se actualiza sola.

**Verla:** https://jog-smr.github.io/al-tanto/

## Qué hace

- **Informe de cada día**, como una hoja de cálculo con la fecha por título. Primero las ofertas y después IA, repositorios, informática, geopolítica, leyes, economía, precios y sucesos. Cada título lleva a su fuente, y se puede descargar en Excel.
- **Importancia, fiabilidad y «¿puedes hacerlo ya?»** en cada noticia, con la fuente al lado.
- **Caduca pronto:** ofertas, ayudas y plazos abiertos, con el tiempo que les queda.
- **En directo:** titulares de medios, organismos y redes, renovados cada hora. Si varios medios cuentan lo mismo, salen juntos.
- **Precios:** la luz hora a hora, gasolina, euro, memoria RAM y metales, con su evolución.
- **Avisos urgentes** cuando pasa algo muy importante o que caduca enseguida.
- Buscador en todos los días, tema claro y oscuro, y se puede instalar en el móvil y leer sin conexión.

## Cómo se actualiza

| Qué | Quién | Cuándo |
| --- | --- | --- |
| Titulares, ofertas de juegos y precios | [GitHub Actions](.github/workflows/actualizar.yml) ejecuta `scripts/recoger.mjs` | Cada hora |
| Informe del día | Una IA (Claude) lee las fuentes, lo redacta y lo sube a `datos/informes/` | Cada noche, a las 00:00 |
| Avisos urgentes | La misma IA, en `datos/avisos.json` | Durante el día, si hace falta |

Con cada cambio, GitHub prueba el código, revisa los datos, monta la web y la publica en GitHub Pages. No hay servidor ni base de datos.

El informe lo escribe una IA y puede tener errores: por eso cada noticia enlaza con su fuente y lleva su nivel de fiabilidad.

## Ponerla en otra web

Hay dos maneras:

1. **Enlazarla.** Un enlace a https://jog-smr.github.io/al-tanto/ y no hay que subir nada.
2. **Subir una copia.** Sube el contenido de la carpeta `www` a tu alojamiento, por ejemplo a `/aplicacion/al-tanto/`. La copia lee los datos publicados en GitHub, así que las noticias se actualizan solas. Solo hay que volver a subirla si cambia la propia app.

## Probarla en tu ordenador

Hace falta [Node.js](https://nodejs.org/) 22 o superior. No hay que instalar nada más.

```bash
npm run recoger     # titulares y precios de ahora mismo
npm run construir   # monta la web en _sitio/
npm run servir      # http://127.0.0.1:4173
npm test            # pruebas
npm run validar     # revisa los informes, los avisos y los precios
```

## Estructura

- `www/`: la app. HTML, CSS y JavaScript con módulos, sin librerías.
- `datos/`: los informes, los avisos y el historial de precios. El formato está en [docs/datos.md](docs/datos.md).
- `scripts/`: lo que ejecuta GitHub cada hora. Para añadir un medio, copia una línea de [scripts/fuentes.mjs](scripts/fuentes.mjs).
- `tests/`: pruebas de todo lo anterior.

## Hecho con

JavaScript, HTML, CSS, SVG, Node.js, GitHub Actions y GitHub Pages. El archivo de Excel y las gráficas se crean a mano, sin librerías. Los textos externos nunca entran como HTML, la página tiene una política de seguridad de contenido estricta y no usa cookies, analítica ni nada de terceros.

## Fuentes y derechos

De los medios solo se muestran el titular, el nombre y el enlace; las noticias son de cada medio y se leen en su web. Datos del [BOE](https://www.boe.es/datosabiertos/), [AEMET](https://www.aemet.es/), el [Banco Central Europeo](https://www.ecb.europa.eu/), [Red Eléctrica](https://www.ree.es/es/apidatos) y el [Ministerio para la Transición Ecológica](https://geoportalgasolineras.es/). Letra [Anek Latin](https://github.com/EkType/Anek), con licencia SIL Open Font 1.1.
