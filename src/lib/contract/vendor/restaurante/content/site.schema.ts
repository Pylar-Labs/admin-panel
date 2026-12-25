// GENERADO por scripts/sync-contract.mjs desde ../template-restaurante/src/content/site.schema.ts — NO EDITAR (npm run contract:sync).
/* eslint-disable @typescript-eslint/no-unused-vars -- código copiado tal cual del template */
// Esquema del contrato de datos del sitio (spec 001). Fuente de verdad de campos, reglas y versión.
// Nota: este archivo lo importan también scripts de Node (type stripping): solo `import type`,
// extensiones `.ts` en rutas relativas, sin enums ni alias `@/`.
import { z } from "zod/v4";
import { LANGUAGES, UI_TEXT } from "./ui-text.ts";
import type { Language } from "./ui-text.ts";
import { CURRENCIES, CURRENCY_DECIMALS } from "./price-format.ts";
import type { Currency } from "./price-format.ts";

export const SCHEMA_VERSION = "1.2";

export const CHANGELOG: { version: string; changes: string[] }[] = [
  {
    version: "1.2",
    changes: [
      "Compatible con 1.1 y 1.0: sin `analytics` la web no cambia (ni aviso de cookies ni JavaScript nuevo).",
      "Nuevo campo opcional `analytics` (`{ ga4Id, metaPixelId }`, cada uno opcional): Google Analytics 4 y Meta Pixel, que solo se cargan si el visitante acepta el aviso de cookies. Objeto vacío equivale a ausente.",
      "Código de error nuevo: `invalid_analytics_id`.",
    ],
  },
  {
    version: "1.1",
    changes: [
      "Compatible con 1.0: una web 1.0 sin cambios sigue siendo válida y genera la misma web de 1 página.",
      "Nuevo campo opcional `plan`: `catalogo` (por defecto, 1 página) o `negocio` (Negocio+: el menú en su propia página y una página libre). `negocio` exige `page` y `page` exige `negocio`.",
      "Nuevo campo opcional `page` (`{ slug, title, blocks }`): página libre de 1 a 6 bloques (`title`, `text` e `image` opcional `{ url, alt }`). `slug` solo con minúsculas, números y guiones, distinto de las rutas reservadas `menu`, `404` e `index`, de 60 caracteres como máximo (más se rechaza con `too_long`).",
      "Nuevo campo opcional `featured` en el plato (verdadero/falso): platos destacados, hasta 4 en todo el menú.",
      "Códigos de error nuevos: `unknown_plan`, `plan_requires_page`, `page_requires_plan`, `too_many_featured`, `invalid_slug` y `reserved_slug`.",
    ],
  },
  {
    version: "1.0",
    changes: [
      "Contrato propio del template de restaurante, independiente del landing y sin compatibilidad con sus versiones 2.x.",
      "Nuevo campo obligatorio `menu`: de 1 a 12 categorías (`menu.categories`) de nombre libre, cada una con sus platos (`dishes`); hasta 120 platos en total. Cada plato lleva `id` y `name`, y opcionalmente `description`, `price` e `image` (`{ url, alt }`). `menu.buttonMode` (`reservar`, `pedir` o `consultar`; por defecto `consultar`), `menu.ctaLabel` y `menu.currency` (por defecto `ARS`) son opcionales.",
      "Nuevos campos opcionales `schedule` (hasta 7 filas de horarios), `location` (dirección, mapa embebido y enlace «Cómo llegar»), `gallery` (hasta 12 fotos), `hero.image` y `about.image`.",
      "`sections` admite título y subtítulo de `menu`, `gallery`, `location` y `contact`.",
      "Campos eliminados (se rechazan con `removed_field`): `products`, `productGridConfig`, `contact.address`, `services`, `testimonials` y `about.stats`.",
      "Códigos de error nuevos: `empty_category`, `duplicate_category`, `empty_category_anchor`, `duplicate_category_anchor`, `unknown_button_mode` e `invalid_https_url`. Desaparecen `unknown_icon`, `invalid_rating`, `inconsistent_category` y `too_many_categories`.",
    ],
  },
];

// Campos que existieron en versiones anteriores (contrato 2.x del landing) y ya no forman parte del contrato.
const REMOVED_FIELDS: Record<string, string> = {
  products: 'El campo "products" fue eliminado: usa "menu" (categorías con sus platos en "menu.categories[].dishes").',
  productGridConfig:
    'El campo "productGridConfig" fue eliminado: usa "menu.buttonMode" (modo del botón), "menu.ctaLabel" (etiqueta propia) y "menu.currency" (moneda).',
  "contact.address": 'El campo "contact.address" fue eliminado: usa "location.address".',
  services: 'El campo "services" fue eliminado y no tiene sustituto.',
  testimonials: 'El campo "testimonials" fue eliminado y no tiene sustituto.',
  "about.stats": 'El campo "about.stats" fue eliminado y no tiene sustituto.',
};

