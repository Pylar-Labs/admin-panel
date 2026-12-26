---
name: Panel Pylar Labs
description: Panel donde dueños de comercios, no técnicos y muchas veces desde el teléfono, editan y publican su web. Dirección A, evolutiva.
colors:
  background: "#f5f7fa"
  foreground: "#11161f"
  card: "#ffffff"
  primary: "#2258e5"
  primary-foreground: "#fcfcfc"
  muted: "#eef0f4"
  muted-foreground: "#525e75"
  accent: "#e1ecff"
  accent-foreground: "#133796"
  destructive: "#bb0916"
  destructive-surface: "#ffefed"
  success: "#085c34"
  success-surface: "#daf7e3"
  warning: "#6e4108"
  warning-surface: "#ffeecb"
  border: "#dbdee5"
  input: "#808693"
typography:
  title: { fontFamily: Plus Jakarta Sans, fontSize: 24px, fontWeight: 700, lineHeight: 1.2 }
  heading: { fontFamily: Plus Jakarta Sans, fontSize: 17px, fontWeight: 600, lineHeight: 1.35 }
  body: { fontFamily: Plus Jakarta Sans, fontSize: 15px, fontWeight: 400, lineHeight: 1.5 }
  label: { fontFamily: Plus Jakarta Sans, fontSize: 14px, fontWeight: 600, lineHeight: 1.3 }
  hint: { fontFamily: Plus Jakarta Sans, fontSize: 13px, fontWeight: 400, lineHeight: 1.5 }
rounded:
  control: 10px
  card: 14px
  pill: 99px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 32px
motion:
  press: 120ms
  panel: 200ms
  ease: cubic-bezier(0.23, 1, 0.32, 1)
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.primary-foreground}", rounded: "{rounded.control}", height: 44px }
  button-outline: { backgroundColor: "{colors.card}", textColor: "{colors.foreground}", rounded: "{rounded.control}", height: 44px }
  button-destructive: { backgroundColor: "{colors.destructive-surface}", textColor: "{colors.destructive}", rounded: "{rounded.control}", height: 44px }
  input: { backgroundColor: "{colors.card}", textColor: "{colors.foreground}", rounded: "{rounded.control}", height: 44px }
  card: { backgroundColor: "{colors.card}", textColor: "{colors.foreground}", rounded: "{rounded.card}", padding: 16px }
  status-pending: { backgroundColor: "{colors.warning-surface}", textColor: "{colors.warning}", rounded: "{rounded.pill}" }
  status-ok: { backgroundColor: "{colors.success-surface}", textColor: "{colors.success}", rounded: "{rounded.pill}" }
---

# Diseño del panel Pylar Labs

Aprobado por la persona: «la evolutiva, segui con esa». Este documento es el **objetivo**. Lo que el código ya cumple y lo que falta está en la sección «Qué existe y qué falta»; las tareas, en `odd/tasks/mejora-diseno-panel.md`.
Archivos: tokens en `docs/design/tokens.css`; maquetas en `docs/design/mockups/` (Catálogo, Publicar, Imágenes) y `docs/design/directions/a.html` (Mi negocio).

## Overview
Quien lo usa atiende un comercio y entra un rato, a menudo desde el teléfono, a cambiar un precio o una foto. El panel tiene que responder siempre tres preguntas: qué estoy editando, si se guardó y si ya se ve en mi web.

- **Lo que lo hace reconocible:** el estado de publicación está siempre a la vista, en la cabecera y en la barra de abajo.
- **Se conserva:** azul de marca, Plus Jakarta Sans, menú lateral, tarjetas por tema y avisos que nunca bloquean el guardado.
- **Tono:** claro, tranquilo, directo. Es una herramienta, no una vidriera.
- **También la usa la agencia** para dar de alta y editar clientes, con los mismos componentes.

## Colors
Los valores OKLCH están en `docs/design/tokens.css`. El acento es `#2258e5` y el fondo `#f5f7fa`.

