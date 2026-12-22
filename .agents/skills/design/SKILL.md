---
name: design
description: "Define o revisa el diseño UX/UI: tres direcciones con maquetas navegables para elegir, y deja docs/design.md, las pantallas clave y la firma que valida design-check. Con UI ya hecha, audita lo actual y propone mejoras"
---
<!-- Generado por scripts/sync-codex.mjs desde .claude/: edita la fuente y vuelve a ejecutarlo. -->
Uso: `$design [nuevo | revisar | contexto opcional]`

NO escribas código de la aplicación. Este comando produce decisiones de diseño: `docs/design.md`, `docs/design/` y, con UI existente, un documento de feature de mejora. Es obligatorio en todo proyecto con interfaz (nuevo o adoptado); si `AGENTS.md` dice `Interfaz: no`, dilo y termina.

Lee `AGENTS.md`, `docs/constitution.md`, `docs/roadmap.md`, `MEMORY.md` y, si existe, `docs/design.md`. Contexto: lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)

Si la skill `frontend-design` está disponible (plugin oficial de Anthropic), úsala: proceso de dos pasadas (plan de tokens → revisión contra el brief → decidir) y su lista de patrones genéricos. Si no está, dilo y sigue con estas reglas.

## 0. Detectar la plataforma (adapta todo lo demás)
Mira el repo antes de preguntar y di qué detectaste:
- **Web** (por defecto): `package.json` con framework de UI, `index.html`, CSS.
- **Android móvil/tablet/plegable**: `build.gradle(.kts)` con `com.android.application` y Compose o vistas XML, `AndroidManifest.xml`.
- **Android TV**: lo anterior, más `android.software.leanback` o `LEANBACK_LAUNCHER` en el manifest, o dependencias `androidx.tv` / `androidx.leanback`.
- Si hay varias (p.ej. móvil + TV), trátalas por separado: un bloque por plataforma en `docs/design.md`, compartiendo marca (paleta base y tipografía).
- Si dudas, pregunta. Las secciones de proceso valen para cualquier plataforma; abajo van las reglas propias de Android (fuentes: [Material 3 en Compose](https://developer.android.com/develop/ui/compose/designsystems/material3), [Diseño para TV](https://developer.android.com/design/ui/tv/guides/foundations/design-for-tv), [Layouts de TV en Compose](https://developer.android.com/training/tv/playback/compose/layouts), [Window size classes](https://developer.android.com/develop/ui/compose/layouts/adaptive/window-size-classes)). Comprueba las cifras en la documentación vigente: las guías cambian.

### Reglas Android móvil / tablet / plegable
- En vez de CSS, el diseño se expresa como tema de Material 3: esquema de color (parte de 5 colores clave con paletas tonales; propón un color semilla y que se genere con Material Theme Builder), escala tipográfica (display, headline, title, body, label × large/medium/small), formas (extraSmall…extraLarge) y espaciado en `dp` (base 4 u 8). Tipografía en `sp`.
- Pregúntame y propón: ¿color dinámico (Android 12+, deriva del fondo de pantalla del usuario) o identidad de marca fija? Si dinámico, define un esquema de respaldo para versiones anteriores y dime que el color de marca dejará de ser constante.
- Tema claro y oscuro (`isSystemInDarkTheme()`), pares `primary`/`onPrimary` para contraste, áreas táctiles de 48 dp como mínimo, edge-to-edge.
- Adaptativo: decide por window size classes (compact/medium/expanded), no por `isTablet`. Propón qué pasa en cada clase (una columna, lista-detalle, navegación inferior vs. riel).
- Movimiento: duraciones y curvas del sistema de Material, un solo momento destacado, respetar la preferencia de animaciones del sistema.
- Verificación sin Chrome DevTools: capturas con emulador o dispositivo (`adb exec-out screencap -p`), previews de Compose, y revisa al menos teléfono, plegable/tablet y tema oscuro. Si no hay emulador, márcalo "no comprobado".

### Reglas Android TV (10 pies, mando a distancia)
- Principios de la guía oficial: el contenido manda, legible desde unos 3 m, navegación con D-pad con respuesta instantánea y clara, y dispositivo compartido (cuida la privacidad: nada personal a la vista por defecto).
- Zona segura (overscan): la guía de Compose sugiere ~5 % de margen (48 dp a los lados y 27 dp arriba y abajo) para lo que siempre debe verse; los fondos pueden llegar al borde.
- Foco: cada elemento interactivo alcanzable con el D-pad y con un estado de foco muy visible (no solo un cambio sutil de color: borde, escala o elevación), consistente en toda la app. Orden de foco lógico.
- Estructura: filas horizontales y rejillas verticales; evita barras de acción superiores, menús desplegables y gestos de deslizar como única vía.
- Texto grande y de alto contraste, poco texto, padding generoso en elementos interactivos. Propón escala tipográfica concreta y márcala "a validar en un televisor real": las cifras de la guía no son un mínimo oficial que yo haya verificado.
- Movimiento sobrio: el foco debe responder al instante; evita animaciones largas que retrasen la navegación.
- Verificación: emulador de Android TV con D-pad y, si se puede, un televisor real; la prueba de foco y de distancia no se sustituye con capturas. Si no pudiste, "no comprobado".
- Si migras de Leanback a Compose para TV, existe la skill oficial `tv/leanback-to-compose-tv-migration` en android/skills (ver README).

## 1. Elegir modo
- Sin código de UI (o `lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)` = `nuevo`): modo **nuevo** (sección 2).
- Con UI existente (componentes, CSS, Tailwind, plantillas) o `lo que la persona escribió junto a la invocación de esta skill (vacío si no escribió nada)` = `revisar`: modo **revisar** (sección 3), y sigue desde el paso 3 de la sección 2.
- Si `docs/design.md` ya existe, pregunta si reemplazarlo, ajustarlo o auditar la UI contra él.

## 2. Proceso (modo nuevo: tú propones, yo elijo)
1. **Brief**: parte de `AGENTS.md` y del roadmap. Pregunta solo lo que no conteste, máximo 5 preguntas, de UNA en UNA, con opciones (puedo contestar «tú decide»): quién la usa y en qué situación; qué debe transmitir (4-5 adjetivos a elegir); marca, logo o referencias que gusten o no; claro, oscuro o ambos; densidad aireada o compacta.
2. **Referencias**: mira productos reales del sector y anota qué hacen y qué se evita. Toma principios, no copies identidades ajenas. Opcionales: el `DESIGN.md` de un producto citado en [awesome-design-md](https://github.com/VoltAgent/awesome-design-md) (MIT, extraído de CSS público, sin garantía ni vínculo con las marcas) y Mobbin MCP (de pago). Si no pudiste mirar ninguna, «no comprobado».
3. **Tres direcciones** que difieran en estructura, tipografía, color y forma, no solo en paleta. Cada una: nombre y concepto, por qué encaja, qué la hace reconocible y qué evita; 4-6 colores con nombre y hex (fondo, superficie, texto, acentos, éxito/error); 1-2 familias gratuitas claramente distintas y su escala; espaciado (base 4 u 8), radios y elevación; movimiento.
4. **Maquetas** `docs/design/directions/a.html`, `b.html`, `c.html`: la misma pantalla real con contenido real, para comparar.
5. **Autocrítica**: capturas de a, b y c a 1440 y 375 px (en TV, además 1920×1080) con Chrome DevTools. Corrige lo que falle antes de enseñarlas; si no puedes capturar, «no comprobado».
6. **La persona elige**: presenta las rutas, tu recomendación y por qué. Elige una, mezcla o pide otras; itera hasta que apruebe.
7. **Sistema y pantallas clave**: `docs/design.md`, `docs/design/tokens.css`, `docs/design/mockups/<pantalla>.html` (3 como mínimo, sobre `../tokens.css`, con estados vacío, carga y error) y `docs/design/signature.json` (sección 4).
8. **Validar**: `node scripts/design-check.mjs` hasta que pase; después `node scripts/design-check.mjs --register`, que guarda la firma para que ningún otro proyecto la repita.

**Maquetas**: HTML/CSS autocontenido y navegable, con `<meta name="viewport">`, sin CDN salvo fuentes, sin imágenes falsas ni lorem ipsum.

**Base**: WCAG 2.2 (texto 4,5:1, no textual 3:1, objetivos de 24×24, foco visible y no tapado), color en OKLCH (en `signature.json`, hex), container queries; View Transitions solo como mejora progresiva.

**Movimiento** (web; valores de partida de la skill de Emil Kowalski, ajustables): `ease-out` en entradas y salidas, UI por debajo de ~300 ms, pulsación `scale(0.97)`, nunca desde `scale(0)` (~0.95 con opacidad), animar solo `transform` y `opacity`, hover solo bajo `@media (hover: hover)`, sin animar acciones de teclado frecuentes. `prefers-reduced-motion` es menos y más suave, no cero. UN momento orquestado; nada de fade-and-slide en cada sección.

**Clichés prohibidos** sin motivo escrito: crema + serif + terracota; casi negro + acento ácido; falso periódico; rejilla de tarjetas SaaS idénticas; etiquetas en mayúsculas con flechas; degradado morado.

### Lienzo
HTML por defecto: no instala nada y vale para Claude, Codex y OpenCode. Si la persona usa Figma o quiere un lienzo editable, pregúntalo una sola vez y usa el MCP conectado:
- **Penpot** (abierto): `claude mcp add --transport http penpot https://<dominio>/mcp/stream` o `codex mcp add penpot --url …`.
- **Figma remoto**: `claude plugin install figma@claude-plugins-official` o `codex mcp add figma --url https://mcp.figma.com/mcp`; escribe con `use_figma` y exige plan de pago y permiso de edición.

`docs/design.md` sigue siendo la fuente de verdad, y las salidas de la sección 4 son obligatorias con cualquier lienzo.

## 3. Modo revisar: auditar el diseño actual
La auditoría es de solo lectura. Reúne evidencia, no opiniones:
1. Lee el código de UI (CSS, config de Tailwind, tokens, componentes) e inventaría los valores reales: colores, fuentes, tamaños, espaciados, radios, animaciones y cuánto se repiten o contradicen. En Android: `Color.kt`/`Theme.kt`/`Type.kt`/`Shape.kt` o `themes.xml`, valores escritos a mano fuera del tema (`Color(0x…)`, `16.dp` sueltos), `MaterialTheme` frente a valores crudos, áreas táctiles < 48 dp y, en TV, elementos sin estado de foco.
2. Si la app se puede abrir (web: Chrome DevTools; Android: emulador o dispositivo con `adb`): capturas en escritorio y móvil (375 px), consola y estados vacío/error/carga.
3. Evalúa: jerarquía, consistencia de tokens, contraste y legibilidad, tipografía, espaciado, responsive, accesibilidad (foco visible, `prefers-reduced-motion`, tamaño táctil), movimiento, textos de interfaz y clichés.
4. Informa hallazgos por gravedad (Alta/Media/Baja) con `archivo:línea` o captura, qué pasa y por qué importa. «No comprobado» lo que no viste.
5. Las tres direcciones parten de lo existente: una evolutiva (mantiene identidad, corrige lo roto), una conservadora y una ambiciosa; las maquetas usan una pantalla actual de la app.
6. Termina con las mismas tres salidas (`design.md`, maquetas y firma), anotando en `design.md` qué cambia respecto a lo actual.
7. Con la dirección aprobada, escribe `odd/tasks/mejora-diseno.md` (estructura de `odd/tasks/_template.md`, specs `S#` verificables: «no hay desborde horizontal a 375 px»). Si es grande, divide en tokens → componentes base → pantallas para migrar sin romper lo que funciona.

## 3b. Herramientas opcionales (las evalúas tú y me lo propones)
Antes de presentar las direcciones, decide con señales del proyecto (plataforma y stack, número de pantallas, dashboard o gráficos, tipo de producto, marca existente, UI ya hecha) si alguna aporta. Una línea al final («Recomiendo / No recomiendo X porque …») y espera mi respuesta. Si dudas de que cubra mi stack, «no comprobado». Python no es un límite: si falta, se instala.

| Herramienta | Recomiéndala si… | No la recomiendes si… |
|---|---|---|
| `impeccable` (`/plugin marketplace add pbakaus/impeccable`) | Ya hay UI y quiero criticarla, auditarla o pulirla (`critique`, `audit`, `polish`, `typeset`, `animate`…). Cubre web y, con `## Platform` en `PRODUCT.md` (`android`, `ios`, `adaptive`), guías de Material 3 | Es Android TV (no figura como plataforma) o es un proyecto sin UI aún. Avísame antes de que tiene telemetría activa por defecto (se apaga con `npx impeccable telemetry off`) y que sus hooks se ejecutan en Claude Code |
| `emilkowalski/skills` (`/plugin marketplace add emilkowalski/skills`, `/plugin install emil@emilkowalski`) | Web con animaciones o gestos: reglas de movimiento (`animate`, `review-animations`, `remove-animations`); `animate-expo` si es React Native/Expo | Es Android nativo o TV (no cubre Android) |
| `ui-ux-pro-max` (`/plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill`) | Muchas pantallas o dashboard, producto de consumo o landing, varias plataformas, sin referencias de partida; su README lista Compose y Flutter | Backend/CLI, herramienta interna pequeña, marca ya definida, Android TV (no figura) |
| `taste-skill` (`/plugin marketplace add Leonxlnx/taste-skill`) | Landing o sitio de empresa nuevo en web; hace chequeos con Chrome headless (Node 22+) | App o dashboard, Android, o si `docs/design.md` ya fija reglas: sus reglas son estrictas y pueden chocar |
| `react-bits` (copiar con `npx shadcn@latest add @react-bits/<Componente>`) | Proyecto React/Next en web que necesita fondos o textos animados; respeta `docs/design.md` y el movimiento sobrio | No es React. Licencia MIT + Commons Clause: úsalos en tu app, no los redistribuyas ni los metas en una plantilla |
- `open-design` queda descartada: es un workspace con su propio daemon y app, no una skill reutilizable.
- Si una está instalada, úsala como fuente de ideas, pero `docs/design.md` sigue siendo la única fuente de verdad: no dejes que convivan dos sistemas de diseño.

## 4. Salidas (todas obligatorias)
### `docs/design.md`
Formato DESIGN.md (google-labs-code, alpha): front matter con `name`, `description`, `colors`, `typography`, `rounded`, `spacing`, `motion` y `components` (con referencias como `{colors.primary}`); después las secciones `##` Overview, Colors, Typography, Layout, Elevation & Depth, Shapes, Motion, Voice & Content Strategy, Components, Do's and Don'ts. Incluye estados (vacío, error, carga), accesibilidad y direcciones descartadas con su porqué. En Android los tokens se escriben como tema (`ColorScheme`, `Typography`, `Shapes`, dp). Lint opcional: `npx -p @google/design.md designmd lint docs/design.md`.

### `docs/design/`
`directions/{a,b,c}.html`, `tokens.css`, `mockups/<pantalla>.html` y `signature.json`:
```json
{ "project": "", "direction": "", "displayFont": "", "bodyFont": "", "accent": "#hex", "background": "#hex", "layout": "", "shape": "", "pairs": [["#texto", "#fondo"]], "mockups": ["docs/design/mockups/x.html"], "exceptions": { "<regla>": "motivo" } }
```
- `design.md` debe mencionar las dos fuentes y los hex de `accent` y `background`.
- `pairs`: cada combinación de texto y fondo que se use.
- `layout` y `shape`: una o dos palabras genéricas (p.ej. `editorial`, `panel-lateral`; `recto`, `redondeado`), porque se comparan literalmente entre proyectos.
- `exceptions`: solo `displayFont` (usar Inter, Roboto, Arial, Helvetica, system-ui o Space Grotesk) y `repeat` (parecerse a otro proyecto), siempre con un motivo que la persona acepte.

## Reglas
- Propón, no impongas: toda decisión de diseño la aprueba la persona.
- Antes de la aprobación solo se escriben las maquetas de `directions/`; `design.md`, `tokens.css`, pantallas, firma y documento de mejora, después.
- No instales fuentes, librerías ni herramientas sin preguntar.

Cierre: propón añadir a `docs/constitution.md` la regla «Toda interfaz respeta docs/design.md; cualquier cambio visual se decide ahí primero» y avisa: «Diseño definido. Haz `/clear` y sigue con `/odd <funcionalidad>`» (o `/odd` sobre `odd/tasks/mejora-diseno.md` si lo creaste).
