// GENERADO por scripts/sync-contract.mjs desde ../template-portfolio/src/content/ui-text.ts — NO EDITAR (npm run contract:sync).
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
      products: "Proyectos",
      contact: "Contacto",
    },
    aria: { openMenu: "Abrir menú", closeMenu: "Cerrar menú", whatsapp: "Contactar por WhatsApp" },
    footer: { rights: "Todos los derechos reservados." },
    form: {
      title: "Escribime un mensaje",
      name: "Nombre",
      email: "Email",
      subject: "Asunto",
      message: "Mensaje",
      namePlaceholder: "Tu nombre",
      emailPlaceholder: "tu@email.com",
      subjectPlaceholder: "¿En qué puedo ayudarte?",
      messagePlaceholder: "Contame sobre tu proyecto...",
      submit: "Enviar por WhatsApp",
    },
    info: { title: "Información de contacto", phone: "Teléfono", email: "Email", address: "Ubicación" },
    whatsapp: { title: "Escribime por WhatsApp", subtitle: "Respondo rápido" },
    catalog: { cta: "Consultar", more: "Ver más" },
    cv: { label: "Descargar CV", aria: "Descargar CV en PDF (se abre en otra pestaña)" },
    message: {
      general: "Hola {name}, quiero hacer una consulta",
      product: "Hola, me interesa el proyecto: {product}",
    },
    htmlLang: "es",
  },
  en: {
    nav: {
      home: "Home",
      about: "About me",
      products: "Projects",
      contact: "Contact",
    },
    aria: { openMenu: "Open menu", closeMenu: "Close menu", whatsapp: "Contact me on WhatsApp" },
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
      messagePlaceholder: "Tell me about your project...",
      submit: "Send via WhatsApp",
    },
    info: { title: "Contact information", phone: "Phone", email: "Email", address: "Location" },
    whatsapp: { title: "Message me on WhatsApp", subtitle: "I reply quickly" },
    catalog: { cta: "Inquire", more: "View more" },
    cv: { label: "Download CV", aria: "Download CV as PDF (opens in a new tab)" },
    message: {
      general: "Hello {name}, I would like to ask a question",
      product: "Hello, I am interested in the project: {product}",
    },
    htmlLang: "en",
  },
  pt: {
    nav: {
      home: "Início",
      about: "Sobre mim",
      products: "Projetos",
      contact: "Contato",
    },
    aria: { openMenu: "Abrir menu", closeMenu: "Fechar menu", whatsapp: "Fale comigo pelo WhatsApp" },
    footer: { rights: "Todos os direitos reservados." },
    form: {
      title: "Envie uma mensagem",
      name: "Nome",
      email: "E-mail",
      subject: "Assunto",
      message: "Mensagem",
      namePlaceholder: "Seu nome",
      emailPlaceholder: "voce@email.com",
      subjectPlaceholder: "Como posso ajudar?",
      messagePlaceholder: "Conte-me sobre seu projeto...",
      submit: "Enviar pelo WhatsApp",
    },
    info: { title: "Informações de contato", phone: "Telefone", email: "E-mail", address: "Localização" },
    whatsapp: { title: "Escreva para mim no WhatsApp", subtitle: "Respondo rapidamente" },
    catalog: { cta: "Consultar", more: "Ver mais" },
    cv: { label: "Baixar CV", aria: "Baixar CV em PDF (abre em outra aba)" },
    message: {
      general: "Olá {name}, gostaria de fazer uma consulta",
      product: "Olá, tenho interesse no projeto: {product}",
    },
    htmlLang: "pt-BR",
  },
};

// Aviso de cookies (solo con `analytics`). Va aparte para que la web sin analítica conserve sus textos.
export const COOKIE_TEXT = {
  es: {
    text: "Esta web usa cookies para medir las visitas.",
    textWithAds: "Esta web usa cookies para medir las visitas y la publicidad.",
    accept: "Aceptar",
    reject: "Rechazar",
    preferences: "Preferencias de cookies",
  },
  en: {
    text: "This site uses cookies to measure visits.",
    textWithAds: "This site uses cookies to measure visits and advertising.",
    accept: "Accept",
    reject: "Reject",
    preferences: "Cookie preferences",
  },
  pt: {
    text: "Este site usa cookies para medir as visitas.",
    textWithAds: "Este site usa cookies para medir as visitas e a publicidade.",
    accept: "Aceitar",
    reject: "Recusar",
    preferences: "Preferências de cookies",
  },
} satisfies Record<Language, Record<string, string>>;

// Rellena los marcadores {name}, {product}… de un mensaje. Un marcador sin valor queda como está.
// Usa una función de reemplazo para que `$&` y similares del valor no se interpreten.
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}