// Códigos de error estables que puede devolver la validación (RF-12). Se publican en la documentación.
export const ERROR_CODES: { code: string; meaning: string }[] = [
  { code: "required", meaning: "Falta un campo obligatorio." },
  { code: "invalid_type", meaning: "El valor no es del tipo esperado (texto, número, lista, objeto o verdadero/falso)." },
  { code: "empty", meaning: "Texto vacío o solo con espacios." },
  { code: "too_long", meaning: "Texto más largo que el máximo permitido." },
  { code: "line_break", meaning: "Salto de línea donde solo se admite una línea." },
  { code: "too_few", meaning: "Lista con menos elementos que el mínimo." },
  { code: "too_many", meaning: "Lista con más elementos que el máximo (también más de 120 platos en total, en `menu`)." },
  { code: "unrecognized_field", meaning: "Campo que no forma parte del contrato." },
  { code: "removed_field", meaning: "Campo que existió en una versión anterior y fue eliminado; el mensaje indica qué usar." },
  { code: "invalid_whatsapp", meaning: "WhatsApp con formato inválido (solo dígitos con código de país, de 8 a 15)." },
  { code: "invalid_phone", meaning: "Teléfono con formato inválido (8 a 15 dígitos; solo +, espacios, guiones y paréntesis)." },
  { code: "invalid_email", meaning: "Email con formato inválido o de más de 254 caracteres." },
  { code: "unknown_language", meaning: "Idioma que el template no incluye (solo `es`, `en` y `pt`, escritos exactos); `expected` lista los permitidos." },
  { code: "unknown_currency", meaning: "Moneda que el template no incluye (solo ARS, USD, EUR, BRL, MXN, CLP, COP, PEN y UYU, escritas exactas); `expected` lista las permitidas." },
  { code: "unknown_button_mode", meaning: "Modo del botón que el template no incluye (solo `reservar`, `pedir` y `consultar`, escritos exactos); `expected` lista los permitidos." },
  { code: "price_not_positive", meaning: "Precio igual o menor que 0." },
  { code: "price_too_high", meaning: "Precio mayor que 99.999.999,99." },
  { code: "price_too_many_decimals", meaning: "Precio con más de 2 decimales." },
  { code: "price_currency_decimals", meaning: "Precio con decimales en una moneda que no los usa (CLP y COP); el mensaje nombra la moneda." },
  { code: "invalid_id", meaning: "Identificador de plato con caracteres no permitidos o fuera de 1 a 60." },
  { code: "invalid_url", meaning: "URL que no es http/https completa, con espacios, con credenciales o de más de 2000 caracteres." },
  { code: "invalid_https_url", meaning: "URL que no es https completa (el mapa embebido no admite http), con espacios, con credenciales o de más de 2000 caracteres." },
  { code: "invalid_anchor", meaning: "Ancla interna con formato inválido (minúsculas, números y guiones)." },
  { code: "missing_contact_method", meaning: "Falta un email o un teléfono además del WhatsApp." },
  { code: "duplicate_id", meaning: "Identificador de plato repetido en el menú." },
  { code: "empty_category", meaning: "Categoría del menú sin platos." },
  { code: "duplicate_category", meaning: "Nombre de categoría repetido (sin distinguir mayúsculas, tildes ni espacios sobrantes)." },
  { code: "empty_category_anchor", meaning: "El nombre de la categoría no deja ancla (solo símbolos)." },
  { code: "duplicate_category_anchor", meaning: "Ancla de categoría repetida con la de otra categoría o igual a la de una sección fija de la web." },
  { code: "unknown_anchor", meaning: "Botón que apunta a una sección que no existirá con estos datos; `expected` lista las disponibles." },
  { code: "unknown_plan", meaning: "Plan que el template no incluye (solo `catalogo` y `negocio`, escritos exactos); `expected` lista los permitidos." },
  { code: "plan_requires_page", meaning: "El plan `negocio` exige la página libre `page`." },
  { code: "page_requires_plan", meaning: "`page` solo se admite con `plan: \"negocio\"`." },
  { code: "too_many_featured", meaning: "Más de 4 platos con `featured: true` en todo el menú." },
  { code: "invalid_slug", meaning: "Slug de la página libre con formato inválido (minúsculas, números y guiones simples, sin guion al inicio ni al final)." },
  { code: "reserved_slug", meaning: "Slug de la página libre igual a una ruta que el sitio ya usa o reserva: `menu`, `404` o `index`." },
  { code: "invalid_analytics_id", meaning: "Identificador de analítica con formato inválido (`ga4Id`: `G-` y de 4 a 20 mayúsculas o números; `metaPixelId`: de 5 a 20 dígitos)." },
  { code: "invalid_value", meaning: "Valor no válido por otra razón." },
];

// Reglas que relacionan varios campos (no caben en un JSON Schema). Se publican en la documentación.
export const CROSS_RULES: { code: string; rule: string }[] = [
  { code: "missing_contact_method", rule: "En `contact` debe haber al menos un email o un teléfono, además del WhatsApp." },
  { code: "empty_category", rule: "Cada categoría de `menu.categories` tiene al menos un plato; se informa un error por cada categoría vacía." },
  { code: "duplicate_category", rule: "Dos categorías con el mismo nombre (sin distinguir mayúsculas, tildes ni espacios sobrantes; normalización Unicode NFC) se rechazan." },
  { code: "empty_category_anchor", rule: "El ancla de cada categoría (nombre en minúsculas, sin acentos, con guiones) no puede quedar vacía." },
  { code: "duplicate_category_anchor", rule: "El ancla de una categoría no se repite con la de otra ni coincide con una sección fija: `inicio`, `nosotros`, `menu`, `galeria`, `ubicacion` y `contacto`." },
  { code: "too_many", rule: "Hasta 120 platos en total entre todas las categorías (el error se informa en `menu`)." },
  { code: "duplicate_id", rule: "Los identificadores de plato no se repiten en todo el menú, ni entre categorías." },
  { code: "price_currency_decimals", rule: "En CLP y COP (monedas sin decimales) los precios no llevan decimales. Sin `menu.currency` la moneda es ARS." },
  { code: "plan_requires_page", rule: "Con `plan: \"negocio\"` debe haber `page`." },
  { code: "page_requires_plan", rule: "`page` solo se admite con `plan: \"negocio\"` (sin `plan` o con `catalogo` se rechaza)." },
  { code: "too_many_featured", rule: "Hasta 4 platos con `featured: true` en todo el menú (el error se informa en `menu`)." },
  { code: "reserved_slug", rule: "El `slug` de `page` no puede ser `menu`, `404` ni `index` (rutas que el sitio ya genera o reserva; `_astro` ya queda fuera por el formato)." },
  { code: "unknown_anchor", rule: "Los botones solo enlazan a secciones que existen con esos datos: `#inicio`, `#nosotros`, `#menu` y `#contacto` siempre; `#galeria` solo con fotos en `gallery`; `#ubicacion` solo con `schedule` o `location`." },
];

// ---------- Tipos de texto (RF-32, RF-33, RF-34) ----------
// Los textos se miden en caracteres tal como los ve una persona (un emoji o una letra con tilde = 1).
const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
function countChars(value: string): number {
  let count = 0;
  for (const _ of segmenter.segment(value)) count++;
  return count;
}

function plainText(max: number, multiline: boolean) {
  return z.string().check((ctx) => {
    const value = ctx.value;
    if (value.trim() === "") {
      ctx.issues.push({ code: "custom", input: value, message: "empty", params: { code: "empty" } });
      return;
    }
    const count = countChars(value);
    if (count > max) {
      ctx.issues.push({
        code: "custom",
        input: value,
        message: "too_long",
        params: { code: "too_long", max, count },
      });
    }
    if (!multiline && /[\r\n]/.test(value)) {
      ctx.issues.push({ code: "custom", input: value, message: "line_break", params: { code: "line_break" } });
    }
  });
}

const Label = plainText(40, false); // etiquetas: botones, categoría, día, destacados
const Short = plainText(80, false); // nombres y titulares
const Subtitle = plainText(200, false); // subtítulo de sección
const Long = plainText(500, true); // descripciones y textos largos
const Address = plainText(150, false);
const Description = plainText(160, false); // descripción de un plato
const Alt = plainText(120, false); // texto alternativo de una foto
const Hours = plainText(80, false); // horas de una fila de horarios

