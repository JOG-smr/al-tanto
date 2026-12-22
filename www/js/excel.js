// El informe de un día como archivo de Excel, hecho a mano y sin librerías.
import { enlaceSeguro } from './dom.js';
import { diaEnMadrid, fechaLarga, horaEnMadrid } from './fechas.js';
import { FIABILIDADES, IMPORTANCIAS, PUEDES_YA, TEMAS, TIPOS_DE_FUENTE, buscarTema } from './temas.js';
import { crearLibro } from './excel-hoja.js';
import { crearZip } from './excel-zip.js';

const COLUMNAS = [
  ['Tema', 16], ['Noticia', 36], ['Qué ha pasado', 60], ['Importancia', 14.5],
  ['¿Te afecta? ¿Puedes hacerlo ya?', 46], ['Fiabilidad', 13], ['Fuente', 26], ['Fecha límite', 17],
];
const FILA_DE_CABECERA = 4;

// Las barras de estilos.css, con los colores del tema claro.
const FONDOS = {
  ofertas: 'FFD60A', ia: '17C9E8', repos: '25C25A', informatica: 'C71FA8', geopolitica: 'DC1F1A',
  leyes: '1D3FE0', economia: '0C2350', precios: '5A1A96', sucesos: '000000', otros: 'BDBDBD',
};

const enCelda = { borde: true, alineacion: { ajustar: true } };
const ESTILOS = {
  titulo: { letra: { tamano: 22, negrita: true }, alineacion: { vertical: 'center' } },
  resumen: { letra: { tamano: 12 }, alineacion: { ajustar: true } },
  aviso: { letra: { tamano: 10, color: '4D4D4D' } },
  cabecera: { letra: { negrita: true }, fondo: 'EFEFEF', borde: true, alineacion: { vertical: 'center' } },
  noticia: { ...enCelda, letra: { negrita: true, subrayado: true, color: '0B4DB3' } },
  sinEnlace: { ...enCelda, letra: { negrita: true } },
  texto: enCelda,
  // Un tono de rojo según lo importante que es; lo informativo, en gris y sin fondo.
  critica: { ...enCelda, letra: { negrita: true, color: 'FFFFFF' }, fondo: 'D0140F' },
  alta: { ...enCelda, letra: { negrita: true }, fondo: 'F8D3D0' },
  media: { ...enCelda, fondo: 'FCEDEC' },
  informativa: { ...enCelda, letra: { color: '4D4D4D' } },
  dia: { ...enCelda, formato: 'dd/mm/yyyy' },
  diaYHora: { ...enCelda, formato: 'dd/mm/yyyy hh:mm' },
  ...Object.fromEntries(TEMAS.map(({ id, tinta }) => [`tema-${id}`, {
    ...enCelda, letra: { negrita: true, color: tinta === '#fff' ? 'FFFFFF' : '000000' }, fondo: FONDOS[id],
  }])),
};

/** Devuelve el archivo .xlsx de un informe, listo para guardar. */
export function crearExcel(informe) {
  const archivos = crearLibro({
    nombre: fechaConGuiones(informe.fecha),
    titulo: `Al tanto, informe del ${fechaLarga(informe.fecha)}`,
    creado: informe.generado,
    anchos: COLUMNAS.map(([, ancho]) => ancho),
    cabecera: FILA_DE_CABECERA,
    unidas: ['A1:H1', 'A2:H2'],
    estilos: ESTILOS,
    filas: [
      { alto: 34, celdas: [{ texto: `Informe del ${fechaLarga(informe.fecha)}`, estilo: 'titulo' }] },
      { alto: altoDelResumen(informe.resumen), celdas: [{ texto: informe.resumen, estilo: 'resumen' }] },
      { alto: 18, celdas: [{ texto: informe.completo ? '' : 'Es un informe provisional: el definitivo sale a las 00:00.', estilo: 'aviso' }] },
      { alto: 24, celdas: COLUMNAS.map(([nombre]) => ({ texto: nombre, estilo: 'cabecera' })) },
      ...informe.noticias.map((noticia) => ({ celdas: celdasDeLaNoticia(noticia) })),
    ],
  });
  return new Blob([crearZip(archivos)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/** Baja el informe como 'Al tanto 22-12-2026.xlsx'. */
export function descargarExcel(informe) {
  const direccion = URL.createObjectURL(crearExcel(informe));
  const enlace = document.createElement('a');
  enlace.href = direccion;
  enlace.download = `Al tanto ${fechaConGuiones(informe.fecha)}.xlsx`;
  enlace.click();
  // Algunos navegadores leen el archivo un momento después del clic.
  setTimeout(() => URL.revokeObjectURL(direccion), 60000);
}

function celdasDeLaNoticia(noticia) {
  const tema = buscarTema(noticia.tema);
  const enlace = enlaceSeguro(noticia.enlace);
  const importancia = IMPORTANCIAS[noticia.importancia] ? noticia.importancia : 'informativa';
  return [
    { texto: tema.nombre, estilo: `tema-${tema.id}` },
    { texto: noticia.titulo, enlace, estilo: enlace ? 'noticia' : 'sinEnlace' },
    { texto: noticia.resumen, estilo: 'texto' },
    { texto: IMPORTANCIAS[importancia].nombre, estilo: importancia },
    { fuerte: PUEDES_YA[noticia.ya], texto: noticia.para_ti ?? '', estilo: 'texto' },
    { texto: FIABILIDADES[noticia.fiabilidad]?.nombre, estilo: 'texto' },
    { texto: nombrarFuente(noticia), estilo: 'texto' },
    celdaDelPlazo(noticia.caduca),
  ];
}

/** 'Periódico: Xataka' */
function nombrarFuente({ tipo_fuente: tipo, fuente }) {
  const nombre = TIPOS_DE_FUENTE[tipo]?.nombre;
  return nombre ? `${nombre}: ${fuente}` : fuente;
}

/** Una fecha de verdad, para poder ordenar y filtrar. Si el plazo acaba a una hora, también la lleva. */
function celdaDelPlazo(caduca) {
  if (!caduca) return { estilo: 'dia' };
  if (caduca.length === 10) return { numero: numeroDeDia(caduca), estilo: 'dia' };
  const [horas, minutos] = horaEnMadrid(caduca).split(':').map(Number);
  return { numero: numeroDeDia(diaEnMadrid(caduca)) + (horas * 60 + minutos) / 1440, estilo: 'diaYHora' };
}

/** Excel cuenta los días desde el 30 de diciembre de 1899. */
export function numeroDeDia(dia) {
  return (Date.parse(`${dia}T00:00:00Z`) - Date.UTC(1899, 11, 30)) / 86400000;
}

const fechaConGuiones = (dia) => fechaLarga(dia).replaceAll('/', '-');

/** Excel no calcula solo el alto de las celdas unidas: se le da según los renglones que ocupa el texto. */
function altoDelResumen(resumen) {
  const letrasPorRenglon = COLUMNAS.reduce((total, [, ancho]) => total + ancho, 0) * 0.85;
  return Math.ceil(resumen.length / letrasPorRenglon) * 17 + 4;
}
