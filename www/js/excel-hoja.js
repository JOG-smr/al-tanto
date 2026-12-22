// Los XML que forman un libro de Excel con una sola hoja. No sabe nada de noticias: recibe
// filas de celdas ya decididas y se ocupa del formato del archivo.

const ESPACIO = 'http://schemas.openxmlformats.org';
const HOJA_DE_CALCULO = `${ESPACIO}/spreadsheetml/2006/main`;
const RELACION = `${ESPACIO}/officeDocument/2006/relationships`;
const TIPO = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
const LETRA = 'Calibri';

// Lo que XML no admite de ninguna forma, ni siquiera escapado.
// eslint-disable-next-line no-control-regex
const PROHIBIDOS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g;
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };

export function escaparXml(texto) {
  return String(texto).replace(PROHIBIDOS, '').replace(/[&<>"']/g, (letra) => ENTIDADES[letra]);
}

const documento = (contenido) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n${contenido}`;

/**
 * libro:
 *   nombre     nombre de la hoja, sin / \ ? * [ ] :
 *   titulo     título del documento, en sus propiedades
 *   creado     fecha y hora ISO
 *   anchos     ancho de cada columna, en letras
 *   filas      [{ alto, celdas: [{ texto | fuerte | numero, enlace, estilo }] }]
 *   cabecera   número de la fila de cabecera: se queda fija y lleva el filtro
 *   unidas     rangos de celdas unidas, como 'A1:H1'
 *   estilos    { nombre: { letra, fondo, borde, formato, alineacion } }
 * Devuelve los archivos del libro: { ruta: xml }.
 */
export function crearLibro(libro) {
  const estilos = Object.keys(libro.estilos);
  const textos = crearAlmacenDeTextos();
  const enlaces = [];
  const hoja = xmlDeLaHoja(libro, { textos, enlaces, numeroDeEstilo: (nombre) => estilos.indexOf(nombre) + 1 });
  return {
    '[Content_Types].xml': xmlDeTipos(),
    '_rels/.rels': xmlDeRelaciones([
      { id: 'rId1', tipo: `${RELACION}/officeDocument`, destino: 'xl/workbook.xml' },
      { id: 'rId2', tipo: `${ESPACIO}/package/2006/relationships/metadata/core-properties`, destino: 'docProps/core.xml' },
    ]),
    'docProps/core.xml': xmlDePropiedades(libro),
    'xl/workbook.xml': xmlDelLibro(libro),
    'xl/_rels/workbook.xml.rels': xmlDeRelaciones([
      { id: 'rId1', tipo: `${RELACION}/worksheet`, destino: 'worksheets/sheet1.xml' },
      { id: 'rId2', tipo: `${RELACION}/styles`, destino: 'styles.xml' },
      { id: 'rId3', tipo: `${RELACION}/sharedStrings`, destino: 'sharedStrings.xml' },
    ]),
    'xl/worksheets/sheet1.xml': hoja,
    'xl/worksheets/_rels/sheet1.xml.rels': xmlDeRelaciones(enlaces.map(({ id, direccion }) => (
      { id, tipo: `${RELACION}/hyperlink`, destino: direccion, externo: true }))),
    'xl/styles.xml': xmlDeEstilos(Object.values(libro.estilos)),
    'xl/sharedStrings.xml': textos.xml(),
  };
}

// ---------- La hoja ----------

function xmlDeLaHoja({ anchos, filas, cabecera, unidas }, contexto) {
  const ultima = letraDeColumna(anchos.length - 1);
  const primera = cabecera + 1;
  const datos = filas.map(({ alto, celdas }, i) => xmlDeLaFila(celdas, i + 1, alto, contexto)).join('');
  // El orden de estas etiquetas es obligatorio: si cambia, Excel dice que el archivo está dañado.
  return documento(`<worksheet xmlns="${HOJA_DE_CALCULO}" xmlns:r="${RELACION}">`
    + '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>'
    + `<dimension ref="A1:${ultima}${filas.length}"/>`
    + `<sheetViews><sheetView tabSelected="1" workbookViewId="0"><pane ySplit="${cabecera}" topLeftCell="A${primera}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${primera}" sqref="A${primera}"/></sheetView></sheetViews>`
    + '<sheetFormatPr defaultRowHeight="15"/>'
    + `<cols>${anchos.map((ancho, i) => `<col min="${i + 1}" max="${i + 1}" width="${ancho}" customWidth="1"/>`).join('')}</cols>`
    + `<sheetData>${datos}</sheetData>`
    + `<autoFilter ref="A${cabecera}:${ultima}${filas.length}"/>`
    + `<mergeCells count="${unidas.length}">${unidas.map((rango) => `<mergeCell ref="${rango}"/>`).join('')}</mergeCells>`
    + (contexto.enlaces.length ? `<hyperlinks>${contexto.enlaces.map(({ celda, id }) => `<hyperlink ref="${celda}" r:id="${id}"/>`).join('')}</hyperlinks>` : '')
    + '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>'
    + '<pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/>'
    + '</worksheet>');
}

function xmlDeLaFila(celdas, numero, alto, contexto) {
  const medida = alto ? ` ht="${alto}" customHeight="1"` : '';
  return `<row r="${numero}"${medida}>${celdas.map((celda, i) => xmlDeLaCelda(celda, `${letraDeColumna(i)}${numero}`, contexto)).join('')}</row>`;
}

function xmlDeLaCelda({ texto = '', fuerte = '', numero, enlace, estilo }, lugar, { textos, enlaces, numeroDeEstilo }) {
  const comun = `<c r="${lugar}" s="${numeroDeEstilo(estilo)}"`;
  if (enlace) enlaces.push({ celda: lugar, id: `rId${enlaces.length + 1}`, direccion: enlace });
  if (numero !== undefined) return `${comun}><v>${numero}</v></c>`;
  if (!texto && !fuerte) return `${comun}/>`;
  // t="s" dice que es un texto. Aunque empiece por = Excel no lo trata como una fórmula.
  return `${comun} t="s"><v>${textos.guardar(texto, fuerte)}</v></c>`;
}

const letraDeColumna = (posicion) => String.fromCharCode(65 + posicion);

/** Excel guarda los textos aparte, una vez cada uno, y las celdas solo dicen cuál les toca. */
function crearAlmacenDeTextos() {
  const guardados = new Map();
  return {
    guardar(texto, fuerte) {
      const xml = fuerte ? trozo(fuerte, true) + (texto ? trozo(`\n${texto}`, false) : '') : etiquetaT(texto);
      if (!guardados.has(xml)) guardados.set(xml, guardados.size);
      return guardados.get(xml);
    },
    xml: () => documento(`<sst xmlns="${HOJA_DE_CALCULO}">${[...guardados.keys()].map((xml) => `<si>${xml}</si>`).join('')}</sst>`),
  };
}

const trozo = (texto, negrita) => `<r><rPr>${negrita ? '<b/>' : ''}<sz val="11"/><color rgb="FF000000"/><rFont val="${LETRA}"/></rPr>${etiquetaT(texto)}</r>`;

function etiquetaT(texto) {
  // Para Excel _x0041_ es una A: si alguien lo escribe tal cual, hay que proteger el guion bajo.
  return `<t xml:space="preserve">${escaparXml(texto).replace(/_(?=x[\da-f]{4}_)/gi, '_x005F_')}</t>`;
}

// ---------- Los estilos ----------

function xmlDeEstilos(estilos) {
  const lista = (etiqueta, elementos) => `<${etiqueta} count="${elementos.length}">${elementos.join('')}</${etiqueta}>`;
  const formatos = [...new Set(estilos.map(({ formato }) => formato).filter(Boolean))];
  // Los números por debajo de 164 son de Excel.
  const numeroDeFormato = (formato) => (formato ? 164 + formatos.indexOf(formato) : 0);
  const fuentes = [{}, ...estilos.map(({ letra }) => letra ?? {})].map(xmlDeLaLetra);
  // Los dos primeros fondos están reservados: vacío y una trama de puntos.
  const fondos = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>',
    ...estilos.map(({ fondo }) => (fondo ? `<fill><patternFill patternType="solid"><fgColor rgb="FF${fondo}"/><bgColor indexed="64"/></patternFill></fill>` : '<fill><patternFill patternType="none"/></fill>'))];
  const lado = (nombre) => `<${nombre} style="thin"><color rgb="FFD2D2D2"/></${nombre}>`;
  const bordes = ['<border><left/><right/><top/><bottom/><diagonal/></border>', `<border>${['left', 'right', 'top', 'bottom'].map(lado).join('')}<diagonal/></border>`];
  const celdas = estilos.map(({ borde, formato, alineacion = {} }, i) => (
    `<xf numFmtId="${numeroDeFormato(formato)}" fontId="${i + 1}" fillId="${i + 2}" borderId="${borde ? 1 : 0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">`
    + `<alignment vertical="${alineacion.vertical ?? 'top'}" horizontal="${alineacion.horizontal ?? 'left'}"${alineacion.ajustar ? ' wrapText="1"' : ''}/></xf>`));
  return documento(`<styleSheet xmlns="${HOJA_DE_CALCULO}">`
    + (formatos.length ? lista('numFmts', formatos.map((formato) => `<numFmt numFmtId="${numeroDeFormato(formato)}" formatCode="${escaparXml(formato)}"/>`)) : '')
    + lista('fonts', fuentes) + lista('fills', fondos) + lista('borders', bordes)
    + lista('cellStyleXfs', ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>'])
    + lista('cellXfs', ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>', ...celdas])
    + lista('cellStyles', ['<cellStyle name="Normal" xfId="0" builtinId="0"/>'])
    + '</styleSheet>');
}

function xmlDeLaLetra({ tamano = 11, negrita, subrayado, color = '000000' }) {
  return `<font>${negrita ? '<b/>' : ''}${subrayado ? '<u/>' : ''}<sz val="${tamano}"/><color rgb="FF${color}"/><name val="${LETRA}"/><family val="2"/></font>`;
}

// ---------- El resto de piezas del libro ----------

function xmlDelLibro({ nombre, anchos, filas, cabecera }) {
  const hoja = `'${escaparXml(nombre)}'`;
  const filtro = `$A$${cabecera}:$${letraDeColumna(anchos.length - 1)}$${filas.length}`;
  return documento(`<workbook xmlns="${HOJA_DE_CALCULO}" xmlns:r="${RELACION}">`
    + '<bookViews><workbookView/></bookViews>'
    + `<sheets><sheet name="${escaparXml(nombre)}" sheetId="1" r:id="rId1"/></sheets>`
    // El filtro, y la cabecera repetida en cada página al imprimir.
    + `<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">${hoja}!${filtro}</definedName>`
    + `<definedName name="_xlnm.Print_Titles" localSheetId="0">${hoja}!$${cabecera}:$${cabecera}</definedName></definedNames>`
    + '</workbook>');
}