| Token | Claro | Oscuro | Uso |
|---|---|---|---|
| `background` | #f5f7fa | #06090f | Fondo de página |
| `foreground` | #11161f | #f0f2f5 | Texto principal |
| `card` | #ffffff | #10141c | Tarjetas, menú, cabecera, barra, campos |
| `primary` / `primary-foreground` | #2258e5 / #fcfcfc | #6b9aff / #040915 | Una acción principal por zona |
| `muted` / `muted-foreground` | #eef0f4 / #525e75 | #181d27 / #a1abbe | Rellenos suaves, ayudas |
| `accent` / `accent-foreground` | #e1ecff / #133796 | #192846 / #bad4ff | Sección activa del menú |
| `destructive` / `destructive-surface` | #bb0916 / #ffefed | #fc9287 / #391411 | Errores, eliminar, datos que faltan |
| `success` / `success-surface` | #085c34 / #daf7e3 | #87e2a8 / #0f2e1b | Publicado, al día |
| `warning` / `warning-surface` | #6e4108 / #ffeecb | #f5cb70 / #372508 | Sin publicar, publicando, «no se muestra en tu web», cliente en edición |
| `border` | #dbdee5 | #2d3037 | Separadores y borde de tarjeta |
| `input` | #808693 | #717884 | Borde de campos, interruptor apagado (3:1 o más) |
| `ring` | #2258e5 | #7dabff | Foco |

- Solo se usan tokens. Los colores fijos de Tailwind (`zinc-*`, `red-*`, `amber-*`, `emerald-*`, `bg-white`) no van en pantallas ni componentes.
- `border` nunca delimita un control: para eso está `input`.
- El color nunca es la única señal: lo acompañan texto o icono.
- Los tokens `chart-*` existen y no se usan; quedan fuera de este sistema.

## Typography
Una sola familia, **Plus Jakarta Sans** (400, 500, 600, 700), para títulos y texto.

| Rol | Tamaño / peso | Uso |
|---|---|---|
| Título | 24 / 700 | Un `h1` por pantalla |
| Encabezado | 17 / 600 | `h2` de tarjeta y de diálogo |
| Texto | 15 / 400 (500 para énfasis) | General |
| Etiqueta | 14 / 600 | Etiquetas de campo |
| Ayuda | 13 / 400 | Contadores, ayudas, insignias. Es el mínimo |

- Por debajo de 1024 px los campos usan 16 px, para que iOS no haga zoom al enfocarlos.
- **Decisión: Plus Jakarta Sans se conserva a propósito.** Es la identidad actual, se lee bien en formularios y cambiarla no resuelve ningún problema de la auditoría. Algún linter la marca como `overused-font`: es un aviso conocido y aceptado, no hay que «corregirlo».

## Layout
- Escala base 4: 4, 8, 12, 16, 20, 32. Entre campos 18; entre tarjetas 20.
- Marco de altura `100dvh`: menú, cabecera de 60 px, contenido con scroll propio y barra de guardado al pie. La barra ocupa su lugar en el marco: no flota y no tapa el foco.
- Contenido alineado a la izquierda: hasta 672 px en formularios y 768 px en listas.

| Ancho | Comportamiento |
|---|---|
| Menos de 640 px | Una columna, márgenes de 16. Diálogos pegados abajo a todo el ancho. «Sin publicar» abreviado; «Salir» debe quedar accesible dentro del menú |
| 640 a 1023 px | Pares de campos en dos columnas, diálogos centrados. El menú sigue siendo un cajón |
| 1024 px o más | Menú lateral fijo de 232 px |
| 1240 px o más | Mi negocio suma el índice «En esta página», que marca dónde falta algo |

Nada desborda en horizontal a 375 px. Los textos largos se cortan de línea o se truncan sin empujar los botones.

