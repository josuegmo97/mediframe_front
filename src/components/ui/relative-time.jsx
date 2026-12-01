import { formatDateTime, formatRelative } from '@/lib/format'

/** Fecha relativa ("hace 3 horas") con la fecha absoluta en el `title`; "—" si no hay fecha. */
export function RelativeTime({ value, className = 'text-fg-muted' }) {
  if (!value) return <span className="text-fg-subtle">—</span>
  return (
    <span className={className} title={formatDateTime(value)}>
      {formatRelative(value)}
    </span>
  )
}
