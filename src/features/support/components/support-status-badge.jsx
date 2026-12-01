import { Badge } from '@/components/ui/badge'
import { SUPPORT_STATUS_META } from '@/lib/constants'

export function SupportStatusBadge({ status }) {
  const meta = SUPPORT_STATUS_META[Number(status)] ?? { label: 'Desconocido', tone: 'neutral' }
  return (
    <Badge variant={meta.tone} dot>
      {meta.label}
    </Badge>
  )
}
