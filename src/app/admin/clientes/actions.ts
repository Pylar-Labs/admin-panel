'use server'

import { headers } from 'next/headers'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireAdmin } from '@/lib/supabase/require-admin'
import { makeDeployReader } from '@/lib/clients/server-deps'
import { deleteClient, type DeleteResult } from '@/lib/clients/delete'
import { listClients,onboardClient, type ClientRow, type OnboardInput, type OnboardResult } from '@/lib/clients/onboarding'
import { changePlan, type ChangePlanResult } from '@/lib/clients/plan'
import { setAnalytics, type SetAnalyticsResult } from '@/lib/clients/analytics'
import { createWeb, type CreateWebResult } from '@/lib/clients/web'
import { makeWebDeps } from '@/lib/publish/server-deps'

const FORBIDDEN_DELETE = (message: string): DeleteResult => ({ status: 'failed', message, left: [] })
const FORBIDDEN_FAIL =(message: string): OnboardResult => ({ status: 'failed', message, left: [] })

export async function createClientAction(input: OnboardInput): Promise<OnboardResult> {
  const auth = await requireAdmin()
  if (!auth.ok) return FORBIDDEN_FAIL(auth.message)
  // Solo los campos esperados: lo demás que llegue por una llamada directa se ignora.
  const clean: OnboardInput = {
    email: String(input?.email ?? ''),
    businessName: String(input?.businessName ?? ''),
    confirmDuplicateName: input?.confirmDuplicateName === true,
    // El servidor valida el valor (solo los templates ofrecidos).
    template: typeof input?.template === 'string' ? input.template : undefined,
    plan: typeof input?.plan === 'string' ? input.plan : undefined,
  }
  const h = await headers()
  const origin = h.get('origin') ?? `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`
  return onboardClient(createAdminClient(), clean, { redirectTo: `${origin}/aceptar-invitacion` })
}

export async function deleteClientAction(siteId: string): Promise<DeleteResult> {
  const auth = await requireAdmin()
  if (!auth.ok) return FORBIDDEN_DELETE(auth.message)
  // Solo el id del sitio elegido; lo demás lo decide el servidor.
  const admin = createAdminClient()
  return deleteClient(admin, String(siteId ?? ''), makeDeployReader(admin))
}

export async function changePlanAction(siteId: string, plan: string): Promise<ChangePlanResult> {
  const auth = await requireAdmin()
  if (!auth.ok) return { status: 'failed', message: auth.message }
  // El plan se valida en el servidor contra el template guardado del sitio.
  return changePlan(createAdminClient(), siteId, plan)
}

export async function setAnalyticsAction(siteId: string, ga4Id: string, metaPixelId: string): Promise<SetAnalyticsResult> {
  const auth = await requireAdmin()
  if (!auth.ok) return { status: 'failed', message: auth.message }
  // El sitio y los formatos se validan en el servidor.
  return setAnalytics(createAdminClient(), siteId, ga4Id, metaPixelId)
}

export async function createWebAction(siteId: string): Promise<CreateWebResult> {
  const auth = await requireAdmin()
  if (!auth.ok) return { status: 'failed', message: auth.message }
  // Solo el id: template, nombre y privacidad los decide el servidor.
  return createWeb(makeWebDeps(), siteId)
}

export async function listClientsAction(): Promise<{ ok: true; clients: ClientRow[] } | { ok: false; message: string }> {
  const auth = await requireAdmin()
  if (!auth.ok) return auth
  try {
    const admin = createAdminClient()
    return { ok: true, clients: await listClients(admin, makeDeployReader(admin)) }
  } catch {
    return { ok: false, message: 'No se pudo cargar la lista de clientes. Intentá de nuevo.' }
  }
}
