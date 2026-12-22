// Sección que la web de este sitio no usa (p. ej. Servicios en un portfolio), por si se entra por la dirección.
export function SectionNotUsed() {
  return (
    <div className="mx-auto max-w-md rounded-lg border border-border bg-card p-6 text-center">
      <p className="font-medium text-foreground">Esta sección no se usa en tu web</p>
    </div>
  )
}
