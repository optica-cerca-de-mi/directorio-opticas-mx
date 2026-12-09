export interface EspecialidadSEO {
  slug: string;
  nombre: string;
  h1: string;
  metaDescription: string;
  intro: string;
}

export const ESPECIALIDADES_SEO: EspecialidadSEO[] = [
  {
    slug: "optometria-general",
    nombre: "Optometría General",
    h1: "Ópticas de Optometría General en México | Examen de la vista cerca de ti",
    metaDescription: "Encuentra las mejores ópticas de optometría general en México. Examen de la vista, graduación de lentes y atención profesional certificada.",
    intro: "La optometría general es el servicio base que toda óptica debe ofrecer. En México, más del 60% de la población necesita corrección visual, ya sea por miopía, hipermetropía, astigmatismo o presbicia. Un examen de la vista completo incluye agudeza visual, refracción, evaluación de la salud ocular y prescripción de lentes. Las ópticas de nuestro directorio cuentan con optometristas titulados y equipo de diagnóstico actualizado, cumpliendo con la NOM-021-SSA3-2012.",
  },
  {
    slug: "lentes-de-contacto",
    nombre: "Lentes de Contacto",
    h1: "Ópticas con Lentes de Contacto en México | Adaptación profesional certificada",
    metaDescription: "Encuentra ópticas especializadas en lentes de contacto en México. Adaptación profesional de lentes blandos, rígidos y multifocales con seguimiento personalizado.",
    intro: "Los lentes de contacto ofrecen una alternativa estética y funcional a los lentes tradicionales. En México, su uso ha crecido más del 40% en la última década, especialmente entre jóvenes y deportistas. La adaptación debe ser realizada por un especialista que evalúe la curvatura corneal, la producción lagrimal y el estilo de vida del paciente. Existen opciones diarias desechables, mensuales, tóricos para astigmatismo y multifocales para presbicia.",
  },
  {
    slug: "lentes-progresivos",
    nombre: "Lentes Progresivos",
    h1: "Ópticas con Lentes Progresivos en México | Visión nítida a toda distancia",
    metaDescription: "Encuentra ópticas especializadas en lentes progresivos en México. Solución definitiva para presbicia con visión clara de cerca, intermedia y lejos sin líneas visibles.",
    intro: "Los lentes progresivos (también llamados multifocales sin línea) son la solución más avanzada para la presbicia, condición que afecta a prácticamente todas las personas a partir de los 40-45 años. A diferencia de los bifocales tradicionales, los progresivos ofrecen una transición gradual entre las zonas de visión lejana, intermedia (computadora) y cercana (lectura). Marcas líderes como Varilux, Zeiss y Hoya ofrecen diseños personalizados según el estilo visual de cada paciente.",
  },
  {
    slug: "lentes-antiblue",
    nombre: "Lentes Antiblue",
    h1: "Ópticas con Lentes Antiblue en México | Protección contra luz azul de pantallas",
    metaDescription: "Encuentra ópticas con lentes antiluz azul en México. Protege tu vista de pantallas digitales con filtros especiales para computadora, celular y tablet.",
    intro: "La exposición prolongada a pantallas digitales (computadora, celular, tablet) genera fatiga visual, ojo seco y alteraciones del sueño por la luz azul-violeta de alta energía. Los lentes con filtro antiblue bloquean selectivamente estas longitudes de onda dañinas sin alterar la percepción de colores. Son ideales para trabajadores de oficina, estudiantes, gamers y cualquier persona que use dispositivos digitales más de 4 horas al día.",
  },
  {
    slug: "examen-de-la-vista",
    nombre: "Examen de la Vista",
    h1: "Examen de la Vista en Ópticas de México | Diagnóstico visual completo y certificado",
    metaDescription: "Agenda tu examen de la vista en las mejores ópticas de México. Diagnóstico visual completo con equipo moderno, optometristas certificados y resultados inmediatos.",
    intro: "El examen de la vista (también llamado examen optométrico o refracción) es el procedimiento fundamental para detectar problemas visuales y prescribir la corrección adecuada. En México, la NOM-021-SSA3-2012 establece los lineamientos para la prestación de servicios de optometría. Un examen completo incluye: historia clínica, agudeza visual, refracción subjetiva y objetiva, evaluación de motilidad ocular, presión intraocular y fondo de ojo. Se recomienda realizarlo cada 1-2 años en adultos y cada 6-12 meses en niños.",
  },
  {
    slug: "lentes-solares",
    nombre: "Lentes Solares",
    h1: "Ópticas con Lentes Solares en México | Protección UV y estilo con graduación",
    metaDescription: "Encuentra ópticas con lentes solares graduados y de moda en México. Protección UV 400%, marcas premium y armazones de diseñador con la mejor atención.",
    intro: "Los lentes solares no son solo un accesorio de moda: son una herramienta de salud visual esencial. En México, con altos índices de radiación UV durante todo el año, la protección solar ocular previene cataratas, degeneración macular y pterigión. Las ópticas especializadas ofrecen lentes solares con protección UV 400, polarizados para reducir reflejos (ideales para manejar), fotocromáticos que se oscurecen con la luz, y la opción de graduarlos para quienes necesitan corrección visual.",
  },
];

export function getEspecialidadSEO(slug: string): EspecialidadSEO | undefined {
  return ESPECIALIDADES_SEO.find((e) => e.slug === slug);
}