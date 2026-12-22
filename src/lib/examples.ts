// Textos de ejemplo de los campos según el rubro del template (módulo puro). La landing es de comercio.
const LANDING = {
  businessName: 'Ej: La Esquina',
  description: 'Contá de qué se trata tu negocio...',
  headline: 'Bienvenidos a nuestro local',
  subheadline: 'La mejor calidad al mejor precio',
  email: 'contacto@minegocio.com',
  service: 'Ej: Corte de cabello',
  product: 'Ej: Torta de chocolate',
  category: 'Ej: Postres',
  testimonialRole: 'Ej: Clienta desde 2020',
  testimonialText: 'Excelente servicio...',
  instagram: 'https://instagram.com/minegocio',
  facebook: 'https://facebook.com/minegocio',
}
const PERSONAL = {
  service: 'Ej: Asesoría personalizada',
  testimonialRole: 'Ej: Recomendación de 2020',
  testimonialText: 'Excelente atención...',
  email: 'contacto@tunombre.com',
  instagram: 'https://instagram.com/tunombre',
  facebook: 'https://facebook.com/tunombre',
}
const PORTFOLIO: typeof LANDING = {
  ...LANDING,
  ...PERSONAL,
  businessName: 'Ej: Ana Pérez',
  description: 'Contá a qué te dedicás y qué tipo de proyectos hacés...',
  headline: 'Fotografía que cuenta historias',
  subheadline: 'Mirá mis proyectos y escribime',
  product: 'Ej: Identidad visual para una cafetería',
  category: 'Ej: Diseño de marca',
}
const PROFESSIONAL: typeof LANDING = {
  ...LANDING,
  ...PERSONAL,
  businessName: 'Ej: Lic. Ana Pérez',
  description: 'Contá qué hacés y a quién atendés...',
  headline: 'Volvé a moverte sin dolor',
  subheadline: 'Atención personalizada, con turnos a tu medida',
  service: 'Ej: Rehabilitación deportiva',
  product: 'Ej: Banda elástica de resistencia',
  category: 'Ej: Accesorios',
  testimonialRole: 'Ej: Paciente desde 2020',
}

const RESTAURANT: typeof LANDING = {
  ...LANDING,
  businessName: 'Ej: La Parrilla de Juan',
  description: 'Contá qué se come en tu local y qué lo hace especial...',
  headline: 'Cocina casera en el corazón del barrio',
  subheadline: 'Reservá tu mesa o hacé tu pedido por WhatsApp',
  email: 'contacto@mirestaurante.com',
  product: 'Ej: Milanesa napolitana',
  category: 'Ej: Platos principales',
  instagram: 'https://instagram.com/mirestaurante',
  facebook: 'https://facebook.com/mirestaurante',
}

// Campos que solo tiene restaurante.
export const RESTAURANT_EXAMPLES = {
  aboutTitle: 'Ej: Nuestra historia',
  highlight: 'Ej: Pastas caseras',
  dishDescription: 'Ej: Con salsa, jamón, queso y papas fritas',
  address: 'Ej: Av. San Martín 1234, Rosario',
  directions: 'https://maps.app.goo.gl/…',
  hours: 'Ej: 12:00 a 15:00 y 20:00 a 00:00, o Cerrado',
  heroAlt: 'Ej: Salón del restaurante con las mesas puestas',
  aboutAlt: 'Ej: El equipo de cocina junto al horno de barro',
  galleryAlt: 'Ej: Fuente de ravioles con salsa de tomate',
  dishAlt: 'Ej: Milanesa napolitana con papas fritas',
  pageSlug: 'eventos',
  pageTitle: 'Ej: Eventos y cumpleaños',
  blockTitle: 'Ej: Salón privado',
  blockText: 'Ej: Recibimos grupos de hasta 30 personas con menú a elección.',
}

export const examplesFor = (template: string | null | undefined) =>
  template === 'portfolio' ? PORTFOLIO : template === 'profesional' ? PROFESSIONAL : template === 'restaurante' ? RESTAURANT : LANDING
