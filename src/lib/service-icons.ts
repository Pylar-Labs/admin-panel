// Iconos de servicio: se guarda el nombre del contrato; el panel muestra el dibujo y su nombre en español.
import { createLucideIcon, Gift, Leaf, Mail, MapPin, MessageCircle, Phone, ShoppingBag, Star, Truck, type LucideIcon } from 'lucide-react'

// `lucide-react` ya no trae logos de marcas.
const Instagram = createLucideIcon('instagram', [
  ['rect', { width: '20', height: '20', x: '2', y: '2', rx: '5', key: 'frame' }],
  ['circle', { cx: '12', cy: '12', r: '4', key: 'lens' }],
  ['path', { d: 'M17.5 6.5h.01', key: 'dot' }],
])
const Facebook = createLucideIcon('facebook', [
  ['path', { d: 'M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z', key: 'f' }],
])

export const SERVICE_ICONS: Record<string, { name: string; Icon: LucideIcon }> = {
  ShoppingBag: { name: 'Bolsa', Icon: ShoppingBag },
  Truck: { name: 'Camión', Icon: Truck },
  Gift: { name: 'Regalo', Icon: Gift },
  Leaf: { name: 'Hoja', Icon: Leaf },
  Star: { name: 'Estrella', Icon: Star },
  Phone: { name: 'Teléfono', Icon: Phone },
  Mail: { name: 'Sobre', Icon: Mail },
  MapPin: { name: 'Ubicación', Icon: MapPin },
  MessageCircle: { name: 'Mensaje', Icon: MessageCircle },
  Instagram: { name: 'Instagram', Icon: Instagram },
  Facebook: { name: 'Facebook', Icon: Facebook },
}
