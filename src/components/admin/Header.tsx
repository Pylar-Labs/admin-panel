'use client'

import { usePathname } from 'next/navigation'
import { useSignOut } from '@/hooks/useSignOut'
import { useSiteTemplate } from '@/hooks/useSiteTemplate'
import { usePublication } from '@/hooks/usePublication'
import { SECTION_LABELS, sectionLabel, type Section } from '@/lib/publish/locate-errors'
import { MobileMenuButton } from './Sidebar'
import { Button } from '@/components/ui/button'
import { useTheme } from 'next-themes'
import { LogOut, Sun, Moon } from 'lucide-react'

const OTHER_TITLES: Record<string, string> = { publicar: 'Publicar', cuenta: 'Mi cuenta', clientes: 'Clientes' }
// Lo que no está en la lista (sin respuesta, desconocido) no se afirma.
const BADGES = {
  pending: { text: 'Cambios sin publicar', short: 'Sin publicar', style: 'bg-warning-surface text-warning' },
  publishing: { text: 'Publicando', short: 'Publicando', style: 'bg-muted text-muted-foreground' },
  up_to_date: { text: 'Al día', short: 'Al día', style: 'bg-success-surface text-success' },
  failed: { text: 'No se publicó', short: 'No se publicó', style: 'bg-destructive-surface text-destructive' },
}

interface HeaderProps {
  businessName: string | null
  onMenuClick: () => void
}

export function Header({ businessName, onMenuClick }: HeaderProps) {
  const signOut = useSignOut()
  const { resolvedTheme, setTheme } = useTheme()
  const { template } = useSiteTemplate()
  const { publication } = usePublication()
  // Sin nombre todavía (cargando), el título es el de la sección abierta.
  const section = usePathname().split('/')[2] ?? ''
  const title = businessName ?? (section in SECTION_LABELS ? sectionLabel(section as Section, template) : OTHER_TITLES[section] ?? 'Panel')
  const badge = publication && publication !== 'unknown' ? BADGES[publication] : null

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-card px-4 gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <MobileMenuButton onClick={onMenuClick} />
        <span className="font-semibold text-foreground truncate max-w-[160px] sm:max-w-xs">
          {title}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        {badge && (
          <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${badge.style}`}>
            <span className="sm:hidden">{badge.short}</span>
            <span className="hidden sm:inline">{badge.text}</span>
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Cambiar tema"
        >
          {/* El icono se alterna por CSS: así el HTML del servidor y el del cliente coinciden. */}
          <Moon size={16} className="dark:hidden" />
          <Sun size={16} className="hidden dark:block" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={signOut}
          className="text-muted-foreground hover:text-foreground"
          aria-label="Cerrar sesión"
        >
          <LogOut size={16} />
          <span className="hidden sm:inline ml-1.5 text-xs">Salir</span>
        </Button>
      </div>
    </header>
  )
}
