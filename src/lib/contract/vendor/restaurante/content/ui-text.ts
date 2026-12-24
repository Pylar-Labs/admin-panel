// GENERADO por scripts/sync-contract.mjs desde ../template-restaurante/src/content/ui-text.ts — NO EDITAR (npm run contract:sync).
// Textos fijos de la interfaz en cada idioma (spec 001). Es el ÚNICO lugar donde vive texto fijo
// de la interfaz: los componentes lo leen de `siteConfig.ui`, no lo escriben.
//
// Los tres idiomas deben tener exactamente las mismas claves y los mismos marcadores ({name},
// {dish}); `scripts/site-i18n.test.mjs` lo comprueba.
// Nota: este archivo lo importan también scripts de Node (type stripping): solo datos y una función
// sin tipos de compilador, extensiones `.ts` en rutas relativas, sin enums ni alias `@/`.

export const LANGUAGES = ["es", "en", "pt"] as const;
export type Language = (typeof LANGUAGES)[number];

export const UI_TEXT = {
  es: {
    nav: {
      home: "Inicio",
      about: "Nosotros",
      menu: "Menú",
      gallery: "Galería",
      location: "Ubicación y horarios",
      contact: "Contacto",
    },
    aria: { openMenu: "Abrir menú", whatsapp: "Contactar por WhatsApp", menuCategories: "Categorías del menú", dishButton: "{label}: {dish}" },
    footer: { rights: "Todos los derechos reservados." },
    menuPage: { viewFull: "Ver menú completo" },
    whatsapp: { title: "Escribinos por WhatsApp", subtitle: "Respondemos rápido" },
    place: { hours: "Horarios", address: "Dirección", directions: "Cómo llegar", mapTitle: "Mapa de la ubicación" },
    catalog: { reservar: "Reservar por WhatsApp", pedir: "Pedir por WhatsApp", consultar: "Consultar por WhatsApp" },
    message: {
      general: "Hola {name}, quiero hacer una consulta",
      reservar: "Hola, quiero reservar: {dish}",
      pedir: "Hola, quiero pedir: {dish}",
      consultar: "Hola, quiero consultar por: {dish}",
    },
    htmlLang: "es",
  },
  en: {
    nav: {
      home: "Home",
      about: "About us",
      menu: "Menu",
      gallery: "Gallery",
      location: "Location & hours",
      contact: "Contact",
    },
    aria: { openMenu: "Open menu", whatsapp: "Contact us on WhatsApp", menuCategories: "Menu categories", dishButton: "{label}: {dish}" },
    footer: { rights: "All rights reserved." },
    menuPage: { viewFull: "See full menu" },
    whatsapp: { title: "Message us on WhatsApp", subtitle: "We reply quickly" },
    place: { hours: "Hours", address: "Address", directions: "Get directions", mapTitle: "Location map" },
    catalog: { reservar: "Book on WhatsApp", pedir: "Order on WhatsApp", consultar: "Ask on WhatsApp" },
    message: {
      general: "Hello {name}, I would like to ask a question",
      reservar: "Hello, I would like to book: {dish}",
      pedir: "Hello, I would like to order: {dish}",
      consultar: "Hello, I have a question about: {dish}",
    },
    htmlLang: "en",
  },
  pt: {
    nav: {
      home: "Início",
      about: "Sobre nós",
      menu: "Cardápio",
      gallery: "Galeria",
      location: "Localização e horários",
      contact: "Contato",
    },
    aria: { openMenu: "Abrir navegação", whatsapp: "Fale conosco pelo WhatsApp", menuCategories: "Categorias do cardápio", dishButton: "{label}: {dish}" },
    footer: { rights: "Todos os direitos reservados." },
    menuPage: { viewFull: "Ver cardápio completo" },
    whatsapp: { title: "Escreva para nós no WhatsApp", subtitle: "Respondemos rapidamente" },
    place: { hours: "Horários", address: "Endereço", directions: "Como chegar", mapTitle: "Mapa da localização" },
    catalog: { reservar: "Reservar pelo WhatsApp", pedir: "Pedir pelo WhatsApp", consultar: "Consultar pelo WhatsApp" },
    message: {
      general: "Olá {name}, gostaria de fazer uma consulta",
      reservar: "Olá, gostaria de reservar: {dish}",
      pedir: "Olá, gostaria de pedir: {dish}",
      consultar: "Olá, tenho uma dúvida sobre: {dish}",
    },
    htmlLang: "pt-BR",
  },
};

// Textos del aviso de cookies (contrato 1.2): solo se usan con `analytics`. Van aparte de UI_TEXT, como en
// los demás templates; `scripts/analytics.test.mjs` comprueba los tres idiomas.
export const COOKIE_TEXT: Record<Language, Record<"text" | "textWithAds" | "accept" | "reject" | "preferences", string>> = {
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
};

// Rellena los marcadores {name}, {dish}… de un mensaje. Un marcador sin valor queda como está.
// Usa una función de reemplazo para que `$&` y similares del valor no se interpreten.
export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}
