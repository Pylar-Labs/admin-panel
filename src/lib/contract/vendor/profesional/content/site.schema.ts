// GENERADO por scripts/sync-contract.mjs desde ../template-profesional/src/content/site.schema.ts — NO EDITAR (npm run contract:sync).
/* eslint-disable @typescript-eslint/no-unused-vars -- código copiado tal cual del template */
// Esquema del contrato de datos del sitio (spec 001). Fuente de verdad de campos, reglas y versión.
// Nota: este archivo lo importan también scripts de Node (type stripping): solo `import type`,
// extensiones `.ts` en rutas relativas, sin enums ni alias `@/`.
import { z } from "zod/v4";
import { iconPaths } from "../lib/icons.ts";
import { LANGUAGES, UI_TEXT } from "./ui-text.ts";
import type { Language } from "./ui-text.ts";
import { CURRENCIES, CURRENCY_DECIMALS } from "./price-format.ts";
import type { Currency } from "./price-format.ts";

export const SCHEMA_VERSION = "1.1";

export const CHANGELOG: { version: string; changes: string[] }[] = [
  {
    version: "1.1",
    changes: [
      "Nuevo campo opcional `analytics`: `ga4Id` (Google Analytics 4) y `metaPixelId` (Meta Pixel), cada uno opcional y con formato estricto (`invalid_analytics_id`). Con alguno de los dos la web muestra el aviso de cookies y no carga nada de Google ni de Meta hasta que el visitante acepta. Sin el campo, o vacío, la web no cambia. Los datos 1.0 siguen siendo válidos.",
    ],
  },
  {
    version: "1.0",
    changes: [
      "Contrato propio del template de profesional independiente. Parte del contrato 2.3 de `template-landing` (que ya incluía `language`, `sections`, `about.stats` y `productGridConfig.currency`) y evoluciona aparte: su numeración empieza en 1.0 y no sigue la de la landing.",
      "Nuevo campo obligatorio `specialty`: la especialidad del profesional (hasta 80 caracteres, una sola línea). Los datos de la base 2.3 sin este campo se rechazan con el error `required`.",
      "Nuevo campo opcional `hero.photo`: foto profesional del hero, con `src` (URL http/https) y `alt` (texto alternativo, hasta 80 caracteres), ambos obligatorios si existe `hero.photo`.",
      "`about` pasa de obligatorio a opcional (\"Sobre mí\"): sin `about` la sección no existe y el ancla `#sobre-mi` deja de estar disponible. Si existe, `title` y `body` siguen siendo obligatorios.",
      "Nuevos campos opcionales `about.education` y `about.experience`: de 0 a 8 elementos cada una, con `title` (hasta 80 caracteres, obligatorio), `place` (hasta 80) y `period` (hasta 40) opcionales.",
      "El límite de `services[].description` sube de 500 a 1500 caracteres (admite saltos de línea). El resto de las descripciones y textos largos siguen en 500.",
      "Nuevo campo opcional `booking.calcomUrl`: URL de reserva de Cal.com, `https://cal.com/...` o `https://<subdominio>.cal.com/...` con una ruta (sin puerto, usuario ni contraseña, hasta 2000 caracteres). Se admite `cal.com` y cualquier subdominio `*.cal.com`; se rechazan el puerto explícito (también `:443`), la ruta vacía, las rutas que empiezan por `//`, la barra invertida y los caracteres de control o bidi. Cualquier otro valor se rechaza con el error `invalid_calcom_url`. Sin este campo no hay nada de Cal.com (add-on, no incluido en el plan base).",
      "Nuevo campo opcional `pages`: `services`, `about` y `contact` (verdadero/falso) indican qué secciones van en una página propia además de Inicio. Sin `pages` la web es de una sola página. `#servicios`, `#sobre-mi` y `#contacto` son el ID lógico de cada sección: si `pages` la pone en su propia página, el template traduce el enlace a esa página, y la validación sigue aceptando el ancla. `pages.about: true` exige que exista `about` (error `required` en `pages.about`).",
      "`contact.address` se usa también para el mapa de la sección de contacto: sin dirección no hay mapa. `products` y `productGridConfig` se mantienen opcionales como en la base.",
      "Textos de interfaz adaptados al nicho (es, en, pt) con claves nuevas: botón de turno, título del mapa y títulos de formación y experiencia. El menú nombra la sección `about` como \"Sobre mí\".",
    ],
  },
];

