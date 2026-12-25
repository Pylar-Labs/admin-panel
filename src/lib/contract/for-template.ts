// Contrato de cada template. Módulo puro (se prueba con `node --test`). Ausente o sin contrato propio: el de la landing.
import { CONTRACTS } from './contract.generated.ts'
import type { SiteTemplate } from '../../types/database.ts'

// shortcut: se tipa como el de landing; las claves que un template no tiene no se leen en sus pantallas y las propias
// se leen de `CONTRACTS.<template>`. Al sumar templates, tipar por template.
export const contractFor = (template: SiteTemplate | null | undefined) =>
  (template && Object.hasOwn(CONTRACTS, template) ? CONTRACTS[template as keyof typeof CONTRACTS] : CONTRACTS.landing) as unknown as typeof CONTRACTS.landing
