import { cn } from '@/lib/cn'
import { eventMeta } from '../activity-events'

const CATEGORY_TONE = {
  estudios: 'bg-success/15 text-success-fg dark:text-success',
  sesiones: 'bg-info/15 text-info-fg dark:text-info',
  documentos: 'bg-warning/15 text-warning-fg dark:text-warning',
  live: 'bg-accent/25 text-fg',
  dictado: 'bg-danger/10 text-danger-text',
  musica: 'bg-chart-6/15 text-chart-6',
  sistema: 'bg-surface-2 text-fg-muted',
}

/** Icono del tipo de evento sobre un fondo con el tono de su categoría. */
export function EventIcon({ type, className }) {
  const meta = eventMeta(type)
  const Icon = meta.icon
  return (
    <span className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', CATEGORY_TONE[meta.category] ?? CATEGORY_TONE.sistema, className)}>
      <Icon className="h-4 w-4" aria-hidden="true" />
    </span>
  )
}
