// Decide a qué tema pertenece un titular y cuáles se quedan fuera.
//
// Para afinarlo basta con tocar las listas: están en minúsculas y sin tildes, y un
// asterisco al final vale por cualquier terminación ("detenid*" es detenido, detenidas…).
import { TEMAS } from '../../www/js/temas.js';
import { sinTildes } from './texto.mjs';

const PISTAS = {
  ofertas: {
    fuertes: `chollo*, oferton*, en oferta, de oferta, mejores ofertas, las ofertas de, rebajad*, descuentazo*,
      precio minimo, precio de derribo, rebajas de enero, rebajas de invierno, rebajas de verano, black friday,
      cyber monday, prime day, codigo* de descuento, cupones, juego* gratis, gratis en epic, gratis en steam`,
    debiles: 'descuento*, gratis, rebajas, promocion*',
    rutas: 'seleccion, ofertas, chollos, rebajas',
  },
  ia: {
    fuertes: `inteligencia artificial, intel ligencia artificial, ia, ias, ai, chatgpt, gpt*, openai, anthropic,
      claude, deepseek, deepmind, gemini, copilot, mistral ai, grok, xai, perplexity, midjourney, hugging face,
      llm, llms, modelo* de lenguaje, language model*, chatbot*, sam altman, aprendizaje automatico,
      machine learning, red* neuronal*, deepfake*, kimi, qwen, superinteligencia, agi`,
    debiles: 'algoritmo*, automatiza*, robot*, agente*, nvidia',
    rutas: 'inteligencia-artificial, robotica-e-ia, ia, ai, artificial-intelligence',
  },
  repos: {
    fuertes: 'repositorio* de github, repositorio* de codigo',
    debiles: 'github, codigo abierto, open source, repositorio*, show hn',
    rutas: '',
  },
  informatica: {
    fuertes: `ciberataque*, ciberatac*, cibersegur*, ciberdelincuen*, ciberestafa*, hacke*, ransomware, malware, phishing,
      spyware, robo de datos, robo masivo de datos, filtracion de datos, brecha de datos, brecha de seguridad, data breach,
      security flaw, cve, windows, linux, android, iphone*, ipad*, macos, macbook*, ios, whatsapp, instagram,
      telegram, tiktok, youtube, smartphone*, telefono* movil*, ordenador*, portatil*, procesador*,
      cpu, gpu, tarjeta* grafica*, nvidia, amd, intel, memoria ram, ddr5, ssd, navegador*, firefox, chrome,
      software, videojuego*, playstation, ps5, ps6, xbox, nintendo, steam, javascript, typescript, python, rust,
      programador*, router*, wifi, wi fi, fibra optica, starlink, 5g, red* social*, xarxes socials, samsung,
      xiaomi, apple, google, microsoft, kernel, browser*, app store, google play`,
    debiles: `internet, app, apps, aplicacion*, digital*, tecnologi*, tecnologic*, movil*, vulnerabilidad*, chip*,
      semiconductor*, satelite*, web, online, hardware, consola*, database, api, compiler, developer*`,
    rutas: `tecnologia, tecnologia-digital, tech, technology, ciberseguridad, seguridad, moviles, aplicaciones,
      ordenadores, componentes, wearables, telecomunicaciones, videojuegos, internet, software, hardware, gadgets,
      redes-sociales, programacion, tarjetas-graficas, procesadores, juegos, sistemas-operativos, teknautas,
      portaltic, desarrollo, web`,
  },
  geopolitica: {
    fuertes: `guerra, guerras, misil*, bombarde*, alto el fuego, tregua, otan, nato, ucrania, ucranian*, ukraine,
      rusia, rus*, russia*, putin, zelenski, zelensky, iran, irani*, israel, israeli*, gaza, palestin*, cisjordania,
      hamas, hezbola, huties, trump, casa blanca, white house, pentagono, kremlin, corea del norte, taiwan,
      comision europea, union europea, bruselas, onu, von der leyen, embajad*, ormuz, siria, sirio*, libano,
      ofensiva militar, ejercito*, arsenal nuclear, geopolitic*, golpe de estado, invasion, sanciones a, ayatola`,
    debiles: `china, chin*, estados unidos, ee uu, eeuu, venezuela, cuba, mexico, argentina, colombia, francia,
      macron, alemania, merz, reino unido, starmer, italia, meloni, milei, japon, india, turquia, erdogan,
      europa, ue, eu, sancion*, dron*, militar*, soldado*, frontera*, war, congress, president, aranceles`,
    rutas: `internacional, internacionales, mundo, world, international, europa, america, latinoamerica,
      america-latina, asia, africa, oriente-medio, oriente-proximo, eeuu, estados-unidos, ucrania`,
  },
  leyes: {
    fuertes: `boe, dogv, real decreto*, decreto*, decretazo, proyecto* de ley, anteproyecto*, proposicion* de ley,
      ley de, ley del, ley para, ley contra, la ley, nueva ley, llei, decret, entra en vigor, entran en vigor,
      entrada en vigor, normativa*, reglamento*, tribunal constitucional, el constitucional, ayudas para,
      ayudas al, ayudas a la, ayudas a los, ajudes, bono social, bono alquiler, bono cultural, bono joven, beca*,
      beques, subvencion*, prestacion*, ingreso minimo vital, permiso por nacimiento, permiso de paternidad,
      permiso* retribuido*, plazo para solicitar, como solicitar, convalid*, carne de conducir`,
    debiles: `ley, leyes, congreso, senado, ayuda*, norma*, obligatori*, obliga*, prohib*, multa*, dgt, derecho*,
      juridic*, legal*, tramite*, requisito*, plazo*, consejo de ministros, reforma*, solicitar`,
    rutas: 'leyes, legal, juridico, ayudas, tramites',
  },
  economia: {
    fuertes: `bce, banco central*, tipos de interes, euribor, hipoteca*, inflacion, ipc, pib, paro, desempleo, empleo,
      afiliad*, seguridad social, salario*, smi, sueldo*, nomina*, pension*, impuesto*, irpf, iva, hacienda,
      agencia tributaria, declaracion de la renta, deficit, deuda publica, presupuestos, ere, erte, despid*,
      banco de espana, econom*, exportacion*, arancel*, opa, vivienda*, alquiler*, lloguer, habitatge,
      concurso de acreedores, quiebra, ine, comercio exterior, inflation, interest rate*, layoffs`,
    debiles: `banco*, banca, autonomos, empresa*, trabajador*, turismo, turistic*, factura*, inversion*, inversor*,
      millones de euros, facturacion, beneficio*, sector, industria*, consumo`,
    rutas: `economia, economy, business, mercados, empresas, finanzas, macroeconomia, empleo, vivienda, laboral,
      mi-dinero, ahorro-y-consumo, mis-derechos, mis-finanzas, autonomos, pensiones, empresas-y-economia`,
  },
  precios: {
    fuertes: `precio de, precio del, precio medio, precios de, precios del, gasolina, gasoleo, diesel, carburante*,
      factura de la luz, tarifa de la luz, tarifas de la luz, encarec*, abarat*, cesta de la compra, preu de,
      preus de, barril de petroleo, brent, litro de aceite, reduflacion, mas caro*, mas cara*, mas barat*`,
    debiles: 'precio*, preu*, cuesta*, caro*, cara, barat*, luz, llum, petroleo, cobre, oro',
    rutas: 'precios, energia',
  },
  sucesos: {
    fuertes: `muere, mueren, murio, muert*, mor, moren, mort, morts, falleci*, fallece*, herid*, ferit*, accident*,
      incendi*, detenid*, detien*, detencion*, detingu*, arrest*, asesin*, homicid*, apunal*, acuchill*, tirote*,
      a tiros, atraco*, atracador*, robo, robos, roba, roban, robar, robaron, robad*, ladron*, guardia civil,
      policia nacional, mossos, desaparecid*, rescatan, rescatad*, explosion en, derrumb*, terremoto*, seismo*, naufrag*,
      descarril*, colision*, atropell*, ahogad*, narcotrafic*, cocaina, hachis, estafa*, estafador*, condenad*,
      anos de carcel, anos de prision, secuestr*, cadaver*, intoxicad*, inundacion*, avalancha, alud, tsunami,
      earthquake, killed, shooting`,
    debiles: `policia*, droga*, juicio, carcel, prision, juzgad*, juez*, choque*, rescate, explosion*, victima*,
      bomberos, emergencia*, fuego, evacuad*, presunt*`,
    rutas: 'sucesos, successos, tribunales',
  },
  otros: {
    fuertes: `sanidad, sanitari*, sanitat, hospital*, medico*, medica*, vacuna*, gripe, covid*, virus, brote*, salud,
      salut, medicamento*, cancer, aesan, alerta alimentaria, aemet, temporal*, borrasca*, dana, lluvia*, pluja,
      pluges, nieve*, nevada*, viento*, ola de calor, ola de frio, temperatura*, aviso amarillo, aviso naranja,
      aviso rojo, proteccion civil, el tiempo, renfe, adif, cercanias, rodalia*, metrovalencia, emt, tren*, el ave,
      aena, aeropuerto*, vuelo*, trafico, carretera*, autopista*, dgt, huelga*, vaga, educacion, educacio,
      universidad*, colegio*, alumn*, selectividad, profesor*, docente*, ciencia*, cientific*, nasa,
      agencia espacial, espacial*, investigador*, cambio climatico, sequia, embalse*, contaminacion, apagon*,
      elecciones, eleccions, gobierno, govern, moncloa, congreso, senado, diputad*, ministr*, ministerio*, sanchez, feijoo,
      abascal, psoe, pp, vox, compromis, generalitat, consell, corts, parlamento, investidura, mocion de censura,
      ayuntamiento*, ajuntament, alcald*, diputacion, supremo, audiencia nacional, fiscalia, fiscal general,
      loteria de navidad, loteria de nadal, el gordo, loteria del nino, bulo*, desinformacion, desmentido*`,
    debiles: 'espana, valencia, alicante, castellon, estudio, vecinos, ciudad*, agua, energia, planeta, science',
    rutas: `politica, sanidad, salud, ciencia, educacion, tiempo, eltiempo, el-tiempo, meteorologia, clima, transporte,
      transportes, movilidad, medio-ambiente, ecologia-y-naturaleza, espacio, medicina-y-salud, malditobulo,
      malditaciencia, clima-y-medio-ambiente`,
  },
};

