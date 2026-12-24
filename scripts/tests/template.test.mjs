// Prueba S1 (panel-multi-template): el cliente no puede cambiar el `template` de su sitio; la agencia (clave de servidor) sí.
// Corre contra PylarLabs (variables de entorno del panel), con prefijo `zz-template-`, y limpia lo suyo.
// Requiere las migraciones 20261218010000 y 20261222020000 aplicadas. Uso: npm run test:db
import { describe, test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { changePlan } from '../../src/lib/clients/plan.ts'
import { setAnalytics } from '../../src/lib/clients/analytics.ts'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const PREFIX = 'zz-template-'
const EXPECTED_HOST = 'eplnsjdvjawwijokoerk.supabase.co'
const opts = { auth: { persistSession: false, autoRefreshToken: false } }
const ctx = {}

async function sweep() {
  await ctx.svc.from('site_config').delete().like('site_id', `${PREFIX}%`)
  for (let page = 1; ; page++) {
    const { data, error } = await ctx.svc.auth.admin.listUsers({ page, perPage: 200 })
    assert.ifError(error)
    for (const u of data.users) if (u.email?.startsWith(PREFIX)) await ctx.svc.auth.admin.deleteUser(u.id)
    if (data.users.length < 200) return
  }
}

describe('template por sitio (S1)', () => {
  before(async () => {
    assert.ok(SUPABASE_URL && ANON_KEY && SERVICE_KEY, 'Faltan variables de entorno de Supabase')
    assert.equal(new URL(SUPABASE_URL).host, EXPECTED_HOST, 'no apunta a PylarLabs; no se escribe nada')
    ctx.svc = createClient(SUPABASE_URL, SERVICE_KEY, opts)
    ctx.site = `${PREFIX}${randomUUID().slice(0, 8)}`
    await sweep()
    const email = `${ctx.site}@example.com`
    const password = randomUUID()
    const { error } = await ctx.svc.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { site_id: ctx.site } })
    assert.ifError(error)
    ctx.client = createClient(SUPABASE_URL, ANON_KEY, opts)
    assert.ifError((await ctx.client.auth.signInWithPassword({ email, password })).error)
    assert.ifError((await ctx.svc.from('site_config').insert({ site_id: ctx.site, business_name: 'Prueba' })).error)
  })

  after(sweep)

  const read = async () => (await ctx.svc.from('site_config').select('template').eq('site_id', ctx.site).single()).data.template

  test('un sitio nuevo queda en landing', async () => assert.equal(await read(), 'landing'))

  test('el cliente no puede cambiar su template', async () => {
    const { error } = await ctx.client.from('site_config').update({ template: 'portfolio' }).eq('site_id', ctx.site)
    assert.equal(error?.code, '42501', `esperaba el rechazo del trigger: ${error?.message}`)
    assert.equal(await read(), 'landing')
  })

  test('el cliente sigue pudiendo editar el resto de su sitio (la RLS no lo bloquea en silencio)', async () => {
    const { data, error } = await ctx.client.from('site_config').update({ tagline: 'hola' }).eq('site_id', ctx.site).select('tagline')
    assert.ifError(error)
    assert.equal(data.length, 1, 'el UPDATE no tocó ninguna fila')
    assert.equal(data[0].tagline, 'hola')
  })

  test('el cliente puede guardar con su mismo template (sin cambio)', async () => {
    const { data, error } = await ctx.client.from('site_config').update({ template: 'landing' }).eq('site_id', ctx.site).select('template')
    assert.ifError(error)
    assert.equal(data.length, 1)
  })

  test('S12: el cliente no puede cambiar su plan; la agencia sí, y solo valores permitidos', async () => {
    const plan = async () => (await ctx.svc.from('site_config').select('plan').eq('site_id', ctx.site).single()).data.plan
    const { error } = await ctx.client.from('site_config').update({ plan: 'negocio' }).eq('site_id', ctx.site)
    assert.equal(error?.code, '42501', `esperaba el rechazo del trigger: ${error?.message}`)
    assert.equal(await plan(), null)
    assert.ifError((await ctx.svc.from('site_config').update({ plan: 'negocio' }).eq('site_id', ctx.site)).error)
    assert.equal(await plan(), 'negocio')
    assert.ok((await ctx.svc.from('site_config').update({ plan: 'otro' }).eq('site_id', ctx.site)).error)
  })

  test('límites S5: el cambio de plan del panel escribe solo `plan`, y un sitio inexistente es un error', async () => {
    const row = async () => (await ctx.svc.from('site_config').select('*').eq('site_id', ctx.site).single()).data
    const before = await row()
    assert.deepEqual(await changePlan(ctx.svc, ctx.site, 'esencial'), { status: 'changed', plan: 'esencial' })
    assert.deepEqual(await row(), { ...before, plan: 'esencial' })
    assert.equal((await changePlan(ctx.svc, `${ctx.site}-no-existe`, 'negocio')).status, 'not_found')
  })

  // Requiere además la migración 20261224010000.
  test('analítica S10: el cliente no puede cambiar los identificadores; la agencia sí, y solo con formato válido', async () => {
    const ids = async () => (await ctx.svc.from('site_config').select('ga4_id, meta_pixel_id').eq('site_id', ctx.site).single()).data
    for (const values of [{ ga4_id: 'G-ABC123' }, { meta_pixel_id: '123456789' }]) {
      const { error } = await ctx.client.from('site_config').update(values).eq('site_id', ctx.site)
      assert.equal(error?.code, '42501', `esperaba el rechazo del trigger: ${error?.message}`)
    }
    assert.deepEqual(await ids(), { ga4_id: null, meta_pixel_id: null })
    assert.equal((await setAnalytics(ctx.svc, ctx.site, 'G-ABC123', '123456789')).status, 'saved')
    assert.deepEqual(await ids(), { ga4_id: 'G-ABC123', meta_pixel_id: '123456789' })
    // Ya cargados: el cliente no los cambia, ni los quita, ni los pisa por upsert.
    const { id } = (await ctx.svc.from('site_config').select('id').eq('site_id', ctx.site).single()).data
    const table = () => ctx.client.from('site_config')
    for (const values of [{ ga4_id: 'G-OTRO123' }, { meta_pixel_id: '987654321' }, { ga4_id: null }, { meta_pixel_id: null }]) {
      const attempts = [table().update(values).eq('site_id', ctx.site), table().upsert({ id, site_id: ctx.site, ...values })]
      for (const attempt of attempts) {
        const { error } = await attempt
        assert.equal(error?.code, '42501', `${JSON.stringify(values)}: ${error?.message}`)
      }
    }
    assert.deepEqual(await ids(), { ga4_id: 'G-ABC123', meta_pixel_id: '123456789' })
    for (const bad of [{ ga4_id: 'G-ABC123\n' }, { ga4_id: 'g-abc123' }, { meta_pixel_id: '12 345' }]) {
      assert.equal((await ctx.svc.from('site_config').update(bad).eq('site_id', ctx.site)).error?.code, '23514', JSON.stringify(bad))
    }
  })

  test('la agencia (clave de servidor) sí fija el template, y solo valores permitidos', async () => {
    assert.ifError((await ctx.svc.from('site_config').update({ template: 'portfolio' }).eq('site_id', ctx.site)).error)
    assert.equal(await read(), 'portfolio')
    assert.ok((await ctx.svc.from('site_config').update({ template: 'otro' }).eq('site_id', ctx.site)).error)
  })
})