// Códigos de error estables que puede devolver la validación (RF-6). Se publican en la documentación.
export const ERROR_CODES: { code: string; meaning: string }[] = [
  { code: "required", meaning: "Falta un campo obligatorio." },
  { code: "invalid_type", meaning: "El valor no es del tipo esperado (texto, número, lista, objeto o verdadero/falso)." },
  { code: "empty", meaning: "Texto vacío o solo con espacios." },
  { code: "too_long", meaning: "Texto más largo que el máximo permitido." },
  { code: "line_break", meaning: "Salto de línea donde solo se admite una línea." },
  { code: "too_few", meaning: "Lista con menos elementos que el mínimo." },
  { code: "too_many", meaning: "Lista con más elementos que el máximo." },
  { code: "unrecognized_field", meaning: "Campo que no forma parte del contrato." },
  { code: "invalid_whatsapp", meaning: "WhatsApp con formato inválido (solo dígitos con código de país, de 8 a 15)." },
  { code: "invalid_phone", meaning: "Teléfono con formato inválido (8 a 15 dígitos; solo +, espacios, guiones y paréntesis)." },
  { code: "invalid_email", meaning: "Email con formato inválido o de más de 254 caracteres." },
  { code: "unknown_icon", meaning: "Ícono que no está disponible; `expected` lista los permitidos." },
  { code: "unknown_language", meaning: "Idioma que el template no incluye (solo `es`, `en` y `pt`, escritos exactos); `expected` lista los permitidos." },
  { code: "unknown_currency", meaning: "Moneda que el template no incluye (solo ARS, USD, EUR, BRL, MXN, CLP, COP, PEN y UYU, escritas exactas); `expected` lista las permitidas." },
  { code: "price_not_positive", meaning: "Precio igual o menor que 0." },
  { code: "price_too_high", meaning: "Precio mayor que 99.999.999,99." },
  { code: "price_too_many_decimals", meaning: "Precio con más de 2 decimales." },
  { code: "price_currency_decimals", meaning: "Precio con decimales en una moneda que no los usa (CLP y COP); el mensaje nombra la moneda." },
  { code: "invalid_rating", meaning: "Valoración que no es un entero de 1 a 5." },
  { code: "invalid_id", meaning: "Identificador de producto con caracteres no permitidos o fuera de 1 a 60." },
  { code: "invalid_url", meaning: "URL que no es http/https completa, con espacios, con credenciales o de más de 2000 caracteres." },
  { code: "invalid_calcom_url", meaning: "URL de Cal.com que no es `https://cal.com/...` ni `https://<subdominio>.cal.com/...` con ruta, o que lleva puerto, usuario, contraseña, espacios, barra invertida, caracteres de control o bidi, ruta vacía o que empieza por `//`, o de más de 2000 caracteres." },
  { code: "invalid_analytics_id", meaning: "Identificador de analítica con formato inválido: `ga4Id` es `G-` y de 4 a 20 letras mayúsculas o números; `metaPixelId`, solo dígitos, de 5 a 20." },
  { code: "invalid_anchor", meaning: "Ancla interna con formato inválido (minúsculas, números y guiones)." },
  { code: "missing_contact_method", meaning: "Falta un email o un teléfono además del WhatsApp." },
  { code: "duplicate_id", meaning: "Identificador de producto repetido." },
  { code: "inconsistent_category", meaning: "Categoría escrita distinto (mayúsculas o espacios) que otra ya usada." },
  { code: "too_many_categories", meaning: "Más de 12 categorías distintas." },
  { code: "unknown_anchor", meaning: "Botón que apunta a una sección que no existirá con estos datos; `expected` lista las disponibles." },
  { code: "invalid_value", meaning: "Valor no válido por otra razón." },
];

