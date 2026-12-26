'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Sidebar } from '@/components/admin/Sidebar'
import { Header } from '@/components/admin/Header'
import { Button, buttonVariants } from '@/components/ui/button'
import { useUser } from '@/hooks/useUser'
import { useActiveSite } from '@/hooks/useActiveSite'
import { useSiteLoad } from '@/hooks/useSiteLoad'
import { usePublicationSync } from '@/hooks/usePublication'
import { getSiteConfig } from '@/lib/supabase/queries'

// Páginas del admin que no editan datos de un sitio: se pueden abrir sin haber elegido cliente.
const NO_CLIENT_NEEDED = ['/admin/clientes', '/admin/cuenta']

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { siteId, isAdmin, loading } = useUser()
  const { active, clear } = useActiveSite()
  const pathname = usePathname()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { state: siteConfig } = useSiteLoad(siteId, getSiteConfig)
  usePublicationSync(isAdmin ? null : siteId, isAdmin)

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    )
  }

  const blocked = isAdmin && !siteId && !NO_CLIENT_NEEDED.some((p) => pathname.startsWith(p))
  const loadedName = siteConfig.status === 'ready' ? siteConfig.data?.business_name ?? null : null
  const businessName = isAdmin ? loadedName ?? active?.businessName ?? null : loadedName

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} isAdmin={isAdmin} hasClient={!!siteId} />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          businessName={isAdmin ? 'Agencia' : businessName}
          onMenuClick={() => setSidebarOpen(true)}
        />
        {isAdmin && siteId && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-warning/40 bg-warning-surface px-4 py-2 text-sm text-warning">
            <span className="min-w-0 truncate">
              Estás editando a: <strong>{businessName ?? 'cliente'}</strong>
            </span>
            <span className="flex gap-2">
              <Link href="/admin/clientes" className={buttonVariants({ size: 'sm', variant: 'outline' })}>
                Cambiar
              </Link>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clear()
                  router.push('/admin/clientes')
                }}
              >
                Salir
              </Button>
            </span>
          </div>
        )}
        {/* La clave reinicia la sección al cambiar de cliente: no queda nada del anterior en pantalla. */}
        <main key={siteId ?? 'sin-cliente'} tabIndex={-1} className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {blocked ? (
            <div className="mx-auto max-w-md rounded-lg border border-border bg-card p-6 text-center">
              <p className="font-medium text-foreground">Elegí un cliente para empezar</p>
              <p className="mt-1 text-sm text-muted-foreground">Antes de ver o editar datos tenés que elegir a qué cliente corresponden.</p>
              <Link href="/admin/clientes" className={buttonVariants({ className: 'mt-4' })}>
                Ir a clientes
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
        {/* Lugar de la barra de guardado: la dibuja cada pantalla (`SaveBar`) y no tapa el contenido. */}
        <div id="save-bar" className="shrink-0" />
      </div>
    </div>
  )
}