function xmlDeRelaciones(relaciones) {
  return documento(`<Relationships xmlns="${ESPACIO}/package/2006/relationships">`
    + relaciones.map(({ id, tipo, destino, externo }) => `<Relationship Id="${id}" Type="${tipo}" Target="${escaparXml(destino)}"${externo ? ' TargetMode="External"' : ''}/>`).join('')
    + '</Relationships>');
}

function xmlDeTipos() {
  const partes = [
    ['/xl/workbook.xml', `${TIPO}.sheet.main+xml`],
    ['/xl/worksheets/sheet1.xml', `${TIPO}.worksheet+xml`],
    ['/xl/styles.xml', `${TIPO}.styles+xml`],
    ['/xl/sharedStrings.xml', `${TIPO}.sharedStrings+xml`],
    ['/docProps/core.xml', 'application/vnd.openxmlformats-package.core-properties+xml'],
  ];
  return documento(`<Types xmlns="${ESPACIO}/package/2006/content-types">`
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
    + partes.map(([parte, tipo]) => `<Override PartName="${parte}" ContentType="${tipo}"/>`).join('')
    + '</Types>');
}

function xmlDePropiedades({ titulo, creado }) {
  const fecha = `${new Date(creado).toISOString().slice(0, 19)}Z`;
  return documento(`<cp:coreProperties xmlns:cp="${ESPACIO}/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">`
    + `<dc:title>${escaparXml(titulo)}</dc:title><dc:creator>Al tanto</dc:creator>`
    + `<dcterms:created xsi:type="dcterms:W3CDTF">${fecha}</dcterms:created></cp:coreProperties>`);
}
