import { Badge } from '@/components/ui/badge'
import { LIVE_STATUS_META, liveStatus } from '../installations.utils'

/** Estado de MediFrame Live de una instalación; "—" si la app no envía detalles. */
export function LiveStatusBadge({ item }) {
  const meta = LIVE_STATUS_META[liveStatus(item)]
  if (!meta) return <span className="text-fg-subtle">—</span>
  return (
    <Badge variant={meta.tone} dot>
      {meta.label}
    </Badge>
  )
}