// Títulos neutros de las secciones cuando los datos no traen uno (en español; el resto de idiomas, en `ui.nav`).
export const DEFAULT_SECTION_TITLES = {
  menu: "Menú",
  gallery: "Galería",
  location: "Ubicación y horarios",
  contact: "Contacto",
} as const;
export type SectionKey = keyof typeof DEFAULT_SECTION_TITLES;

// Texto de un valor por defecto en los tres idiomas, para la documentación del contrato:
// `"Menú" (es), "Menu" (en), "Cardápio" (pt)`.
function inEachLanguage(pick: (ui: (typeof UI_TEXT)["es"]) => string): string {
  return LANGUAGES.map((language) => `"${pick(UI_TEXT[language])}" (${language})`).join(", ");
}

// ---------- Reglas de valores (RF-20 a RF-25, RF-29) ----------
function reject(
  ctx: { value: unknown; issues: unknown[] },
  code: string,
  extra: Record<string, unknown> = {},
) {
  ctx.issues.push({ code: "custom", input: ctx.value, message: code, params: { code, ...extra } });
}

// RF-20: solo dígitos con código de país, de 8 a 15, sin "+", espacios ni guiones.
const Whatsapp = z.string().check((ctx) => {
  if (!/^\d{8,15}$/.test(ctx.value)) reject(ctx, "invalid_whatsapp");
});

// RF-21: admite "+", espacios, guiones y paréntesis; entre 8 y 15 dígitos; sin letras.
const Phone = z.string().check((ctx) => {
  const digits = ctx.value.replace(/\D/g, "").length;
  if (!/^[\d\s+\-()]+$/.test(ctx.value) || digits < 8 || digits > 15) reject(ctx, "invalid_phone");
});

// RF-22: formato de email válido, máximo 254 caracteres.
const Email = z.string().check((ctx) => {
  if (ctx.value.length > 254 || !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(ctx.value)) {
    reject(ctx, "invalid_email");
  }
});

// RF-24: número finito > 0, hasta 2 decimales, máximo 99.999.999,99.
const MAX_PRICE = 99999999.99;
const Price = z.number().check((ctx) => {
  const value = ctx.value;
  if (value <= 0) return reject(ctx, "price_not_positive");
  if (value > MAX_PRICE) return reject(ctx, "price_too_high");
  const cents = value * 100;
  if (Math.abs(cents - Math.round(cents)) > 1e-6) reject(ctx, "price_too_many_decimals");
});

// RF-29: solo minúsculas, números y guiones, de 1 a 60 caracteres.
const DishId = z.string().check((ctx) => {
  if (!/^[a-z0-9-]{1,60}$/.test(ctx.value)) reject(ctx, "invalid_id");
});

// RF-26: solo URLs http o https, sin usuario ni contraseña, sin espacios, hasta 2000 caracteres.
const MAX_URL_LENGTH = 2000;
function isHttpUrl(value: string): boolean {
  if (value.length > MAX_URL_LENGTH || /\s/.test(value) || !/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.hostname !== "" && url.username === "" && url.password === "";
  } catch {
    return false;
  }
}
const HttpUrl = z.string().check((ctx) => {
  if (!isHttpUrl(ctx.value)) reject(ctx, "invalid_url");
});
// Igual, pero solo https (mapa embebido).
const HttpsUrl = z.string().check((ctx) => {
  if (!isHttpUrl(ctx.value) || !/^https:\/\//i.test(ctx.value)) reject(ctx, "invalid_https_url");
});

// Los identificadores de analítica acaban en un script: formato estricto.
const analyticsId = (format: RegExp) =>
  z.string().check((ctx) => {
    if (!format.test(ctx.value)) reject(ctx, "invalid_analytics_id");
  });
const Analytics = z.strictObject({
  ga4Id: analyticsId(/^G-[A-Z0-9]{4,20}$/).optional().describe("ID de medición de Google Analytics 4 (opcional): `G-` y de 4 a 20 letras mayúsculas o números."),
  metaPixelId: analyticsId(/^[0-9]{5,20}$/).optional().describe("ID del Meta Pixel (opcional): de 5 a 20 dígitos."),
});

// Rutas que el sitio ya genera (`/menu/`, `/` = index) o reserva (`/404`). `_astro` (assets) no hace falta: el formato no admite "_".
const RESERVED_SLUGS = ["menu", "404", "index"];
const MAX_SLUG = 60;
const Slug = z.string().check((ctx) => {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(ctx.value)) reject(ctx, "invalid_slug");
  else if (RESERVED_SLUGS.includes(ctx.value)) reject(ctx, "reserved_slug");
  else if (ctx.value.length > MAX_SLUG) reject(ctx, "too_long", { max: MAX_SLUG, count: ctx.value.length });
});

