# Roadmap — Admin panel — Pylar Labs
La línea a seguir. Una línea por resultado; el detalle vive en `odd/tasks/`. Estar aquí no autoriza a implementar: eso lo pide la persona.
Origen: `persona` (lo pidió, aquí o en su Notion), `existente` (ya estaba en el código) o `propuesta` (idea del agente, aprobada).
Visión del servicio completo, brechas con Notion y diagrama: `docs/roadmap-servicio.md`.

**Meta:** un cliente de cualquiera de los cuatro templates (landing, portfolio, profesional, restaurante) edita y publica su web desde el panel, sin ayuda de la agencia y sin poder ver ni tocar datos de otro cliente.

## Hecho
- [x] R1 El cliente edita los datos de su landing con los límites del contrato · origen: existente · specs 001 y 003
- [x] R2 El cliente publica su landing y el panel confirma cuando está en línea · origen: existente · spec 002
- [x] R3 Cada cliente ve y edita solo lo suyo · origen: existente · spec 004
- [x] R4 La agencia da de alta y borra clientes desde el panel · origen: existente · specs 005 y 006

- [x] R5 Un cliente portfolio edita y publica su web desde el panel · origen: persona · `odd/tasks/panel-multi-template.md` (parte 1, verificada el 2026-12-22 con una publicación real; en la rama, sin subir a GitHub)
- [x] R6 Un cliente profesional edita y publica su web desde el panel · origen: persona · `odd/tasks/panel-multi-template.md` (parte 2, verificada el 2026-12-22 con una publicación real; en la rama, sin subir a GitHub)
- [x] R7 Un cliente restaurante edita y publica su web desde el panel (menú, horarios, galería, Negocio+) · origen: persona · `odd/tasks/panel-multi-template.md` (parte 3, verificada el 2026-12-22 con una publicación real; en la rama, sin subir a GitHub)
- [x] R8 Cada sitio tiene su plan (Esencial, Catálogo, Negocio+) y no puede publicar si supera sus límites · origen: persona · `odd/tasks/limites-por-plan.md` (verificada el 2026-12-23 con un bloqueo y una publicación reales; en la rama, sin subir a GitHub)

## Ahora
- [x] R9 Las webs salen con SEO (Open Graph, Schema.org, sitemap) y con GA4 y Meta Pixel opcionales, con aviso de cookies, como promete el plan Catálogo · origen: persona · `odd/tasks/seo-y-analitica.md` · trabajo en los templates · listo cuando: una web publicada tiene las etiquetas con su dominio real, y la analítica no carga nada hasta que el visitante acepta
- [x] R10 Dar de alta un sitio crea solo su repositorio, su proyecto de Vercel y sus datos de entrega · origen: persona · `odd/tasks/alta-automatica.md` (verificada el 2026-12-25 con un alta y dos publicaciones reales de un cliente landing; en la rama, sin subir a GitHub)

## Siguiente

## Después
- [ ] R11 El panel sale a producción en `admin.pylarlabs.com` con base, correo y claves propias · origen: persona · decisiones diferidas por la persona el 2026-11-26

## Propuestas del agente (sin aprobar)
- P1 Definir qué pasa con la web de un cliente que se da de baja · problema: borrar un cliente no despublica su web ni archiva su repositorio · evidencia: `src/lib/clients/delete.ts` y Notion, que no dice nada de bajas · esfuerzo: S
- P2 Decidir si «formulario → email» se implementa o se quita de la oferta · problema: el plan Esencial lo promete y los templates usan WhatsApp · evidencia: Notion «Planes y precios» y `MEMORY.md` de los templates · esfuerzo: M
- P3 Cargar en cada sitio el enlace de Vercel que fuerza la construcción (`deploy_hook`) · problema: si Vercel no se entera de un cambio, «Reintentar» no publica nada · evidencia: publicación del 2026-12-24 en `odd/tasks/seo-y-analitica.md` (L27) · esfuerzo: S; resuelta por R10 en los clientes nuevos y con «Crear web» en los que tienen proyecto y no enlace

## Descartado (y por qué)
- E-commerce con pagos online y chatbot con IA: fuera del alcance v2 de Notion; el chatbot queda como extra futuro.