const PUNTOS = { frase: 4, palabra: 3, debil: 1, ruta: 3 };
const MINIMO = 3;

function buscador(lista) {
  const opciones = lista.split(',').map((opcion) => opcion.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (opciones.length === 0) return null;
  // Las frases largas van primero para que "robo de datos" gane a "robo".
  opciones.sort((a, b) => b.length - a.length);
  return new RegExp(`\\b(?:${opciones.map((opcion) => opcion.replaceAll('*', '\\w*')).join('|')})\\b`, 'g');
}

const REGLAS = Object.entries(PISTAS).map(([tema, { fuertes, debiles, rutas }]) => ({
  tema,
  fuertes: buscador(fuertes),
  debiles: buscador(debiles),
  rutas: new Set(rutas.split(',').map((ruta) => ruta.trim()).filter(Boolean)),
}));

/** 'EE. UU. ataca…' → 'ee uu ataca': sin tildes, en minúsculas y sin signos. */
function simplificar(texto) {
  return sinTildes(texto).replace(/[^a-z0-9]+/g, ' ').trim();
}

function tramosDelEnlace(enlace) {
  try {
    // El último tramo es la propia noticia; los de antes son las secciones.
    return new URL(enlace).pathname.toLowerCase().split('/').filter(Boolean).slice(0, -1);
  } catch {
    return [];
  }
}

function encontradas(patron, texto) {
  return patron ? new Set(texto.match(patron) ?? []) : new Set();
}

function puntuar({ titulo, categorias, enlace }) {
  // "Jean-Claude" y "Claude Monet" no son la IA de Anthropic.
  const texto = simplificar(titulo).replace(/\bjean claude\b|\bclaude (?=monet|debussy|chabrol)/g, ' ');
  const etiquetas = simplificar(categorias.join(' . '));
  const secciones = tramosDelEnlace(enlace);
  return Object.fromEntries(REGLAS.map(({ tema, fuertes, debiles, rutas }) => {
    let enTitulo = 0;
    for (const palabra of encontradas(fuertes, texto)) {
      enTitulo += palabra.includes(' ') ? PUNTOS.frase : PUNTOS.palabra;
    }
    enTitulo += encontradas(debiles, texto).size * PUNTOS.debil;
    const enSeccion = secciones.some((seccion) => rutas.has(seccion)) ? PUNTOS.ruta : 0;
    // Las categorías ayudan a desempatar, pero no mandan: algunos medios ponen veinte.
    const enCategorias = Math.min(encontradas(fuertes, etiquetas).size, 2);
    return [tema, { enTitulo, total: enTitulo + enSeccion + enCategorias }];
  }));
}

const ALOJAN_REPOSITORIOS = new Set(['github.com', 'gitlab.com', 'codeberg.org']);

function esRepositorio(enlace) {
  try {
    const { hostname, pathname } = new URL(enlace);
    return ALOJAN_REPOSITORIOS.has(hostname) && pathname.split('/').filter(Boolean).length === 2;
  } catch {
    return false;
  }
}

/**
 * Tema de un titular, o null si no encaja en ninguno.
 * `tema` es el de la sección del medio; se respeta salvo que el titular diga claramente otra cosa.
 */
export function clasificar({ titulo, categorias = [], enlace = '', tema = null }) {
  if (tema === 'ofertas' || tema === 'repos') return tema;
  const puntos = puntuar({ titulo, categorias, enlace });
  if (tema) return corregir(tema, puntos);
  if (esRepositorio(enlace)) return 'repos';

  const [mejor] = TEMAS.map(({ id }) => id)
    .filter((id) => id !== 'otros')
    .sort((a, b) => puntos[b].total - puntos[a].total);
  // "Otros" es el último recurso: solo gana a un tema concreto si es mucho más claro.
  if (puntos[mejor].total >= MINIMO && puntos.otros.total <= puntos[mejor].total + 2) return mejor;
  return puntos.otros.total >= MINIMO ? 'otros' : null;
}

function corregir(tema, puntos) {
  if (tema === 'informatica' && puntos.ofertas.total >= MINIMO) return 'ofertas';
  if ((tema === 'informatica' || tema === 'economia') && puntos.ia.enTitulo >= MINIMO) return 'ia';
  if (tema === 'economia' && puntos.precios.enTitulo >= MINIMO && puntos.precios.enTitulo >= puntos.economia.enTitulo) {
    return 'precios';
  }
  // En las secciones de internacional también salen terremotos y accidentes.
  if (tema === 'geopolitica' && puntos.sucesos.enTitulo >= MINIMO && puntos.geopolitica.enTitulo < MINIMO) return 'sucesos';
  return tema;
}

// ---------------------------------------------------------------------------
// Lo que se queda fuera
// ---------------------------------------------------------------------------

const VIOLENCIA = buscador(`machist*, masclist*, violencia de genero, violencia de genere, violencia sexual,
  violencia vicaria, crimen vicario, asesinato vicario, violencia domestica, violencia intrafamiliar,
  violencia familiar, violencia contra la mujer, violencia contra las mujeres, violencia contra la infancia,
  violencia contra los menores, violencia infantil, feminicid*, agresion* sexual*, agresion* sexist*, agressio* sexual*,
  agredi* sexualmente, agredi* a una mujer, agresor* sexual*, delito* sexual*, depredador* sexual*, abus* sexual*,
  abusos a, abusos de menores, abusos en la iglesia, abusar de menores, abusar de una, abuso de menores, abuso a menores,
  abuso* infantil*, maltrato infantil, violador*, violada*, violacion grupal, violacion multiple, pederast*, pedofil*,
  pornografia infantil, explotacion sexual, red de prostitucion, proxenet*, acoso sexual, grooming, sumision quimica,
  maltratador*, malos tratos, expareja*, ex pareja*, exparella, exmarido*, ex marido*, exmujer*, ex mujer*,
  exnovi*, ex novi*, orden de alejamiento, solo si es si, telefono 016, el 016, tocamientos, trata de mujeres,
  mujer asesinada, mujeres asesinadas, beso no consentido, jenni hermoso, sexual abuse, sexual assault, rape*, domestic violence, femicide*, child abuse`);
const VIOLACION = /\bviolacion(es)?\b(?!.*\b(derecho\w*|espacio|tregua|alto el fuego|acuerdo\w*|tratado\w*|soberania|ley(es)?|norma\w*|privacidad|datos|patente\w*|contrato\w*|secreto\w*|constitucion\w*|sancion\w*|embargo|limite\w*)\b)/;
const VIOLAR_A = /\bviol(a|ar|o|an|aron|aba|ado por violar) a (una?|su|sus|la|las|dos|tres|varias|menores|ninas|mujeres|jovenes)\b/;
const MALTRATO = /\bmaltrat\w*\b(?!.*\b(animal\w*|perr\w+|gat\w+|caball\w+)\b)/;
const ATACA = 'mat(?:a|o|ar|an|aron|ado|ando)|asesin\\w*|acuchill\\w*|apunal\\w*|degoll\\w*|estrangul\\w*|quemar?|agred\\w*|agresion|golpe(?:a|o|ar)|paliza|dispar(?:a|o|ar)|secuestr\\w*|crimen|muerte violenta';
const VICTIMA = '(?:su|la) (?:mujer|esposa|pareja|novia|madre|hij[oa]|hijastr[oa]|bebe|suegra)|sus (?:\\w+ )?(?:hij[oa]s|hijastr[oa]s|nietos|sobrinos)|una (?:mujer|nina|menor|joven|adolescente|bebe|chica|anciana)|un (?:nino|menor|bebe|adolescente)|(?:varias|dos|tres) mujeres';
const ATAQUE_A_VICTIMA = new RegExp(`\\b(?:${ATACA})\\b.{0,60}\\b(?:${VICTIMA})\\b`);
const VICTIMA_ATACADA = /\b(una (mujer|joven|nina|menor|adolescente)|un (nino|menor|adolescente|bebe)|(una )?madre y sus? (\w+ )?hij\w+)\b.{0,50}\b(asesinad|apunalad|acuchillad|degollad|estrangulad|agredid|violad|secuestrad|golpead)\w*/;
const GUERRA = buscador(`guerra, ucrania, rusia, rus*, israel, israeli*, gaza, bombarde*, misil*, dron*, ejercito*, ataque aereo,
  sudan, yemen, siria, libano, iran*, hamas, soldados`);

const SECCIONES_FUERA = {
  deportes: `deportes, deporte, esports, futbol, baloncesto, tenis, formula-1, formula1, motor-deportes, motociclismo,
    motogp, ciclismo, golf, atletismo, sports, sport, laliga, champions`,
  corazon: `gente, corazon, famosos, celebrities, casas-reales, vanitatis, estilo, moda, belleza, lifestyle,
    estilo-de-vida, gente-y-tv, realeza, smoda, mamas-y-papas, mujerhoy`,
  television: 'television, tv, tele, series, vertele, programas, television-y-series, cine-y-tv, cine, series-y-tv, pop',
  horoscopo: 'horoscopo, horoscopos, astrologia',
  recetas: 'recetas, receta, gastro, gastronomia, cocina, comer, elcomidista, restaurantes',
  loteria: 'loterias, comprobar-loteria, sorteos',
  publicidad: `escaparate, compras, de-compras, shopping, patrocinado, contenido-patrocinado, branded, branded-content,
    brandlife, brand-content, publirreportaje, publirreportajes, contenido-de-marca, promociones, native`,
  opinion: `opinion, opiniones, tribuna, tribunas, columnas, columnistas, editorial, editoriales, blogs, vinetas, humor,
    cartas-al-director, zona-critica, analisis-y-opinion, firmas`,
  pasatiempos: 'pasatiempos, juegos-mentales, crucigramas, sudoku, quiz, tests, viajes, ocio, planes',
};
const SECCION_A_MOTIVO = new Map(Object.entries(SECCIONES_FUERA)
  .flatMap(([motivo, lista]) => lista.split(',').map((seccion) => [seccion.trim(), motivo])));

const PALABRAS_FUERA = {
  deportes: buscador(`futbol, futbolista*, real madrid, barca, fc barcelona, atletico de madrid, atleti, valencia cf,
    levante ud, villarreal cf, valencia basket, mestalla, laliga, champions league, europa league, copa del rey,
    supercopa, balon de oro, mundial de futbol, mundial de clubes, eurocopa, baloncesto, nba, acb, euroliga, tenista*,
    alcaraz, rafa nadal, rafael nadal, djokovic, sinner, formula 1, f1, fernando alonso, carlos sainz, verstappen, motogp,
    marc marquez, ciclista profesional, tour de francia, vuelta a espana, juegos olimpicos, donde ver el partido,
    horario y donde ver, goles, golazo, fichaje*, seleccion espanola, mbappe, vinicius, lamine yamal, nfl, super bowl`),
  corazon: buscador(`famoseo, celebrity, celebrities, alfombra roja, isabel pantoja, kiko rivera, belen esteban,
    ana obregon, tamara falco, isabel preysler, georgina rodriguez, prensa rosa, casa real britanica, kardashian,
    meghan markle, kate middleton, look de, looks de`),
  television: buscador(`gran hermano, masterchef, operacion triunfo, isla de las tentaciones, first dates, pasapalabra,
    el hormiguero, la revuelta, la promesa, telecinco, audiencias de television, audiencias tv, reality, eurovision,
    telenovela*, series de netflix, mejores series, estrenos de netflix, nueva temporada, la que se avecina`),
  horoscopo: buscador('horoscopo*, zodiac*, signo del zodiaco, tarot, carta astral, numerologia'),
  loteria: buscador(`bonoloto, primitiva, euromillones, eurojackpot, quiniela, quinigol, euro dreams, eurodreams,
    super once, triplex de la once, cupon de la once, cupon diario, sorteo de la once, numeros que mas,
    numeros mas buscados, terminaciones mas, sonar con, pronostico de la loteria, pronosticos de la loteria,
    comprobar loteria, comprobar tu decimo, comprobar decimo`),
  publicidad: buscador('patrocinad*, contenido de marca, branded content, publirreportaje, publicidad, en colaboracion con'),
  suicidio: buscador('suicidi*, suicido, se suicida, se quita la vida, se quito la vida, quitarse la vida, suicide*'),
  resumenes: buscador(`boletin de noticias, newsletter, las noticias del dia, las noticias de hoy, noticies del mati,
    noticies del migdia, noticies de la nit, les noticies del cap de setmana, titulares del dia, portadas de los periodicos,
    portadas de hoy, revista de prensa, crucigrama*, sudoku*, santoral, efemerides, frases para felicitar, whos hiring, who is hiring`),
};

const RECETA = /\brecetas?\b(?! (medic|electronic|economic|fiscal|privad|falsa|para (la|el) (crisis|economia|inflacion|empleo)|del? (bce|fmi|gobierno|banco|trump)))/;
const COCINA = /\b(freidora de aire|como cocinar|como hacer (un |una |el |la )?(tortilla|bizcocho|turron|croquetas|paella|roscon|pan casero))\b/;

const PREVISION_DE_BOLSA = buscador(`acciones que subiran, acciones que mas subiran, acciones para comprar, acciones para invertir,
  acciones recomendadas, acciones favoritas, precio objetivo, donde invertir, en que invertir, como invertir, mejores fondos,
  mejores acciones, recomendacion de compra, recomendaciones de los analistas, consenso de analistas, potencial alcista,
  valores para, valores favoritos, analisis tecnico, rally de navidad, rebote de la bolsa, stocks to buy, price target,
  hacerse rico, dividendos mas altos, comprar o vender`);
const BOLSA_DE_CADA_DIA = /\b(ibex|bolsa espanola|bolsas europeas|wall street|nasdaq|dow jones|s p 500|dax|nikkei)\b/;
const BOLSA_IMPORTANTE = /\b(desplom\w*|crac|crash|hunde\w*|panico|suspend\w*|mayor caida|peor (dia|sesion|semana|caida))\b/;
const CRIPTO = /\b(bitcoin|btc|ethereum|ether|cripto\w*|dogecoin|solana|xrp|memecoin\w*|altcoin\w*|crypto\w*)\b/;
const CRIPTO_PRECIO = /\b(precio|sube|suben|baja|bajan|cae|caen|cotiza\w*|alcanz\w*|super(a|o|ara)|record|maximo\w*|minimo\w*|prevision\w*|pronostic\w*|podria|llegar\w*|analista\w*|comprar|invertir|inversion|rally|repunta\w*|dispara\w*|desplom\w*|hunde\w*|dolares|price|surge\w*|predicci\w*)\b/;

/**
 * Motivo por el que un titular no debe salir ('violencia', 'deportes'…), o null si puede.
 * La violencia machista, sexual o contra menores no sale nunca: es una norma de la app.
 */
export function debeDescartarse({ titulo, categorias = [], enlace = '', tema = null }) {
  const texto = simplificar(titulo);
  if (esViolencia(texto, simplificar(categorias.join(' . ')))) return 'violencia';

  for (const seccion of tramosDelEnlace(enlace)) {
    const motivo = SECCION_A_MOTIVO.get(seccion);
    if (motivo && !(motivo === 'publicidad' && tema === 'ofertas')) return motivo;
  }
  for (const [motivo, palabras] of Object.entries(PALABRAS_FUERA)) {
    if (motivo === 'suicidio' && encontradas(GUERRA, texto).size > 0) continue;
    if (encontradas(palabras, texto).size > 0) return motivo;
  }
  if (RECETA.test(texto) || COCINA.test(texto)) return 'recetas';
  if (esEspeculacion(texto)) return 'especulacion';
  return null;
}

function esViolencia(texto, etiquetas) {
  if (encontradas(VIOLENCIA, texto).size > 0 || encontradas(VIOLENCIA, etiquetas).size > 0) return true;
  if (VIOLACION.test(texto) || VIOLAR_A.test(texto) || MALTRATO.test(texto)) return true;
  // En una guerra también mueren mujeres y niños, y eso sí es noticia de geopolítica.
  if (encontradas(GUERRA, texto).size > 0) return false;
  return ATAQUE_A_VICTIMA.test(texto) || VICTIMA_ATACADA.test(texto);
}

function esEspeculacion(texto) {
  if (encontradas(PREVISION_DE_BOLSA, texto).size > 0) return true;
  if (BOLSA_DE_CADA_DIA.test(texto) && !BOLSA_IMPORTANTE.test(texto)) return true;
  return CRIPTO.test(texto) && CRIPTO_PRECIO.test(texto) && !/\b(estafa\w*|detenid\w*|hacke\w*|robo|roban|ley|ue|regula\w*)\b/.test(texto);
}
