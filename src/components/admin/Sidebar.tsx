'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog'
import {
  Building2,
  Image,
  Wrench,
  ShoppingBag,
  Star,
  Share2,
  User,
  X,
  Menu,
  Users,
  Rocket,
  FileText,
  LogOut,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useSiteTemplate } from '@/hooks/useSiteTemplate'
import { useCatalogShown } from '@/hooks/useCatalogShown'
import { useUser } from '@/hooks/useUser'
import { usePublication } from '@/hooks/usePublication'
import { useSignOut } from '@/hooks/useSignOut'
import { COMMON_SECTIONS, sectionsFor } from '@/lib/sections'
import { sectionLabel } from '@/lib/publish/locate-errors'

const CLIENTS_ITEM = { href: '/admin/clientes', label: 'Clientes', icon: Users }
const NAV_ITEMS = [
  { href: '/admin/negocio', label: 'Mi negocio', icon: Building2 },
  { href: '/admin/imagenes', label: 'Imágenes', icon: Image },
  { href: '/admin/servicios', label: 'Servicios', icon: Wrench },
  { href: '/admin/catalogo', label: 'Catálogo', icon: ShoppingBag },
  { href: '/admin/pagina', label: 'Página propia', icon: FileText },
  { href: '/admin/testimonios', label: 'Testimonios', icon: Star },
  { href: '/admin/redes', label: 'Redes sociales', icon: Share2 },
  { href: '/admin/publicar', label: 'Publicar', icon: Rocket },
  { href: '/admin/cuenta', label: 'Mi cuenta', icon: User },
]

type Access = { isAdmin: boolean; hasClient: boolean }

function SidebarContent({ onClose, isAdmin, hasClient }: { onClose?: () => void } & Access) {
  const pathname = usePathname()
  const signOut = useSignOut()
  const { publication } = usePublication()
  const unpublished = publication === 'pending' || publication === 'failed'
  const { template, plan } = useSiteTemplate()
  const { siteId } = useUser()
  // Mientras no se sabe, el catálogo no se muestra: así el menú no lo enseña para quitarlo después.
  const catalogShown = useCatalogShown(siteId, plan, pathname) ?? false
  const visible = template ? sectionsFor(template, plan, catalogShown) : COMMON_SECTIONS
  const siteItems = NAV_ITEMS.filter((i) => visible.some((s) => i.href === `/admin/${s}`)).map((i) => (i.href === '/admin/catalogo' ? { ...i, label: sectionLabel('catalogo', template) } : i))
  // Admin: «Clientes» siempre; las secciones de datos solo con un cliente elegido. Cliente: el menú de siempre.
  const items = isAdmin
    ? [CLIENTS_ITEM, ...(hasClient ? siteItems.filter((i) => i.href !== '/admin/publicar') : siteItems.filter((i) => i.href === '/admin/cuenta'))]
    : siteItems

  return (
    <nav className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto p-3">
      <div className="mb-3 flex items-center justify-between px-2 pt-1">
        <span className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
          Panel
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="-my-3 -mr-2 flex size-11 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={onClose}
          aria-current={pathname.startsWith(href) ? 'page' : undefined}
          className={cn(
            'flex min-h-11 shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
            pathname.startsWith(href)
              ? 'bg-primary text-primary-foreground shadow-sm'
              : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
          )}
        >
          <Icon size={17} />
          {label}
          {unpublished && href === '/admin/publicar' && (
            <span className="ml-auto size-2.5 shrink-0 rounded-full bg-warning">
              <span className="sr-only">(hay cambios sin publicar)</span>
            </span>
          )}
        </Link>
      ))}

      {onClose && (
        <button
          type="button"
          onClick={signOut}
          className="mt-2 flex min-h-11 shrink-0 items-center gap-3 border-t border-sidebar-border px-3 text-sm font-medium text-sidebar-foreground hover:text-foreground"
        >
          <LogOut size={17} />
          Salir
        </button>
      )}
    </nav>
  )
}

export function MobileMenuButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
      aria-label="Abrir menú"
    >
      <Menu size={20} />
    </button>
  )
}

function Brand({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="flex h-14 shrink-0 items-center px-5 border-b border-sidebar-border">
      <span className="font-bold text-sm tracking-tight text-foreground">Pylar Labs</span>
      {isAdmin && <span className="ml-1.5 text-[10px] font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded-full">admin</span>}
    </div>
  )
}

export function Sidebar({ isOpen, onClose, isAdmin, hasClient }: { isOpen: boolean; onClose: () => void } & Access) {
  // Si la ventana pasa a escritorio con el menú abierto, se cierra: oculto y modal dejaría la pantalla bloqueada.
  useEffect(() => {
    if (!isOpen) return
    const desktop = window.matchMedia('(min-width: 1024px)')
    const closeOnDesktop = () => { if (desktop.matches) onClose() }
    desktop.addEventListener('change', closeOnDesktop)
    return () => desktop.removeEventListener('change', closeOnDesktop)
  }, [isOpen, onClose])

  return (
    <>
      {/* Desktop */}
      <aside className="hidden lg:flex lg:w-56 lg:flex-shrink-0 lg:flex-col lg:border-r lg:border-sidebar-border lg:bg-sidebar">
        <Brand isAdmin={isAdmin} />
        <SidebarContent isAdmin={isAdmin} hasClient={hasClient} />
      </aside>

      {/* Móvil: diálogo modal (foco contenido, Escape y vuelta del foco al botón que lo abrió). */}
      <DialogPrimitive.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose() }}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Backdrop className="fixed inset-0 z-40 bg-black/50 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0 lg:hidden" />
          <DialogPrimitive.Popup className="fixed top-0 left-0 z-50 flex h-dvh w-64 flex-col border-r border-sidebar-border bg-sidebar shadow-2xl outline-none duration-200 data-open:animate-in data-open:slide-in-from-left data-closed:animate-out data-closed:slide-out-to-left lg:hidden">
            <DialogPrimitive.Title className="sr-only">Menú</DialogPrimitive.Title>
            <Brand isAdmin={isAdmin} />
            <SidebarContent onClose={onClose} isAdmin={isAdmin} hasClient={hasClient} />
          </DialogPrimitive.Popup>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    </>
  )
}