// RF-26, RF-27: enlace de botón = URL http/https o ancla interna en minúsculas (#contacto).
const Link = z.string().check((ctx) => {
  if (ctx.value.startsWith("#")) {
    if (!/^#[a-z0-9-]+$/.test(ctx.value)) reject(ctx, "invalid_anchor");
  } else if (!isHttpUrl(ctx.value)) {
    reject(ctx, "invalid_url");
  }
});

// ---------- Estructura ----------
// Cada campo lleva su descripción: es la documentación del contrato (RF-12) y alimenta el
// JSON Schema y el Markdown generados en `docs/`.
const Button = z.strictObject({
  label: Label.describe("Texto del botón. Máximo 40 caracteres, una sola línea."),
  href: Link.describe(
    "Destino del botón: URL completa http/https o ancla interna en minúsculas (por ejemplo #menu) a una sección que exista con estos datos.",
  ),
});

// Foto con texto alternativo obligatorio (hero, sobre nosotros, platos y galería).
const Photo = z.strictObject({
  url: HttpUrl.describe("URL de la foto (http o https)."),
  alt: Alt.describe("Texto alternativo de la foto. Máximo 120 caracteres, una sola línea. Obligatorio."),
});

const Hero = z.strictObject({
  headline: Short.describe("Titular principal de la web. Máximo 80 caracteres, una sola línea."),
  subheadline: Long.describe("Subtítulo bajo el titular. Máximo 500 caracteres."),
  ctaPrimary: Button.describe("Botón principal (obligatorio)."),
  ctaSecondary: Button.optional().describe("Botón secundario (opcional). Si se incluye, lleva etiqueta y destino."),
  image: Photo.optional().describe("Foto del hero (opcional). Sin foto se usa el fondo de acento."),
});

// Máximo de elementos de cada lista. Es la única fuente de estos números.
// Zod no valida los elementos de un array que ya falla su `.max()`, así que el esquema con el que se valida
// (`relaxed`) no lleva `.max()` y el máximo se comprueba aparte en `listLimits`; el esquema exportado (`siteSchema`)
// sí lo lleva, para que el esquema JSON y la documentación conserven `maxItems`. Una lista nueva con máximo
// se añade aquí y se construye con `list()`.
const LIST_LIMITS = {
  "about.highlights": 5,
  "menu.categories": 12,
  schedule: 7,
  gallery: 12,
  "page.blocks": 6,
} as const;
type ListPath = keyof typeof LIST_LIMITS;
const MAX_DISHES = 120; // total entre todas las categorías (regla cruzada)
const MAX_FEATURED = 4; // platos con `featured` en todo el menú (regla cruzada)

function list<T extends z.ZodType>(item: T, path: ListPath, relaxed: boolean, min?: number) {
  const array = min === undefined ? z.array(item) : z.array(item).min(min);
  return relaxed ? array : array.max(LIST_LIMITS[path]);
}

const buildAbout = (relaxed: boolean) =>
  z.strictObject({
    title: Short.describe('Título de la sección "Nosotros". Máximo 80 caracteres.'),
    body: Long.describe('Texto de la sección "Nosotros". Máximo 500 caracteres.'),
    highlights: list(Label, "about.highlights", relaxed)
      .optional()
      .describe("Destacados breves (opcional): hasta 5, de 40 caracteres como máximo cada uno. Lista vacía equivale a ausente."),
    image: Photo.optional().describe('Foto de la sección "Nosotros" (opcional). Sin foto, Nosotros es una sola columna de texto.'),
  });

const Contact = z.strictObject({
  whatsapp: Whatsapp.describe(
    "WhatsApp de contacto: solo dígitos con código de país (de 8 a 15), sin +, espacios ni guiones. Lo usan el botón flotante, el contacto y los botones de cada plato.",
  ),
  email: Email.optional().describe("Email de contacto. Formato válido, máximo 254 caracteres. Obligatorio si no hay teléfono."),
  phone: Phone.optional().describe(
    "Teléfono de contacto. De 8 a 15 dígitos; admite +, espacios, guiones y paréntesis; se muestra tal cual. Obligatorio si no hay email.",
  ),
});

const Social = z.strictObject({
  instagram: HttpUrl.optional().describe("URL de Instagram (opcional). http o https, hasta 2000 caracteres, sin usuario ni contraseña."),
  facebook: HttpUrl.optional().describe("URL de Facebook (opcional). http o https, hasta 2000 caracteres, sin usuario ni contraseña."),
});

const Dish = z.strictObject({
  id: DishId.describe("Identificador único del plato en todo el menú: solo minúsculas, números y guiones, de 1 a 60 caracteres."),
  name: Short.describe("Nombre del plato. Máximo 80 caracteres, una sola línea."),
  description: Description.optional().describe("Descripción del plato (opcional). Máximo 160 caracteres, una sola línea."),
  price: Price.optional().describe(
    "Precio (opcional): número mayor que 0, hasta 2 decimales, máximo 99.999.999,99. Se muestra con el formato estándar de la moneda del menú (`menu.currency`, por defecto ARS) y del idioma de la web. En CLP y COP no admite decimales.",
  ),
  image: Photo.optional().describe("Foto del plato (opcional)."),
  featured: z.boolean().optional().describe(
    "Plato destacado (opcional). Con el plan `negocio` aparece en el adelanto de la página principal; hasta 4 en todo el menú. Con `catalogo` se admite y no cambia nada.",
  ),
});

const Category = z.strictObject({
  name: Label.describe(
    "Nombre de la categoría. Máximo 40 caracteres, una sola línea. No se repite (sin distinguir mayúsculas, tildes ni espacios sobrantes) y su ancla (minúsculas, sin acentos, con guiones) no puede quedar vacía, repetirse ni coincidir con una sección fija (inicio, nosotros, menu, galeria, ubicacion, contacto).",
  ),
  dishes: z
    .array(Dish)
    .describe("Platos de la categoría, en el orden en que se muestran. Al menos uno; hasta 120 platos en total en todo el menú."),
});

const BUTTON_MODES = ["reservar", "pedir", "consultar"] as const;
export type ButtonMode = (typeof BUTTON_MODES)[number];

const buildMenu = (relaxed: boolean) =>
  z.strictObject({
    categories: list(Category, "menu.categories", relaxed, 1).describe(
      "Categorías del menú, en el orden en que se muestran: de 1 a 12.",
    ),
    buttonMode: z
      .enum(BUTTON_MODES)
      .optional()
      .describe(
        "Modo del botón de los platos, global al menú (opcional): `reservar`, `pedir` o `consultar`, escritos exactos. Por defecto `consultar`. Cambia la etiqueta del botón y el mensaje de WhatsApp.",
      ),
    ctaLabel: Label.optional().describe(
      `Etiqueta propia del botón de los platos (opcional). Máximo 40 caracteres, una sola línea. Sin etiqueta se usa la del modo, según el idioma. Por defecto: reservar: ${inEachLanguage((ui) => ui.catalog.reservar)}; pedir: ${inEachLanguage((ui) => ui.catalog.pedir)}; consultar: ${inEachLanguage((ui) => ui.catalog.consultar)}.`,
    ),
    currency: z
      .enum(CURRENCIES)
      .optional()
      .describe(
        "Moneda de los precios del menú (opcional): ARS, USD, EUR, BRL, MXN, CLP, COP, PEN o UYU, escritas exactas. Por defecto ARS. CLP y COP no usan decimales.",
      ),
  });

const ScheduleRow = z.strictObject({
  day: Label.describe('Etiqueta del día o rango de días, texto libre (por ejemplo "Lunes a viernes"). Máximo 40 caracteres, una sola línea.'),
  hours: Hours.describe('Horas de esa fila, texto libre (por ejemplo "12:00 a 23:00" o "Cerrado"). Máximo 80 caracteres, una sola línea.'),
});

const Location = z.strictObject({
  address: Address.describe("Dirección del local. Máximo 150 caracteres, una sola línea. Obligatoria si hay ubicación."),
  mapEmbedUrl: HttpsUrl.optional().describe(
    "URL del mapa embebido (opcional). Debe ser https completa, sin espacios ni credenciales; no se restringe el dominio.",
  ),
  directionsUrl: HttpUrl.optional().describe(
    'URL de «Cómo llegar» (opcional). http o https completa. Sin ella el enlace es una búsqueda de Google Maps con la dirección.',
  ),
});

// Título y subtítulo opcionales de una sección. Si la sección no se muestra (por ejemplo, galería
// sin fotos), se aceptan y no tienen efecto.
function heading(section: SectionKey, name: string) {
  return z
    .strictObject({
      title: Short.optional().describe(
        `Título de la sección de ${name} (opcional). Máximo 80 caracteres, una sola línea. Por defecto, según el idioma: ${inEachLanguage((ui) => ui.nav[section])}.`,
      ),
      subtitle: Subtitle.optional().describe(
        `Subtítulo de la sección de ${name} (opcional). Máximo 200 caracteres, una sola línea. Sin subtítulo no se muestra ninguno.`,
      ),
    })
    .describe(`Título y subtítulo de la sección de ${name} (opcional). Si la sección no se muestra, no tiene efecto.`);
}

const SectionHeadings = z.strictObject({
  menu: heading("menu", "menú").optional(),
  gallery: heading("gallery", "galería").optional(),
  location: heading("location", "ubicación y horarios").optional(),
  contact: heading("contact", "contacto").optional(),
});

const PLANS = ["catalogo", "negocio"] as const;
export type Plan = (typeof PLANS)[number];

const PageBlock = z.strictObject({
  title: Short.describe("Título del bloque. Máximo 80 caracteres, una sola línea."),
  text: Long.describe("Texto del bloque. Máximo 500 caracteres."),
  image: Photo.optional().describe("Foto del bloque (opcional)."),
});

const buildPage = (relaxed: boolean) =>
  z.strictObject({
    slug: Slug.describe(
      "Ruta de la página libre (`/<slug>/`): minúsculas, números y guiones simples (por ejemplo `nuestra-historia`). Máximo 60 caracteres. No puede ser `menu`, `404` ni `index`.",
    ),
    title: Short.describe("Título de la página libre (también el del enlace de la cabecera). Máximo 80 caracteres, una sola línea."),
    blocks: list(PageBlock, "page.blocks", relaxed, 1).describe("Bloques de la página, en el orden en que se muestran: de 1 a 6."),
  });

const buildSiteSchema = (relaxed: boolean) => z.strictObject({
  language: z
    .enum(LANGUAGES)
    .optional()
    .describe(
      "Idioma de la interfaz fija de la web (opcional): `es` (español), `en` (inglés) o `pt` (portugués de Brasil), escritos exactos. Por defecto `es`. Cambia el menú de navegación, los botones, el pie, las tarjetas de contacto, los `aria-label`, los mensajes de WhatsApp, los títulos neutros de sección y la etiqueta por defecto del botón de los platos. No traduce lo que escribe el cliente.",
    ),
  plan: z
    .enum(PLANS)
    .optional()
    .describe(
      "Plan de la web (opcional): `catalogo` (1 página; por defecto) o `negocio` (Negocio+: el menú en su propia página `/menu/` y una página libre `page`). `negocio` exige `page`; `page` exige `negocio`.",
    ),
  name: Short.describe("Nombre del negocio. Máximo 80 caracteres, una sola línea."),
  tagline: Short.describe("Eslogan del negocio. Máximo 80 caracteres, una sola línea."),
  description: Long.describe("Descripción del negocio (también para buscadores). Máximo 500 caracteres."),
  hero: Hero.describe("Sección inicial de la web (obligatoria)."),
  about: buildAbout(relaxed).describe('Sección "Nosotros" (obligatoria).'),
  contact: Contact.describe("Datos de contacto (obligatorio): WhatsApp y al menos un email o un teléfono."),
  social: Social.optional().describe("Redes sociales (opcional). Solo Instagram y Facebook."),
  menu: buildMenu(relaxed).describe("Menú del restaurante (obligatorio): categorías con sus platos, modo del botón y moneda."),
  schedule: list(ScheduleRow, "schedule", relaxed)
    .optional()
    .describe("Horarios (opcional): hasta 7 filas de texto libre; se admiten filas repetidas. Lista vacía equivale a ausente."),
  location: Location.optional().describe(
    "Ubicación (opcional): dirección obligatoria, mapa embebido y enlace «Cómo llegar» opcionales. Junto con los horarios forma la sección «Ubicación y horarios» (#ubicacion), que existe si hay al menos uno de los dos.",
  ),
  gallery: list(Photo, "gallery", relaxed)
    .optional()
    .describe("Galería de fotos (opcional): hasta 12, cada una con texto alternativo. Lista vacía equivale a ausente: sin sección #galeria."),
  page: buildPage(relaxed).optional().describe(
    "Página libre (opcional, solo con `plan: \"negocio\"`): `slug`, `title` y de 1 a 6 bloques con título, texto y foto opcional.",
  ),
  sections: SectionHeadings.optional().describe(
    "Títulos y subtítulos de las secciones de menú, galería, ubicación y contacto (opcional). Sin título cada sección muestra uno neutro; sin subtítulo no se muestra ninguno.",
  ),
  analytics: Analytics.optional().describe(
    "Medición de visitas (opcional). Con algún identificador, la web muestra un aviso de cookies y solo carga la medición si el visitante acepta. Vacío equivale a ausente.",
  ),
});

// Esquema del contrato, con los máximos de las listas (esquema JSON, documentación y tipo `SiteData`).
export const siteSchema = buildSiteSchema(false);
// Esquema con el que se valida: igual, pero sin el `.max()` de las listas, para informar también los errores de
// sus elementos. El máximo lo da `listLimits`.
const relaxedSiteSchema = buildSiteSchema(true);

export type SiteData = z.infer<typeof siteSchema>;

// ---------- Valores por defecto ----------
// Datos ya validados y completados: lo ausente equivale a vacío, para que las secciones lo omitan.
export type ResolvedSite = Omit<
  SiteData,
  "about" | "social" | "menu" | "location" | "schedule" | "gallery" | "sections" | "language" | "plan"
> & {
  plan: Plan; // `catalogo` por defecto
  // Idioma resuelto (es por defecto) y las traducciones de la interfaz fija en ese idioma.
  language: Language;
  ui: (typeof UI_TEXT)["es"];
  about: Omit<SiteData["about"], "highlights"> & { highlights: string[] };
  // Modo (consultar por defecto), etiqueta (la propia o la del modo) y moneda (ARS por defecto) ya resueltos.
  menu: { categories: SiteData["menu"]["categories"]; buttonMode: ButtonMode; ctaLabel: string; currency: Currency };
  schedule: NonNullable<SiteData["schedule"]>;
  // Con `directionsUrl` resuelto: el dado o una búsqueda de Google Maps con la dirección.
  location?: { address: string; mapEmbedUrl?: string; directionsUrl: string };
  gallery: NonNullable<SiteData["gallery"]>;
  sections: Record<SectionKey, { title: string; subtitle?: string }>;
  social: NonNullable<SiteData["social"]>;
};

// No modifica la entrada ni inventa contenido: completa el modo, la etiqueta y la moneda del menú y los
// títulos neutros de las secciones, y sustituye lo ausente por vacío (destacados, horarios, galería).
// No rellena los subtítulos: lo que falta no se muestra.
export function applyDefaults(data: SiteData): ResolvedSite {
  const { location: given, analytics, ...copy } = structuredClone(data);
  const language: Language = copy.language ?? "es";
  const ui = UI_TEXT[language];
  const buttonMode: ButtonMode = copy.menu.buttonMode ?? "consultar";
  const sections = {} as ResolvedSite["sections"];
  for (const key of Object.keys(DEFAULT_SECTION_TITLES) as SectionKey[]) {
    const given = copy.sections?.[key];
    sections[key] = { title: given?.title ?? ui.nav[key] };
    if (given?.subtitle !== undefined) sections[key].subtitle = given.subtitle;
  }
  const location = given && {
    ...given,
    directionsUrl:
      given.directionsUrl ??
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(given.address)}`,
  };
  return {
    ...copy,
    language,
    plan: copy.plan ?? "catalogo",
    ui,
    about: { ...copy.about, highlights: copy.about.highlights ?? [] },
    menu: {
      categories: copy.menu.categories,
      buttonMode,
      ctaLabel: copy.menu.ctaLabel ?? ui.catalog[buttonMode],
      currency: copy.menu.currency ?? "ARS",
    },
    ...(location && { location }),
    // Objeto vacío = sin analítica.
    ...((analytics?.ga4Id || analytics?.metaPixelId) && { analytics }),
    schedule: copy.schedule ?? [],
    gallery: copy.gallery ?? [],
    sections,
    social: copy.social ?? {},
  };
}

// ---------- Informe de validación ----------
export interface ValidationError {
  path: string;
  code: string;
  message: string;
  expected?: string[];
}

export interface ValidationReport {
  ok: boolean;
  schemaVersion: string;
  errors: ValidationError[];
}

// Ruta de Zod (["menu", "categories", 0, "dishes", 2, "price"]) a texto ("menu.categories[0].dishes[2].price").
function formatPath(path: PropertyKey[]): string {
  let out = "";
  for (const part of path) {
    if (typeof part === "number") out += `[${part}]`;
    else out += out === "" ? String(part) : `.${String(part)}`;
  }
  return out;
}

function valueAt(data: unknown, path: PropertyKey[]): unknown {
  let current: unknown = data;
  for (const part of path) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<PropertyKey, unknown>)[part];
  }
  return current;
}

const EXPECTED_TYPE: Record<string, string> = {
  string: "un texto",
  number: "un número",
  boolean: "verdadero o falso",
  object: "un objeto",
  array: "una lista",
};

function describeValue(value: unknown): string {
  if (value === undefined) return "nada";
  if (value === null) return "null";
  if (Array.isArray(value)) return "una lista";
  if (typeof value === "string") return "un texto";
  if (typeof value === "boolean") return "verdadero o falso";
  if (typeof value === "number") {
    if (Number.isNaN(value)) return "NaN";
    if (!Number.isFinite(value)) return "infinito";
    return "un número";
  }
  if (typeof value === "object") return "un objeto";
  return typeof value;
}

type Issue = ReturnType<typeof siteSchema.safeParse> extends { error?: infer E }
  ? E extends { issues: (infer I)[] }
    ? I
    : never
  : never;

interface CustomParams {
  code?: string;
  max?: number;
  count?: number;
  expected?: string[];
}

// Mensajes en español de las reglas propias (clave = código estable del error).
// Un código que no está en la tabla da `undefined`: el tipo lo declara para que `toErrors` lo compruebe.
const CUSTOM_MESSAGES: Record<string, ((label: string, p: CustomParams) => string) | undefined> = {
  empty: (l) => `${l} no puede estar vacío.`,
  too_long: (l, p) => `${l} admite como máximo ${String(p.max)} caracteres (tiene ${String(p.count)}).`,
  line_break: (l) => `${l} no admite saltos de línea.`,
  invalid_whatsapp: (l) =>
    `${l} debe tener solo dígitos con código de país (entre 8 y 15), sin "+", espacios ni guiones.`,
  invalid_phone: (l) =>
    `${l} debe tener entre 8 y 15 dígitos y solo puede incluir "+", espacios, guiones y paréntesis.`,
  invalid_email: (l) => `${l} no es un email válido (máximo 254 caracteres).`,
  price_not_positive: (l) => `${l} debe ser un número mayor que 0.`,
  price_too_high: (l) => `${l} no puede superar 99.999.999,99.`,
  price_too_many_decimals: (l) => `${l} admite hasta 2 decimales.`,
  invalid_id: (l) => `${l} solo admite minúsculas, números y guiones (de 1 a 60 caracteres).`,
  invalid_url: (l) =>
    `${l} debe ser una URL completa que empiece por http:// o https:// (sin espacios, sin usuario ni contraseña, hasta 2000 caracteres).`,
  invalid_https_url: (l) =>
    `${l} debe ser una URL completa que empiece por https:// (sin espacios, sin usuario ni contraseña, hasta 2000 caracteres).`,
  invalid_slug: (l) =>
    `${l} solo admite minúsculas, números y guiones simples (por ejemplo "nuestra-historia"), sin guion al inicio ni al final.`,
  reserved_slug: (l) => `${l} no puede ser ${RESERVED_SLUGS.map((s) => `"${s}"`).join(", ")}: son rutas que el sitio ya usa o reserva.`,
  invalid_analytics_id: (l) => `${l} no tiene el formato esperado ("G-" y de 4 a 20 mayúsculas o números en ga4Id; de 5 a 20 dígitos en metaPixelId).`,
  invalid_anchor: (l) =>
    `${l} debe ser un ancla en minúsculas, números y guiones (por ejemplo #contacto) o una URL http/https.`,
};

// Convierte un problema de Zod en un error con código estable y mensaje en español.
function toErrors(issue: Issue, data: unknown): ValidationError[] {
  const path = formatPath(issue.path);
  const label = path === "" ? "los datos" : `El campo "${path}"`;
  const value = valueAt(data, issue.path);
  const raw = issue as unknown as Record<string, unknown>;

  switch (issue.code) {
    case "unrecognized_keys":
      return (raw.keys as string[]).map((key) => {
        const full = path === "" ? key : `${path}.${key}`;
        const removed = Object.hasOwn(REMOVED_FIELDS, full) ? REMOVED_FIELDS[full] : undefined;
        return removed
          ? { path: full, code: "removed_field", message: removed }
          : {
              path: full,
              code: "unrecognized_field",
              message: `El campo "${full}" no está previsto en el contrato.`,
            };
      });
    case "invalid_type": {
      if (path !== "" && value === undefined) {
        return [{ path, code: "required", message: `El campo "${path}" es obligatorio.` }];
      }
      const expected = EXPECTED_TYPE[String(raw.expected)] ?? String(raw.expected);
      const subject = path === "" ? "Los datos" : label;
      return [
        {
          path,
          code: "invalid_type",
          message: `${subject} debe ser ${expected} (se recibió ${describeValue(value)}).`,
        },
      ];
    }
    case "too_small":
      if (raw.origin === "array") {
        return [
          {
            path,
            code: "too_few",
            message: `La lista "${path}" debe tener al menos ${String(raw.minimum)} elemento(s).`,
          },
        ];
      }
      return [{ path, code: "empty", message: `${label} no puede estar vacío.` }];
    case "too_big":
      if (raw.origin === "array") {
        return [
          {
            path,
            code: "too_many",
            message: `La lista "${path}" admite como máximo ${String(raw.maximum)} elemento(s).`,
          },
        ];
      }
      return [{ path, code: "too_long", message: `${label} supera el máximo permitido.` }];
    case "custom": {
      const params = (raw.params ?? {}) as CustomParams;
      const code = params.code ?? "invalid_value";
      const build = CUSTOM_MESSAGES[code];
      const error: ValidationError = {
        path,
        code: build ? code : "invalid_value",
        message: build ? build(label, params) : `${label} no es válido.`,
      };
      if (params.expected) error.expected = params.expected;
      return [error];
    }
    case "invalid_value": {
      // `z.enum` informa como valor inválido cualquier cosa que no esté en la lista, incluidos los
      // tipos equivocados: aquí se separan (texto fuera de la lista → unknown_language; otro tipo →
      // invalid_type).
      if (path === "language") {
        if (typeof value !== "string") {
          return [{ path, code: "invalid_type", message: `${label} debe ser un texto (se recibió ${describeValue(value)}).` }];
        }
        const allowed = (raw.values as string[]) ?? [...LANGUAGES];
        return [
          {
            path,
            code: "unknown_language",
            message: `${label} no es un idioma disponible (se recibió "${value}").`,
            expected: allowed,
          },
        ];
      }
      if (path === "menu.buttonMode") {
        if (typeof value !== "string") {
          return [{ path, code: "invalid_type", message: `${label} debe ser un texto (se recibió ${describeValue(value)}).` }];
        }
        const allowed = (raw.values as string[]) ?? [...BUTTON_MODES];
        return [
          {
            path,
            code: "unknown_button_mode",
            message: `${label} no es un modo de botón disponible (se recibió "${value}").`,
            expected: allowed,
          },
        ];
      }
      if (path === "plan") {
        if (typeof value !== "string") {
          return [{ path, code: "invalid_type", message: `${label} debe ser un texto (se recibió ${describeValue(value)}).` }];
        }
        const allowed = (raw.values as string[]) ?? [...PLANS];
        return [
          {
            path,
            code: "unknown_plan",
            message: `${label} no es un plan disponible (se recibió "${value}").`,
            expected: allowed,
          },
        ];
      }
      if (path === "menu.currency") {
        if (typeof value !== "string") {
          return [{ path, code: "invalid_type", message: `${label} debe ser un texto (se recibió ${describeValue(value)}).` }];
        }
        const allowed = (raw.values as string[]) ?? [...CURRENCIES];
        return [
          {
            path,
            code: "unknown_currency",
            message: `${label} no es una moneda disponible (se recibió "${value}").`,
            expected: allowed,
          },
        ];
      }
      return [{ path, code: "invalid_value", message: `${label} no es válido.` }];
    }
    default:
      return [{ path, code: "invalid_value", message: `${label} no es válido.` }];
  }
}

const byPathThenCode = (a: ValidationError, b: ValidationError) =>
  a.path < b.path ? -1 : a.path > b.path ? 1 : a.code < b.code ? -1 : a.code > b.code ? 1 : 0;

// ---------- Reglas cruzadas (segunda pasada) ----------
// Zod no ejecuta las reglas de objeto cuando un campo ya falló por tipo o por campo desconocido
// (comprobado en T1), así que se evalúan aparte sobre los datos crudos, tolerando cualquier forma.
const ALWAYS_SECTIONS = ["#inicio", "#nosotros", "#menu", "#contacto"];
// Anclas de las secciones fijas: ninguna categoría puede usarlas, aunque la sección no exista con esos datos.
const RESERVED_ANCHORS = ["inicio", "nosotros", "menu", "galeria", "ubicacion", "contacto"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Ancla de una categoría: sin tildes (NFD sin marcas), minúsculas, grupos de símbolos/espacios → "-", sin "-" en los extremos.
// Es la misma normalización que usa la regla de nombres repetidos (la 002 la reutiliza para el HTML).
export function categoryAnchor(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Nombre de categoría comparable: NFC, sin tildes, minúsculas y espacios colapsados.
const categoryKey = (name: string) =>
  name.normalize("NFC").normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();

function crossRules(data: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!isRecord(data)) return errors;

  // RF-7: al menos un email o un teléfono.
  const contact = data.contact;
  if (isRecord(contact) && contact.email === undefined && contact.phone === undefined) {
    errors.push({
      path: "contact",
      code: "missing_contact_method",
      message: 'Debe indicarse al menos un email o un teléfono en "contact".',
    });
  }

  const menu = isRecord(data.menu) ? data.menu : {};
  const categories = Array.isArray(menu.categories) ? menu.categories : [];
  // Moneda del menú para la regla de decimales: ausente = ARS; inválida = null (no se evalúa la regla,
  // solo se informa el error de la moneda).
  const rawCurrency = menu.currency;
  const currencyCode: Currency | null =
    rawCurrency === undefined ? "ARS" : typeof rawCurrency === "string" && (CURRENCIES as readonly string[]).includes(rawCurrency) ? (rawCurrency as Currency) : null;

  const seenIds = new Map<string, string>();
  const firstName = new Map<string, number>();
  const firstAnchor = new Map<string, number>();
  let totalDishes = 0;
  let featured = 0;
  categories.forEach((category, i) => {
    if (!isRecord(category)) return;
    const at = `menu.categories[${i}]`;

    // RF-3: categoría con platos, nombre y ancla únicos.
    if (Array.isArray(category.dishes) && category.dishes.length === 0) {
      errors.push({
        path: `${at}.dishes`,
        code: "empty_category",
        message: `La categoría ${typeof category.name === "string" ? `"${category.name}" ` : ""}(${at}) no tiene platos: añade al menos uno.`,
      });
    }
    if (typeof category.name === "string") {
      const key = categoryKey(category.name);
      const first = firstName.get(key);
      if (key !== "" && first !== undefined) {
        errors.push({
          path: `${at}.name`,
          code: "duplicate_category",
          message: `El campo "${at}.name" repite la categoría de menu.categories[${first}] (los nombres se comparan sin distinguir mayúsculas, tildes ni espacios sobrantes).`,
        });
      } else {
        if (key !== "") firstName.set(key, i);
        const anchor = categoryAnchor(category.name);
        if (anchor === "") {
          errors.push({
            path: `${at}.name`,
            code: "empty_category_anchor",
            message: `El campo "${at}.name" no deja un ancla válida: usa al menos una letra o un número.`,
          });
        } else if (RESERVED_ANCHORS.includes(anchor)) {
          errors.push({
            path: `${at}.name`,
            code: "duplicate_category_anchor",
            message: `El campo "${at}.name" da el ancla "${anchor}", que ya usa una sección fija de la web (${RESERVED_ANCHORS.join(", ")}).`,
          });
        } else {
          const other = firstAnchor.get(anchor);
          if (other === undefined) firstAnchor.set(anchor, i);
          else {
            errors.push({
              path: `${at}.name`,
              code: "duplicate_category_anchor",
              message: `El campo "${at}.name" da el ancla "${anchor}", que ya usa menu.categories[${other}].`,
            });
          }
        }
      }
    }

    const dishes = Array.isArray(category.dishes) ? category.dishes : [];
    totalDishes += dishes.length;
    dishes.forEach((dish, j) => {
      if (!isRecord(dish)) return;
      const dishAt = `${at}.dishes[${j}]`;
      if (dish.featured === true) featured++;

      // RF-6: en una moneda sin decimales (CLP y COP) el precio no los lleva. Si el precio ya falla
      // "más de 2 decimales" no se repite el error.
      if (currencyCode !== null && CURRENCY_DECIMALS[currencyCode] === 0 && typeof dish.price === "number" && Number.isFinite(dish.price)) {
        const cents = dish.price * 100;
        const hasTwoDecimalsAtMost = Math.abs(cents - Math.round(cents)) <= 1e-6;
        if (hasTwoDecimalsAtMost && Math.abs(dish.price - Math.round(dish.price)) > 1e-6) {
          errors.push({
            path: `${dishAt}.price`,
            code: "price_currency_decimals",
            message: `El campo "${dishAt}.price" no admite decimales porque la moneda del menú es ${currencyCode}.`,
          });
        }
      }

      // RF-4: identificadores únicos en todo el menú.
      if (typeof dish.id === "string") {
        const first = seenIds.get(dish.id);
        if (first === undefined) seenIds.set(dish.id, dishAt);
        else {
          errors.push({
            path: `${dishAt}.id`,
            code: "duplicate_id",
            message: `El campo "${dishAt}.id" repite el identificador "${dish.id}" de ${first}.`,
          });
        }
      }
    });
  });
  if (totalDishes > MAX_DISHES) {
    errors.push({
      path: "menu",
      code: "too_many",
      message: `El menú tiene ${totalDishes} platos; el máximo es ${MAX_DISHES} entre todas las categorías.`,
    });
  }

  if (featured > MAX_FEATURED) {
    errors.push({
      path: "menu",
      code: "too_many_featured",
      message: `El menú tiene ${featured} platos destacados (featured); el máximo es ${MAX_FEATURED} en todo el menú.`,
    });
  }

  // Plan y página libre van juntos. Un plan inválido ya lo informa el esquema.
  if (data.plan === "negocio" && data.page === undefined) {
    errors.push({ path: "page", code: "plan_requires_page", message: 'El plan "negocio" exige la página libre "page".' });
  } else if (data.page !== undefined && (data.plan === undefined || data.plan === "catalogo")) {
    errors.push({
      path: "page",
      code: "page_requires_plan",
      message: 'El campo "page" solo se admite con el plan "negocio" (indica "plan": "negocio").',
    });
  }

  // RF-11: los enlaces internos solo apuntan a secciones que existirán con estos datos.
  const available = [...ALWAYS_SECTIONS];
  if (Array.isArray(data.gallery) && data.gallery.length > 0) available.push("#galeria");
  if ((Array.isArray(data.schedule) && data.schedule.length > 0) || isRecord(data.location)) available.push("#ubicacion");
  available.sort();
  const hero = isRecord(data.hero) ? data.hero : {};
  for (const key of ["ctaPrimary", "ctaSecondary"] as const) {
    const button = hero[key];
    if (!isRecord(button)) continue;
    const href = button.href;
    if (typeof href === "string" && /^#[a-z0-9-]+$/.test(href) && !available.includes(href)) {
      errors.push({
        path: `hero.${key}.href`,
        code: "unknown_anchor",
        message: `El campo "hero.${key}.href" apunta a ${href}, una sección que no existirá con estos datos.`,
        expected: available,
      });
    }
  }

  return errors;
}

// Máximo de elementos de las listas. Se comprueba aquí y no con el `.max()` de Zod: Zod no valida los
// elementos de una lista que ya falla su `.max()`, y el informe tiene que traer también los errores de esos elementos.
function listLimits(data: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!isRecord(data)) return errors;
  for (const path of Object.keys(LIST_LIMITS) as ListPath[]) {
    const value = path.split(".").reduce<unknown>((node, key) => (isRecord(node) ? node[key] : undefined), data);
    const max = LIST_LIMITS[path];
    if (Array.isArray(value) && value.length > max) {
      errors.push({ path, code: "too_many", message: `La lista "${path}" admite como máximo ${max} elemento(s).` });
    }
  }
  return errors;
}

export function validateSite(data: unknown): ValidationReport {
  const result = relaxedSiteSchema.safeParse(data);
  const errors = result.success
    ? []
    : result.error.issues.flatMap((issue) => toErrors(issue as Issue, data));
  errors.push(...listLimits(data), ...crossRules(data));

  if (errors.length === 0) {
    return { ok: true, schemaVersion: SCHEMA_VERSION, errors: [] };
  }
  errors.sort(byPathThenCode);
  // Un mismo problema se informa una sola vez por ruta y código, aunque lo detecten a la vez el esquema y una regla.
  const seen = new Set<string>();
  const unique = errors.filter((e) => {
    const key = `${e.path}|${e.code}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return { ok: false, schemaVersion: SCHEMA_VERSION, errors: unique };
}

// Texto legible para personas. Los mismos datos están en el informe estructurado.
export function formatReport(report: ValidationReport): string {
  if (report.ok) return `Datos válidos (contrato ${report.schemaVersion}).`;
  const lines = [
    `Datos inválidos (contrato ${report.schemaVersion}): ${report.errors.length} error(es).`,
  ];
  for (const e of report.errors) {
    const where = e.path === "" ? "(raíz)" : e.path;
    const extra = e.expected && e.expected.length > 0 ? ` Valores permitidos: ${e.expected.join(", ")}.` : "";
    lines.push(`  - ${where} [${e.code}] ${e.message}${extra}`);
  }
  return lines.join("\n");
}
