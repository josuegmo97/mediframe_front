import { Link } from 'react-router-dom'
import { RadioTower } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { LIVE_STATUS_META } from '../installations.utils'

const SEGMENTS = [
  { key: 'running', bar: 'bg-success', hint: 'Servidor encendido en su último envío' },
  { key: 'enabled', bar: 'bg-info', hint: 'Activado pero sin servidor encendido' },
  { key: 'off', bar: 'bg-fg-subtle/40', hint: 'Función desactivada' },
]

/** Adopción de MediFrame Live entre las instalaciones que ya envían detalles (`adoption` = liveAdoption()). */
export function LiveAdoptionCard({ adoption, total, loading }) {
  const reporting = adoption?.reporting ?? 0
  const pct = (value) => (reporting ? Math.round((value / reporting) * 100) : 0)
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="text-base">MediFrame Live</CardTitle>
        <CardDescription>
          {reporting && total ? `Estado en ${formatNumber(reporting)} de ${formatNumber(total)} instalaciones que ya envían detalles.` : 'Estado de Live en cada instalación.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {loading ? (
          <div className="space-y-3">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : reporting === 0 ? (
          <EmptyState compact icon={RadioTower} title="Sin datos de Live" description="Aparecerá cuando las instalaciones actualicen la app." />
        ) : (
          <div className="space-y-4">
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-2" role="img" aria-label={SEGMENTS.map((s) => `${LIVE_STATUS_META[s.key].label}: ${adoption[s.key]}`).join(', ')}>
              {SEGMENTS.map((s) => (adoption[s.key] ? <div key={s.key} className={cn('h-full', s.bar)} style={{ width: `${pct(adoption[s.key])}%` }} /> : null))}
            </div>
            <ul className="space-y-2.5">
              {SEGMENTS.map((s) => (
                <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 shrink-0 rounded-sm', s.bar)} aria-hidden="true" />
                    <span className="min-w-0">
                      <span className="block text-fg">{LIVE_STATUS_META[s.key].label}</span>
                      <span className="block truncate text-xs text-fg-subtle">{s.hint}</span>
                    </span>
                  </span>
                  <span className="shrink-0 tabular-nums text-fg">
                    <span className="font-semibold">{formatNumber(adoption[s.key])}</span>
                    <span className="ml-1 text-xs text-fg-subtle">{pct(adoption[s.key])}%</span>
                  </span>
                </li>
              ))}
            </ul>
            <Link to="/instalaciones" className="inline-block text-sm text-primary underline-offset-2 hover:underline">
              Ver instalaciones
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