## Elevation & Depth
Plano. Las superficies se separan con fondo y borde de 1 px. Solo se elevan los diálogos, el cajón (fondo oscurecido al 50 %) y los avisos temporales. Sin desenfoques ni sombras de color.

## Shapes
Controles 10 px, tarjetas y diálogos 14 px, insignias y puntos en píldora. Con `--radius: 0.625rem`, `rounded-lg` da 10 y `rounded-xl` da 14.

## Motion
- Pulsación `scale(.98)` en 120 ms. Diálogos y cajón, 200 ms con opacidad y un desplazamiento corto. Solo `transform` y `opacity`.
- Hover solo con `@media (hover: hover)`: nada se descubre únicamente al pasar el ratón.
- La barra de guardado cambia sin animación, para que se lea al instante.
- Con `prefers-reduced-motion: reduce` no hay escala ni pulsos de carga, y el giro de espera va más lento.

## Voice & Content Strategy
- Español rioplatense con voseo: «Elegí», «Guardá», «Publicá». Sin jerga: «imagen principal», no «hero»; «tipo de web», no «template».
- El botón dice lo que hace y el resultado usa la misma palabra: «Guardar cambios» → «Cambios guardados».
- Los errores dicen qué pasó, si cambió algo y qué hacer. Ejemplo: «No pudimos cargar tus productos. No se cambió nada de lo que tenías. Revisá tu conexión y probá de nuevo.»
- «Guardar» y «publicar» no se mezclan nunca: guardar conserva; publicar lo muestra en la web.
- Puntos suspensivos con «…» y siempre «Email».

## Components
### Botón
Alto 44 px. Variantes: principal, borde, fantasma y eliminar (superficie roja suave). Los de solo icono miden 44×44 y llevan nombre que incluye el elemento: «Eliminar Docena de medialunas». Estados: reposo, hover, foco (anillo de 3 px), pulsado, en curso (texto en gerundio y giro) y no disponible, con el motivo escrito al lado.

### Campo
Etiqueta visible y asociada, control de 44 px y ayuda enlazada con `aria-describedby`. Con error: borde `destructive` de 2 px, `aria-invalid` y texto que explica cómo arreglarlo. Pasarse del límite avisa, pero no impide guardar.

### Interruptor
40×24 dentro de una zona táctil de 44 px de alto, con texto visible fijo («En la web»). El nombre accesible incluye el elemento.

### Tarjeta y elemento de lista
La tarjeta agrupa un tema y su título es un encabezado real. En las listas, foto y texto van arriba; interruptor, editar y eliminar, abajo y siempre visibles.

### Subir imagen
Un campo de archivo real con un botón visible («Elegir foto»), usable con teclado. Arrastrar es un extra de escritorio. Mientras sube lo dice en texto. «Quitar» está siempre visible.

### Diálogo
Cabecera, cuerpo con scroll y pie fijo con las acciones. Alto máximo 92 % en móvil y 85 % en escritorio, así «Guardar» nunca queda fuera de pantalla. Se cierra con Escape y devuelve el foco. Eliminar siempre pide confirmación.

### Menú
Fijo desde 1024 px. En móvil es un diálogo modal con foco contenido, Escape y scroll propio. La sección activa lleva `aria-current="page"`. «Publicar» va separado al final, con un punto cuando hay cambios sin publicar.

### Barra de guardado
Al pie de las pantallas del cliente. Tiene tres estados:

| Estado | Cuándo | Texto | Acciones |
|---|---|---|---|
| 1. Sin guardar | Lo escrito difiere de lo guardado | «Tenés cambios sin guardar» | «Descartar», «Guardar cambios» |
| 2. Guardado sin publicar | Lo guardado difiere de lo publicado | «Guardado, pero todavía no se ve en tu web» y, debajo, «Cuando quieras, publicalo.» o «Faltan 2 datos para poder publicar.» | «Publicar mis cambios» o «Ver qué falta» |
| 3. Al día | Lo guardado es lo publicado | «Tu web está al día» | Ninguna |

