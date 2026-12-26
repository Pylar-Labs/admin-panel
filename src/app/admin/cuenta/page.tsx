'use client'

import { useState, useTransition, useEffect } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { passwordErrorMessage } from '@/lib/auth/password-errors'
import { SaveButton } from '@/components/admin/SaveButton'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'

export default function CuentaPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setEmail(data.user?.email ?? '')
    })
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setValidationError(null)

    if (password.length < 6) {
      setValidationError('La contraseña debe tener al menos 6 caracteres.')
      return
    }
    if (password !== confirmPassword) {
      setValidationError('Las contraseñas no coinciden.')
      return
    }

    startTransition(async () => {
      const supabase = createClient()
      const { error } = await supabase.auth.updateUser({ password })
      if (error) {
        toast.error(passwordErrorMessage(error))
        return
      }
      setSaved(true)
      toast.success('Contraseña actualizada correctamente')
      setPassword('')
      setConfirmPassword('')
      setTimeout(() => setSaved(false), 2500)
    })
  }

  return (
    <div className="max-w-xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-foreground">Mi cuenta</h1>
        <p className="mt-1 text-sm text-muted-foreground">Administrá tu información de acceso.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Correo electrónico</CardTitle>
        </CardHeader>
        <CardContent>
          <Input value={email} disabled aria-label="Correo electrónico" aria-describedby="email-help" className="text-muted-foreground" />
          <p id="email-help" className="mt-2 text-xs text-muted-foreground">El email no se puede cambiar desde aquí.</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Cambiar contraseña</CardTitle>
          <CardDescription>Ingresá y confirmá tu nueva contraseña.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="password">Nueva contraseña</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                autoComplete="new-password"
                aria-invalid={validationError ? true : undefined}
                aria-describedby={validationError ? 'password-error' : undefined}
                disabled={isPending}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirmar contraseña</Label>
              <Input
                id="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repetí la contraseña"
                autoComplete="new-password"
                aria-invalid={validationError ? true : undefined}
                aria-describedby={validationError ? 'password-error' : undefined}
                disabled={isPending}
              />
            </div>
            {validationError && (
              <p id="password-error" role="alert" className="text-sm text-destructive">{validationError}</p>
            )}
            <SaveButton isPending={isPending} saved={saved} label="Actualizar contraseña" />
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