// Reglas que relacionan varios campos (no caben en un JSON Schema). Se publican en la documentación.
export const CROSS_RULES: { code: string; rule: string }[] = [
  { code: "missing_contact_method", rule: "En `contact` debe haber al menos un email o un teléfono, además del WhatsApp." },
  { code: "required", rule: "El precio de cada producto es obligatorio si el catálogo muestra precios (por defecto sí); la categoría, si el catálogo agrupa por categoría." },
  { code: "duplicate_id", rule: "Los identificadores de producto no se repiten." },
  { code: "inconsistent_category", rule: "Dos categorías que difieren solo en mayúsculas o espacios se rechazan: hay que escribirlas igual." },
  { code: "too_many_categories", rule: "Hasta 12 categorías distintas." },
  { code: "unknown_anchor", rule: "Los botones solo enlazan a secciones que existen con esos datos: `#inicio`, `#servicios` y `#contacto` siempre; `#sobre-mi` solo con `about`; `#productos` solo con productos; las anclas de servicios, Sobre mí y contacto valen también cuando `pages` pone esa sección en su propia página (ID lógico de la sección); `#testimonios` solo con testimonios." },
  { code: "required", rule: "`pages.about: true` exige que exista `about`: no hay página de Sobre mí sin contenido." },
  { code: "price_currency_decimals", rule: "En CLP y COP (monedas sin decimales) los precios no llevan decimales; se comprueba también si los precios están ocultos. Sin `productGridConfig.currency` la moneda es ARS." },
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

const Label = plainText(40, false); // etiquetas: botones, categoría, rol, destacados
const Short = plainText(80, false); // nombres y titulares
const StatValue = plainText(10, false); // valor de una cifra ("+14", "100%")
const Subtitle = plainText(200, false); // subtítulo de sección
const Long = plainText(500, true); // descripciones y textos largos
const Detailed = plainText(1500, true); // descripción de un servicio
const Address = plainText(150, false);

// Títulos neutros (sin rubro) de las secciones cuando los datos no traen uno (spec 003, RF-9).
export const DEFAULT_SECTION_TITLES = {
  services: "Servicios",
  products: "Productos",
  testimonials: "Testimonios",
  contact: "Contacto",
} as const;
export type SectionKey = keyof typeof DEFAULT_SECTION_TITLES;

// Texto de un valor por defecto en los tres idiomas, para la documentación del contrato:
// `"Servicios" (es), "Services" (en), "Serviços" (pt)`.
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

// RF-23: la lista de íconos se deriva de icons.ts (única fuente).
const ICON_NAMES = Object.keys(iconPaths);
const Icon = z.string().check((ctx) => {
  if (!ICON_NAMES.includes(ctx.value)) reject(ctx, "unknown_icon", { expected: ICON_NAMES });
});

// RF-24: número finito > 0, hasta 2 decimales, máximo 99.999.999,99.
const MAX_PRICE = 99999999.99;
const Price = z.number().check((ctx) => {
  const value = ctx.value;
  if (value <= 0) return reject(ctx, "price_not_positive");
  if (value > MAX_PRICE) return reject(ctx, "price_too_high");
  const cents = value * 100;
  if (Math.abs(cents - Math.round(cents)) > 1e-4) reject(ctx, "price_too_many_decimals");
});

// RF-25: entero de 1 a 5.
const Rating = z.number().check((ctx) => {
  if (!Number.isInteger(ctx.value) || ctx.value < 1 || ctx.value > 5) reject(ctx, "invalid_rating");
});

// RF-29: solo minúsculas, números y guiones, de 1 a 60 caracteres.
const ProductId = z.string().check((ctx) => {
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

// RF-26, RF-27: enlace de botón = URL http/https o ancla interna en minúsculas (#contacto).
const Link = z.string().check((ctx) => {
  if (ctx.value.startsWith("#")) {
    if (!/^#[a-z0-9-]+$/.test(ctx.value)) reject(ctx, "invalid_anchor");
  } else if (!isHttpUrl(ctx.value)) {
    reject(ctx, "invalid_url");
  }
});

// D2/D5: reserva de Cal.com: `https://cal.com/<ruta>` o `https://<sub>.cal.com/<ruta>`. Se valida la cadena original
// (no la URL normalizada): sin puerto (ni `:443`), sin usuario ni contraseña, ruta no vacía y sin `//` inicial, sin
// barra invertida, espacios, caracteres de control ni de dirección de texto (bidi).
const CALCOM_URL = /^https:\/\/(?:[a-z0-9-]+\.)*cal\.com\/(?!\/)[^\s\\\u0000-\u001F\u007F-\u009F\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]+$/i;
const CalcomUrl = z.string().check((ctx) => {
  if (ctx.value.length > MAX_URL_LENGTH || !CALCOM_URL.test(ctx.value)) reject(ctx, "invalid_calcom_url");
});

// Analítica: formato estricto porque el identificador acaba en la web publicada y lo usa un script.
const Ga4Id = z.string().check((ctx) => {
  if (!/^G-[A-Z0-9]{4,20}$/.test(ctx.value)) reject(ctx, "invalid_analytics_id");
});
const MetaPixelId = z.string().check((ctx) => {
  if (!/^[0-9]{5,20}$/.test(ctx.value)) reject(ctx, "invalid_analytics_id");
});

// ---------- Estructura ----------
// Cada campo lleva su descripción: es la documentación del contrato (RF-35) y alimenta el
// JSON Schema y el Markdown generados en `docs/`.
const Button = z.strictObject({
  label: Label.describe("Texto del botón. Máximo 40 caracteres, una sola línea."),
  href: Link.describe(
    "Destino del botón: URL completa http/https o ancla interna en minúsculas (por ejemplo #contacto) a una sección que exista con estos datos. `#servicios`, `#sobre-mi` y `#contacto` son el ID lógico de cada sección: si `pages` la pone en su propia página, el template traduce el enlace a esa página, y la validación sigue aceptando el ancla.",
  ),
});

const Photo = z.strictObject({
  src: HttpUrl.describe("URL de la foto (http o https)."),
  alt: Short.describe("Texto alternativo de la foto, para lectores de pantalla. Máximo 80 caracteres, una sola línea."),
});

const Hero = z.strictObject({
  headline: Short.describe("Titular principal de la web. Máximo 80 caracteres, una sola línea."),
  subheadline: Long.describe("Subtítulo bajo el titular. Máximo 500 caracteres."),
  ctaPrimary: Button.describe("Botón principal (obligatorio)."),
  ctaSecondary: Button.optional().describe("Botón secundario (opcional). Si se incluye, lleva etiqueta y destino."),
  photo: Photo.optional().describe("Foto profesional del hero (opcional). Sin foto no se muestra ninguna. Si se incluye, lleva `src` y `alt`."),
});

const Stat = z.strictObject({
  value: StatValue.describe('Valor de la cifra, por ejemplo "+14", "100%" o "24/7". Máximo 10 caracteres, una sola línea. Obligatorio junto con `label`.'),
  label: Label.describe('Descripción de la cifra, por ejemplo "años de experiencia". Máximo 40 caracteres, una sola línea. Obligatoria junto con `value`.'),
});

// Máximo de elementos de cada lista (spec 013). Es la única fuente de estos números.
// Zod no valida los elementos de un array que ya falla su `.max()`, así que el esquema con el que se valida
// (`relaxed`) no lleva `.max()` y el máximo se comprueba aparte en `listLimits`; el esquema exportado (`siteSchema`)
// sí lo lleva, para que el esquema JSON y la documentación conserven `maxItems`. Una lista nueva con máximo
// se añade aquí y se construye con `list()`.
const LIST_LIMITS = {
  "about.stats": 3,
  "about.highlights": 5,
  "about.education": 8,
  "about.experience": 8,
  services: 8,
  testimonials: 9,
  products: 60,
} as const;
type ListPath = keyof typeof LIST_LIMITS;

function list<T extends z.ZodType>(item: T, path: ListPath, relaxed: boolean, min?: number) {
  const array = min === undefined ? z.array(item) : z.array(item).min(min);
  return relaxed ? array : array.max(LIST_LIMITS[path]);
}

const Credential = z.strictObject({
  title: Short.describe("Título o cargo. Máximo 80 caracteres, una sola línea."),
  place: Short.optional().describe("Institución o lugar (opcional). Máximo 80 caracteres, una sola línea."),
  period: Label.optional().describe('Período o año (opcional), por ejemplo "2008-2013". Máximo 40 caracteres, una sola línea.'),
});

const buildAbout = (relaxed: boolean) =>
  z.strictObject({
    title: Short.describe('Título de la sección "Sobre mí". Máximo 80 caracteres.'),
    body: Long.describe('Texto de la sección "Sobre mí". Máximo 500 caracteres.'),
    education: list(Credential, "about.education", relaxed)
      .optional()
      .describe("Formación (opcional): hasta 8 elementos. Lista vacía equivale a ausente."),
    experience: list(Credential, "about.experience", relaxed)
      .optional()
      .describe("Experiencia (opcional): hasta 8 elementos. Lista vacía equivale a ausente."),
    stats: list(Stat, "about.stats", relaxed)
      .optional()
      .describe(
        'Cifras de "Sobre mí" (opcional): hasta 3, la primera se muestra destacada. Sin cifras no se muestra la tarjeta de cifras. Lista vacía equivale a ausente. Nunca se muestra una cifra que no esté aquí.',
      ),
    highlights: list(Label, "about.highlights", relaxed)
      .optional()
      .describe("Destacados breves (opcional): hasta 5, de 40 caracteres como máximo cada uno. Lista vacía equivale a ausente."),
  });

const Contact = z.strictObject({
  whatsapp: Whatsapp.describe(
    "WhatsApp de contacto: solo dígitos con código de país (de 8 a 15), sin +, espacios ni guiones. Lo usan el botón flotante, el contacto y las consultas de cada producto.",
  ),
  email: Email.optional().describe("Email de contacto. Formato válido, máximo 254 caracteres. Obligatorio si no hay teléfono."),
  phone: Phone.optional().describe(
    "Teléfono de contacto. De 8 a 15 dígitos; admite +, espacios, guiones y paréntesis; se muestra tal cual. Obligatorio si no hay email.",
  ),
  address: Address.optional().describe("Dirección (opcional). Máximo 150 caracteres, una sola línea. Con ella se muestra el mapa de contacto; sin dirección no hay mapa."),
});

const Social = z.strictObject({
  instagram: HttpUrl.optional().describe("URL de Instagram (opcional). http o https, hasta 2000 caracteres, sin usuario ni contraseña."),
  facebook: HttpUrl.optional().describe("URL de Facebook (opcional). http o https, hasta 2000 caracteres, sin usuario ni contraseña."),
});

const Service = z.strictObject({
  icon: Icon.describe(`Ícono del servicio. Uno de: ${ICON_NAMES.join(", ")}.`),
  title: Short.describe("Título del servicio. Máximo 80 caracteres."),
  description: Detailed.describe("Descripción del servicio. Máximo 1500 caracteres; admite saltos de línea."),
});

const Testimonial = z.strictObject({
  name: Short.describe("Nombre de quien opina. Máximo 80 caracteres."),
  role: Label.optional().describe("Rol o relación con el negocio (opcional). Máximo 40 caracteres."),
  text: Long.describe("Texto del testimonio. Máximo 500 caracteres."),
  rating: Rating.describe("Valoración: número entero de 1 a 5."),
});

const Product = z.strictObject({
  id: ProductId.describe("Identificador único del producto: solo minúsculas, números y guiones, de 1 a 60 caracteres."),
  name: Short.describe("Nombre del producto. Máximo 80 caracteres."),
  description: Long.describe("Descripción del producto. Máximo 500 caracteres."),
  image: HttpUrl.describe("URL de la imagen del producto (http o https)."),
  price: Price.optional().describe(
    "Precio: número mayor que 0, hasta 2 decimales, máximo 99.999.999,99. Obligatorio si el catálogo muestra precios. Se muestra con el formato estándar de la moneda del catálogo (`productGridConfig.currency`, por defecto ARS) y del idioma de la web, con los decimales de esa moneda. En CLP y COP no admite decimales.",
  ),
  category: Label.optional().describe(
    "Categoría (opcional). Máximo 40 caracteres. Obligatoria si el catálogo agrupa por categoría; hasta 12 distintas y escritas siempre igual.",
  ),
});

// Título y subtítulo opcionales de una sección. Si la sección no se muestra (por ejemplo, productos
// sin productos), se aceptan y no tienen efecto.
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
  services: heading("services", "servicios").optional(),
  products: heading("products", "productos").optional(),
  testimonials: heading("testimonials", "testimonios").optional(),
  contact: heading("contact", "contacto").optional(),
});

const Booking = z.strictObject({
  calcomUrl: CalcomUrl.describe("URL de reserva de Cal.com: `https://cal.com/<ruta>` o `https://<subdominio>.cal.com/<ruta>`, sin puerto (tampoco :443), usuario ni contraseña, hasta 2000 caracteres."),
});

const Pages = z.strictObject({
  services: z.boolean().optional().describe("Servicios en una página propia (por defecto no: va en Inicio)."),
  about: z.boolean().optional().describe("Sobre mí en una página propia (por defecto no). Exige que exista `about`."),
  contact: z.boolean().optional().describe("Contacto en una página propia (por defecto no: va en Inicio)."),
});

const Analytics = z.strictObject({
  ga4Id: Ga4Id.optional().describe("Identificador de Google Analytics 4 (opcional): `G-` y de 4 a 20 letras mayúsculas o números."),
  metaPixelId: MetaPixelId.optional().describe("Identificador de Meta Pixel (opcional): solo dígitos, de 5 a 20."),
});

const CatalogConfig = z.strictObject({
  showPrice: z.boolean().optional().describe("Mostrar los precios (por defecto sí)."),
  currency: z
    .enum(CURRENCIES)
    .optional()
    .describe(
      "Moneda de los precios del catálogo (opcional): ARS, USD, EUR, BRL, MXN, CLP, COP, PEN o UYU, escritas exactas. Por defecto ARS. CLP y COP no usan decimales. Sin productos no tiene efecto.",
    ),
  ctaLabel: Label.optional().describe(
    `Texto del botón de consulta de cada producto. Máximo 40 caracteres. Por defecto, según el idioma: ${inEachLanguage((ui) => ui.catalog.cta)}.`,
  ),
  groupByCategory: z.boolean().optional().describe("Agrupar los productos por categoría (por defecto no)."),
});

const buildSiteSchema = (relaxed: boolean) => z.strictObject({
  language: z
    .enum(LANGUAGES)
    .optional()
    .describe(
      "Idioma de la interfaz fija de la web (opcional): `es` (español), `en` (inglés) o `pt` (portugués de Brasil), escritos exactos. Por defecto `es`. Cambia el menú, el formulario, los botones, el pie, las tarjetas de contacto, los `aria-label`, los mensajes de WhatsApp, los títulos neutros de sección y la etiqueta por defecto del botón de producto. No traduce lo que escribe el cliente.",
    ),
  name: Short.describe("Nombre del profesional o del consultorio. Máximo 80 caracteres, una sola línea."),
  specialty: Short.describe('Especialidad del profesional (obligatoria), por ejemplo "Kinesiología deportiva". Máximo 80 caracteres, una sola línea.'),
  tagline: Short.describe("Eslogan del negocio. Máximo 80 caracteres, una sola línea."),
  description: Long.describe("Descripción del negocio (también para buscadores). Máximo 500 caracteres."),
  hero: Hero.describe("Sección inicial de la web (obligatoria)."),
  about: buildAbout(relaxed).optional().describe('Sección "Sobre mí" (opcional): sin ella no se muestra la sección.'),
  contact: Contact.describe("Datos de contacto (obligatorio): WhatsApp y al menos un email o un teléfono."),
  booking: Booking.optional().describe("Reserva de turnos con Cal.com (opcional, add-on no incluido en el plan base). Sin este campo no aparece nada de Cal.com."),
  pages: Pages.optional().describe("Páginas propias además de Inicio (opcional). Sin `pages` la web es de una sola página con todas las secciones. `#servicios`, `#sobre-mi` y `#contacto` son el ID lógico de cada sección: si `pages` la pone en su propia página, el template traduce el enlace a esa página, y la validación sigue aceptando el ancla."),
  social: Social.optional().describe("Redes sociales (opcional). Solo Instagram y Facebook."),
  services: list(Service, "services", relaxed, 1).describe("Servicios que ofrece el profesional: de 1 a 8."),
  testimonials: list(Testimonial, "testimonials", relaxed)
    .optional()
    .describe("Testimonios (opcional): hasta 9. Lista vacía equivale a ausente: la sección no se muestra."),
  products: list(Product, "products", relaxed)
    .optional()
    .describe("Productos del catálogo (opcional): hasta 60. Lista vacía equivale a ausente: no hay catálogo."),
  productGridConfig: CatalogConfig.optional().describe(
    "Configuración del catálogo (opcional). Sin productos no tiene efecto. El catálogo usa siempre el WhatsApp de contacto.",
  ),
  sections: SectionHeadings.optional().describe(
    "Títulos y subtítulos de las secciones de servicios, productos, testimonios y contacto (opcional). Sin título cada sección muestra uno neutro; sin subtítulo no se muestra ninguno.",
  ),
  analytics: Analytics.optional().describe(
    "Medición de visitas (opcional). Con algún identificador la web muestra un aviso de cookies y solo carga Google Analytics o Meta Pixel si el visitante acepta. Vacío equivale a ausente.",
  ),
});

// Esquema del contrato, con los máximos de las listas (esquema JSON, documentación y tipo `SiteData`).
export const siteSchema = buildSiteSchema(false);
// Esquema con el que se valida: igual, pero sin el `.max()` de las listas, para informar también los errores de
// sus elementos. El máximo lo da `listLimits`.
const relaxedSiteSchema = buildSiteSchema(true);

export type SiteData = z.infer<typeof siteSchema>;

// ---------- Valores por defecto (RF-14) ----------
export const DEFAULT_CATALOG_CONFIG = {
  showPrice: true,
  ctaLabel: "Consultar por WhatsApp",
  groupByCategory: false,
} as const;

// Datos ya validados y completados: lo ausente equivale a vacío, para que las secciones lo omitan.
export type ResolvedSite = Omit<
  SiteData,
  "about" | "social" | "testimonials" | "products" | "productGridConfig" | "sections" | "language" | "analytics"
> & {
  // Solo existe si hay al menos un identificador.
  analytics?: SiteData["analytics"];
  // Idioma resuelto (es por defecto) y las traducciones de la interfaz fija en ese idioma.
  language: Language;
  ui: (typeof UI_TEXT)["es"];
  // Moneda del catálogo (ARS por defecto). Va en la raíz y no dentro de `productGridConfig` resuelto.
  currency: Currency;
  // `about.stats` puede faltar: no se inventan cifras; las plantillas lo tratan como lista vacía.
  // Sin `about` no hay sección "Sobre mí". `education` y `experience` pueden faltar: las plantillas los tratan como vacíos.
  about?: Omit<NonNullable<SiteData["about"]>, "highlights"> & { highlights: string[] };
  sections: Record<SectionKey, { title: string; subtitle?: string }>;
  social: NonNullable<SiteData["social"]>;
  testimonials: NonNullable<SiteData["testimonials"]>;
  products: NonNullable<SiteData["products"]>;
  productGridConfig: { showPrice: boolean; ctaLabel: string; groupByCategory: boolean };
};

// No modifica la entrada ni inventa contenido: completa la configuración del catálogo y los
// títulos neutros de las secciones, y sustituye lo ausente por vacío (destacados, listas). No rellena
// las cifras ni los subtítulos: lo que falta no se muestra.
export function applyDefaults(data: SiteData): ResolvedSite {
  const copy = structuredClone(data);
  const language: Language = copy.language ?? "es";
  const ui = UI_TEXT[language];
  // La moneda se resuelve aparte: no entra en `productGridConfig` resuelto (tests existentes lo comparan entero).
  const { currency: configCurrency, ...catalogRest } = copy.productGridConfig ?? {};
  const { about, analytics, ...rest } = copy;
  const currency: Currency = configCurrency ?? "ARS";
  const sections = {} as ResolvedSite["sections"];
  for (const key of Object.keys(DEFAULT_SECTION_TITLES) as SectionKey[]) {
    const given = copy.sections?.[key];
    sections[key] = { title: given?.title ?? ui.nav[key] };
    if (given?.subtitle !== undefined) sections[key].subtitle = given.subtitle;
  }
  return {
    ...rest,
    language,
    ui,
    currency,
    ...(about && { about: { ...about, highlights: about.highlights ?? [] } }),
    ...((analytics?.ga4Id || analytics?.metaPixelId) && { analytics }),
    sections,
    social: copy.social ?? {},
    testimonials: copy.testimonials ?? [],
    products: copy.products ?? [],
    productGridConfig: { ...DEFAULT_CATALOG_CONFIG, ctaLabel: ui.catalog.cta, ...catalogRest },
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

// Ruta de Zod (["products", 2, "price"]) a texto ("products[2].price").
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
  unknown_icon: (l) => `${l} no es un ícono disponible.`,
  price_not_positive: (l) => `${l} debe ser un número mayor que 0.`,
  price_too_high: (l) => `${l} no puede superar 99.999.999,99.`,
  price_too_many_decimals: (l) => `${l} admite hasta 2 decimales.`,
  invalid_rating: (l) => `${l} debe ser un número entero de 1 a 5.`,
  invalid_id: (l) => `${l} solo admite minúsculas, números y guiones (de 1 a 60 caracteres).`,
  invalid_url: (l) =>
    `${l} debe ser una URL completa que empiece por http:// o https:// (sin espacios, sin usuario ni contraseña, hasta 2000 caracteres).`,
  invalid_calcom_url: (l) =>
    `${l} debe ser una URL de Cal.com con la forma https://cal.com/<ruta> o https://<subdominio>.cal.com/<ruta> (sin espacios, puerto, usuario ni contraseña, hasta 2000 caracteres).`,
  invalid_analytics_id: (l) =>
    `${l} no es un identificador válido (Google Analytics: "G-" y de 4 a 20 letras mayúsculas o números; Meta Pixel: solo dígitos, de 5 a 20).`,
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
        return {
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
      if (path === "productGridConfig.currency") {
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
const MAX_CATEGORIES = 12;
const ALWAYS_SECTIONS = ["#inicio", "#servicios", "#contacto"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const normalizeCategory = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

function crossRules(data: unknown): ValidationError[] {
  const errors: ValidationError[] = [];
  if (!isRecord(data)) return errors;

  // RF-10: al menos un email o un teléfono.
  const contact = data.contact;
  if (isRecord(contact) && contact.email === undefined && contact.phone === undefined) {
    errors.push({
      path: "contact",
      code: "missing_contact_method",
      message: 'Debe indicarse al menos un email o un teléfono en "contact".',
    });
  }

  const products = Array.isArray(data.products) ? data.products : [];
  const testimonials = Array.isArray(data.testimonials) ? data.testimonials : [];
  const config = isRecord(data.productGridConfig) ? data.productGridConfig : {};
  const showPrice = config.showPrice !== false; // por defecto se muestran precios
  const groupByCategory = config.groupByCategory === true;
  // Moneda del catálogo para la regla de decimales: ausente = ARS; inválida = null (no se evalúa la regla,
  // solo se informa el error de la moneda).
  const rawCurrency = config.currency;
  const currencyCode: Currency | null =
    rawCurrency === undefined ? "ARS" : typeof rawCurrency === "string" && (CURRENCIES as readonly string[]).includes(rawCurrency) ? (rawCurrency as Currency) : null;

  const seenIds = new Map<string, number>();
  const firstCategory = new Map<string, string>();
  products.forEach((product, i) => {
    if (!isRecord(product)) return;
    const at = `products[${i}]`;

    // RF-13: precio y categoría condicionales.
    if (showPrice && product.price === undefined) {
      errors.push({
        path: `${at}.price`,
        code: "required",
        message: `El campo "${at}.price" es obligatorio porque el catálogo muestra precios.`,
      });
    }
    if (groupByCategory && product.category === undefined) {
      errors.push({
        path: `${at}.category`,
        code: "required",
        message: `El campo "${at}.category" es obligatorio porque el catálogo agrupa por categoría.`,
      });
    }

    // Spec 006 (RF-10): en una moneda sin decimales (CLP y COP) el precio no los lleva. Se comprueba siempre,
    // también con los precios ocultos. Si el precio ya falla "más de 2 decimales" no se repite el error.
    if (currencyCode !== null && CURRENCY_DECIMALS[currencyCode] === 0 && typeof product.price === "number" && Number.isFinite(product.price)) {
      const cents = product.price * 100;
      const hasTwoDecimalsAtMost = Math.abs(cents - Math.round(cents)) <= 1e-4;
      if (hasTwoDecimalsAtMost && Math.abs(product.price - Math.round(product.price)) > 1e-6) {
        errors.push({
          path: `${at}.price`,
          code: "price_currency_decimals",
          message: `El campo "${at}.price" no admite decimales porque la moneda del catálogo es ${currencyCode}.`,
        });
      }
    }

    // RF-29: identificadores únicos.
    if (typeof product.id === "string") {
      const first = seenIds.get(product.id);
      if (first === undefined) seenIds.set(product.id, i);
      else {
        errors.push({
          path: `${at}.id`,
          code: "duplicate_id",
          message: `El campo "${at}.id" repite el identificador "${product.id}" de products[${first}].`,
        });
      }
    }

    // RF-30: categorías escritas siempre igual.
    if (typeof product.category === "string" && product.category.trim() !== "") {
      const key = normalizeCategory(product.category);
      const first = firstCategory.get(key);
      if (first === undefined) firstCategory.set(key, product.category);
      else if (first !== product.category) {
        errors.push({
          path: `${at}.category`,
          code: "inconsistent_category",
          message: `La categoría "${product.category}" difiere de "${first}" solo en mayúsculas o espacios; escríbela igual en todos los productos.`,
        });
      }
    }
  });
  if (firstCategory.size > MAX_CATEGORIES) {
    errors.push({
      path: "products",
      code: "too_many_categories",
      message: `Hay ${firstCategory.size} categorías distintas; el máximo es ${MAX_CATEGORIES}.`,
    });
  }

  // D4: no hay página de Sobre mí sin `about`.
  const pages = isRecord(data.pages) ? data.pages : {};
  if (pages.about === true && !isRecord(data.about)) {
    errors.push({
      path: "pages.about",
      code: "required",
      message: 'El campo "pages.about" exige que exista "about": no hay página de Sobre mí sin contenido.',
    });
  }

  // RF-17: los enlaces internos solo apuntan a secciones que existirán con estos datos.
  const available = [...ALWAYS_SECTIONS];
  if (isRecord(data.about)) available.push("#sobre-mi");
  if (products.length > 0) available.push("#productos");
  if (testimonials.length > 0) available.push("#testimonios");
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

// Máximo de elementos de las listas (spec 013). Se comprueba aquí y no con el `.max()` de Zod: Zod no valida los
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
