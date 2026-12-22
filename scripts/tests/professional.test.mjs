// panel-multi-template S9: lógica pura de las pantallas del template profesional.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contractFor } from '../../src/lib/contract/for-template.ts'
import { CONTRACTS } from '../../src/lib/contract/contract.generated.ts'
import { needsCalcomUrl, professionalForm, professionalColumns } from '../../src/lib/professional.ts'

test('cada template usa SU contrato; ausente o sin contrato propio, el de la landing', () => {
  for (const t of ['landing', 'portfolio', 'profesional']) assert.equal(contractFor(t), CONTRACTS[t])
  for (const t of ['restaurante', null, undefined]) assert.equal(contractFor(t), CONTRACTS.landing)
})

test('aviso de Cal.com: solo para lo que no es una dirección de cal.com', () => {
  for (const ok of ['', '  ', 'https://cal.com/ana', ' https://equipo.cal.com/turno ']) assert.equal(needsCalcomUrl(ok), false, ok)
  for (const bad of ['cal.com/ana', 'http://cal.com/ana', 'https://cal.com', 'https://otrocal.com/ana', 'https://cal.com.ar/ana']) {
    assert.equal(needsCalcomUrl(bad), true, bad)
  }
})

test('columnas ausentes o nulas se leen como vacías', () => {
  const empty = { profession: '', education: [], experience: [], calcom_url: '', pages: { services: false, about: false, contact: false } }
  assert.deepEqual(professionalForm(null), empty)
  assert.deepEqual(professionalForm({ profession: null, about_education: null, about_experience: undefined, calcom_url: null, pages: null }), empty)
  assert.deepEqual(professionalForm({ about_education: [{ title: 'Lic.' }] }).education, [{ title: 'Lic.', place: '', period: '' }])
})

test('al guardar se descartan las filas vacías y el enlace va recortado o nulo', () => {
  const form = professionalForm(null)
  const row = { title: '', place: 'UNJu', period: '' }
  const saved = professionalColumns({ ...form, profession: 'Kinesiología', education: [{ title: ' ', place: '', period: '' }, row], calcom_url: ' https://cal.com/ana ' })
  assert.deepEqual(saved, {
    profession: 'Kinesiología', about_education: [row], about_experience: [], calcom_url: 'https://cal.com/ana', pages: form.pages,
  })
  assert.equal(professionalColumns(form).calcom_url, null)
})