El estado 1 tiene prioridad. Si guardar falla, la barra sigue en el estado 1 y no se pierde lo escrito. Si el estado de publicación no se puede consultar, no se afirma nada: solo se muestra el estado 1 cuando corresponda.

### Insignia de publicación
En la cabecera: «Cambios sin publicar» (aviso), «Publicando» (neutro), «Al día» (éxito) o «No se publicó» (error).

### Estados de pantalla
- **Carga:** siluetas y un texto para lector de pantalla. Nunca una pantalla en blanco ni un «vacío» falso.
- **Vacío:** qué va ahí, por qué conviene y el botón para empezar.
- **Error de carga:** no se muestran formularios editables. Mensaje y «Reintentar».
- **Falta para publicar:** lista con un enlace que lleva al campo y lo enfoca.

### Accesibilidad
WCAG 2.2 AA. Texto 4,5:1, bordes de control 3:1, objetivos de 24×24 como mínimo legal y 44 como norma propia. Todo funciona con teclado y el foco siempre se ve. Los avisos que aparecen usan `role="alert"` si son errores y `role="status"` si informan.

## Do's and Don'ts
- Sí: una sola acción principal por zona; reutilizar los componentes de `src/components/ui`; decir siempre si algo ya se ve en la web.
- Sí: probar cada pantalla a 375 px y en oscuro antes de darla por hecha.
- No: colores fijos, acciones que solo aparecen con hover, iconos sin nombre, texto menor de 13 px.
- No: bloquear el guardado por una regla de publicación.
- No: decir «publicada» cuando hay cambios guardados que no se ven.

## Qué existe y qué falta
**Actualización 2026-12-25:** lo de la columna «Falta» está implementado y visto en navegador (`odd/tasks/mejora-diseno-panel.md`). Queda distinto de este documento: radio base 12 px en vez de 10, y la sección activa del menú usa `primary` en vez de `accent`. La tabla es la foto del 2026-12-22, antes de empezar.

| Pieza | Hoy | Falta |
|---|---|---|
| Azul de marca, fuente, tokens base claro y oscuro | Existe (`src/app/globals.css`) | Ajustar los valores marcados CAMBIA en `tokens.css` |
| Tokens de éxito, aviso y superficies | No existe | Crearlos |
| Modo oscuro | Parcial: hay selector y tokens, pero 63 líneas con `zinc-*` fijo | Pasar todo a tokens |
| Controles de 44 px | Solo en login; el resto mide 28 o 32 | Cambiar botón, campo y selector |
| Contador de límites y avisos que no bloquean | Existe (`LimitedField`) | Etiquetas en los campos que no la tienen |
| Diálogos | Existen, sin scroll ni alto máximo | Cuerpo con scroll y pie fijo |
| Menú móvil | Existe, sin foco contenido ni Escape | Convertirlo en diálogo |
| Subir imagen | Existe con clic y arrastre | Teclado y «quitar» siempre visible |
| Carga y error de carga | Casi siempre en blanco o «vacío» | Siluetas y «Reintentar» |
| Estado de la publicación | Existe en Publicar | Detectar cambios sin publicar |
| Barra de guardado e insignia | No existe; hay un botón al final | Crear ambas |
| Índice de Mi negocio | No existe | Crearlo |
| Reducción de movimiento | No hay reglas propias en `src` | Agregarlas |

## Direcciones descartadas
- **B, conservadora** (`docs/design/directions/b.html`): corregía contraste y accesibilidad sin tocar la estructura. Descartada porque dejaba sin resolver la confusión entre guardar y publicar.
- **C, ambiciosa** (`docs/design/directions/c.html`): inicio con lo que falta, navegación inferior, pasos, verde y otra tipografía. Descartada porque cambia la identidad y toca casi todas las pantallas. Su inicio tampoco se incorpora, por decisión de la persona.
