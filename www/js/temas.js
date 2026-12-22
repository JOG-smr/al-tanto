// Los temas, en el orden en que se muestran, y los textos de cada escala.
// `tinta` es el color del texto que se lee bien encima de la barra de ese tema.
export const TEMAS = [
  { id: 'ofertas', nombre: 'Ofertas', tinta: '#000' },
  { id: 'ia', nombre: 'IA', tinta: '#000' },
  { id: 'repos', nombre: 'Repos y agentes', tinta: '#000' },
  { id: 'informatica', nombre: 'Informática', tinta: '#fff' },
  { id: 'geopolitica', nombre: 'Geopolítica', tinta: '#fff' },
  { id: 'leyes', nombre: 'Leyes y ayudas', tinta: '#fff' },
  { id: 'economia', nombre: 'Economía', tinta: '#fff' },
  { id: 'precios', nombre: 'Precios', tinta: '#fff' },
  { id: 'sucesos', nombre: 'Sucesos', tinta: '#fff' },
  { id: 'otros', nombre: 'Otros', tinta: '#000' },
];

export const IMPORTANCIAS = {
  critica: { nombre: 'Crítica', explicacion: 'Puede hacerte daño o hay una guerra a gran escala o cerca de España.' },
  alta: { nombre: 'Alta', explicacion: 'Cambia tu día a día, tu dinero o lo que puedes hacer.' },
  media: { nombre: 'Media', explicacion: 'Es útil saberlo, pero no te afecta todavía.' },
  informativa: { nombre: 'Informativa', explicacion: 'Para estar al día: sucesos, curiosidades y precios.' },
};

export const FIABILIDADES = {
  oficial: { nombre: 'Oficial', barras: 4, explicacion: 'Lo publica un gobierno, un organismo o la propia empresa.' },
  alta: { nombre: 'Alta', barras: 3, explicacion: 'Lo cuenta un medio serio con fuentes claras, o varios medios.' },
  media: { nombre: 'Media', barras: 2, explicacion: 'Lo cuenta un solo medio, o alguien con interés en ello.' },
  baja: { nombre: 'Baja', barras: 1, explicacion: 'Viene de redes sociales o es un rumor sin confirmar.' },
};

export const PUEDES_YA = {
  si: 'Sí, ya puedes',
  condiciones: 'Sí, con condiciones',
  no: 'Todavía no',
};

export const TIPOS_DE_FUENTE = {
  oficial: { nombre: 'Oficial', explicacion: 'Gobiernos, organismos y empresas que cuentan lo suyo.' },
  periodico: { nombre: 'Periódico', explicacion: 'Suele ser fiable, aunque puede equivocarse o tener su sesgo.' },
  redes: { nombre: 'Redes', explicacion: 'Lo más rápido y lo menos fiable. Compruébalo antes de creerlo.' },
};

export function buscarTema(id) {
  return TEMAS.find((tema) => tema.id === id) ?? TEMAS.at(-1);
}
