// S15: todo icono que admite un contrato se ofrece con nombre en español y dibujo.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { SERVICE_ICONS } from '../../src/lib/service-icons.ts'
import { CONTRACTS } from '../../src/lib/contract/contract.generated.ts'

test('S15: cada icono del contrato tiene nombre y dibujo', () => {
  const allowed = Object.values(CONTRACTS).flatMap((c) => c.icons)
  assert.ok(allowed.length > 0)
  for (const icon of allowed) {
    assert.ok(SERVICE_ICONS[icon]?.name, `${icon} sin nombre`)
    assert.ok(SERVICE_ICONS[icon].Icon, `${icon} sin dibujo`)
  }
  assert.equal(SERVICE_ICONS.Truck.name, 'Camión')
})
