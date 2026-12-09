import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/cn'
import { moduleStatus, moduleStatusDetail } from '../modules.utils'

/** Estado de un módulo: Apagado / Permanente / Prueba · N días / Vencido, con el vencimiento debajo. */
export function ModuleStateBadge({ state, showDetail = true, className }) {
  const status = moduleStatus(state)
  const detail = showDetail ? moduleStatusDetail(state) : null
  return (
    <span className={cn('inline-flex min-w-0 flex-col items-start gap-0.5', className)}>
      <Badge variant={status.tone} dot>
        {status.label}
      </Badge>
      {detail && <span className="truncate text-xs text-fg-subtle">{detail}</span>}
    </span>
  )
}
