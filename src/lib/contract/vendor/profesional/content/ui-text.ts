// GENERADO por scripts/sync-contract.mjs desde ../template-profesional/src/content/ui-text.ts — NO EDITAR (npm run contract:sync).
// Textos fijos de la interfaz en cada idioma (spec 004). Es el ÚNICO lugar donde vive texto fijo
// de la interfaz: los componentes lo leen de `siteConfig.ui`, no lo escriben.
//
// Los tres idiomas deben tener exactamente las mismas claves y los mismos marcadores ({name},
// {product}); `scripts/site-i18n.test.mjs` lo comprueba. El español es el texto de siempre.
// Nota: este archivo lo importan también scripts de Node (type stripping): solo datos y una función
// sin tipos de compilador, extensiones `.ts` en rutas relativas, sin enums ni alias `@/`.

export const LANGUAGES = ["es", "en", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

export const UI_TEXT = {
  es: {
    nav: {
      home: "Inicio",
      about: "Sobre mí",
      services: "Servicios",
      products: "Productos",
      testimonials: "Testimonios",
      contact: "Contacto",
    },
    aria: { openMenu: "Abrir menú", whatsapp: "Contactar por WhatsApp" },
    footer: { rights: "Todos los derechos reservados." },
    form: {
      title: "Enviame un mensaje",
      name: "Nombre",
      email: "Email",
      subject: "Asunto",
      message: "Mensaje",
      namePlaceholder: "Tu nombre",
      emailPlaceholder: "tu@email.com",
      subjectPlaceholder: "¿En qué puedo ayudarte?",
      messagePlaceholder: "Contame tu consulta...",
      submit: "Enviar por WhatsApp",
    },
    info: { title: "Información de contacto", phone: "Teléfono", email: "Email", address: "Ubicación" },
    whatsapp: { title: "Escribime por WhatsApp", subtitle: "Respondo a la brevedad" },
    about: { education: "Formación", experience: "Experiencia" },
    booking: { cta: "Reservar turno" },
    map: { title: "Mapa de ubicación" },
    catalog: { cta: "Consultar por WhatsApp" },
    message: {
      general: "Hola {name}, quiero hacer una consulta",
      product: "Hola, me interesa el producto: {product}",
    },
    htmlLang: "es",
  },
  en: {
    nav: {
      home: "Home",
      about: "About me",
      services: "Services",
      products: "Products",
      testimonials: "Testimonials",
      contact: "Contact",
    },
    aria: { openMenu: "Open menu", whatsapp: "Contact me on WhatsApp" },
    footer: { rights: "All rights reserved." },
    form: {
      title: "Send me a message",
      name: "Name",
      email: "Email",
      subject: "Subject",
      message: "Message",
      namePlaceholder: "Your name",
      emailPlaceholder: "you@email.com",
      subjectPlaceholder: "How can I help you?",
      messagePlaceholder: "Tell me about your inquiry...",
      submit: "Send via WhatsApp",
    },
    info: { title: "Contact information", phone: "Phone", email: "Email", address: "Location" },
    whatsapp: { title: "Message me on WhatsApp", subtitle: "I reply as soon as I can" },
    about: { education: "Education", experience: "Experience" },
    booking: { cta: "Book an appointment" },
    map: { title: "Location map" },
    catalog: { cta: "Ask on WhatsApp" },
    message: {
      general: "Hello {name}, I would like to ask a question",
      product: "Hello, I am interested in the product: {product}",
    },
    htmlLang: "en",
  },
  pt: {
    nav: {
      home: "Início",
      about: "Sobre mim",
      services: "Serviços",
      products: "Produtos",
      testimonials: "Depoimentos",
      contact: "Contato",
    },
    aria: { openMenu: "Abrir menu", whatsapp: "Fale comigo pelo WhatsApp" },
    footer: { rights: "Todos os direitos reservados." },
    form: {
      title: "Envie-me uma mensagem",
      name: "Nome",
      email: "E-mail",
      subject: "Assunto",
      message: "Mensagem",
      namePlaceholder: "Seu nome",
      emailPlaceholder: "voce@email.com",
      subjectPlaceholder: "Como posso ajudar?",
      messagePlaceholder: "Conte-me sobre sua dúvida...",
      submit: "Enviar pelo WhatsApp",
    },
    info: { title: "Informações de contato", phone: "Telefone", email: "E-mail", address: "Localização" },
    whatsapp: { title: "Escreva para mim no WhatsApp", subtitle: "Respondo o quanto antes" },
    about: { education: "Formação", experience: "Experiência" },
    booking: { cta: "Agendar consulta" },
    map: { title: "Mapa de localização" },
    catalog: { cta: "Consultar pelo WhatsApp" },
    message: {
      general: "Olá {name}, gostaria de fazer uma consulta",
      product: "Olá, tenho interesse no produto: {product}",
    },
    htmlLang: "pt-BR",
  },
};

// Aviso de cookies: solo se usa en webs con analítica. `messageAds` es el texto cuando además hay Meta Pixel.
export const CONSENT_TEXT: Record<Language, Record<"message" | "messageAds" | "accept" | "reject" | "preferences", string>> = {
  es: {
    message: "Esta web usa cookies para medir las visitas.",
    messageAds: "Esta web usa cookies para medir las visitas y la publicidad.",
    accept: "Aceptar",
    reject: "Rechazar",
    preferences: "Preferencias de cookies",
  },
  en: {
    message: "This site uses cookies to measure visits.",
    messageAds: "This site uses cookies to measure visits and advertising.",
    accept: "Accept",
    reject: "Reject",
    preferences: "Cookie preferences",
  },
  pt: {
    message: "Este site usa cookies para medir as visitas.",
    messageAds: "Este site usa cookies para medir as visitas e a publicidade.",
    accept: "Aceitar",
    reject: "Recusar",
    preferences: "Preferências de cookies",
  },
};

// Rellena los marcadores {name}, {product}… de un mensaje. Un marcador sin valor queda como está.
// Usa una función de reemplazo para que `$&` y similares del valor no se interpreten.
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}
