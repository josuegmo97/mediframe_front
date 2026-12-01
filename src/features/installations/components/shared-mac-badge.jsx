import { Laptop } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Tooltip } from '@/components/ui/tooltip'
import { formatNumber } from '@/lib/format'
import { isSharedMac } from '../installations.utils'

/** "Mac compartido · N cuentas": varias cuentas del sistema usan MediFrame en el mismo equipo. */
export function SharedMacBadge({ item }) {
  if (!isSharedMac(item)) return null
  return (
    <Tooltip content="Varias cuentas del sistema usan MediFrame en este equipo; cada una tiene sus propios médicos y licencias.">
      <span>
        <Badge variant="neutral">
          <Laptop className="h-3 w-3" aria-hidden="true" />
          Mac compartido · {formatNumber(item.device_installations)} cuentas
        </Badge>
      </span>
    </Tooltip>
  )
}
