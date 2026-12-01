import { useSearchParams } from 'react-router-dom'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Segmented } from '@/components/ui/segmented'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useListFilters } from '@/hooks/use-list-filters'
import { useActivitySummaryQuery } from '@/features/activity/activity.queries'
import { ACTIVITY_RANGES, DEFAULT_ACTIVITY_RANGE, normalizeRange } from '@/features/activity/activity.utils'
import { ActivityChart } from '@/features/activity/components/activity-chart'
import { ActivityLog } from '@/features/activity/components/activity-log'
import { ActivityStatTiles } from '@/features/activity/components/activity-stat-tiles'
import { TopInstallationsCard } from '@/features/activity/components/top-installations-card'
import { useInstallationsQuery } from '@/features/installations/installations.queries'

// `dias` (rango del resumen) convive en la URL con los filtros del registro
const RANGE_DEFAULTS = { dias: DEFAULT_ACTIVITY_RANGE }

export default function ActivityPage() {
  useDocumentTitle('Actividad')
  const { filters, setFilter } = useListFilters(RANGE_DEFAULTS)
  const days = normalizeRange(filters.dias)
  // Con un usuario elegido en el registro, el resumen también se filtra por él
  const [searchParams] = useSearchParams()
  const userRef = searchParams.get('usuario') || undefined
  const summary = useActivitySummaryQuery({ days: Number(days), ...(userRef ? { user_ref: userRef } : {}) })
  // Solo para el select de instalación del registro
  const installations = useInstallationsQuery()

  return (
    <div className="space-y-8">
      <PageHeader
        title="Actividad"
        description="Lo que pasa en cada instalación de MediFrame: sesiones, estudios, documentos y exportaciones, MediFrame Live y dictado."
      />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Resumen</h2>
          <Segmented label="Rango de días" value={days} onValueChange={(value) => setFilter('dias', value)} options={ACTIVITY_RANGES} size="sm" className="w-auto min-w-[15rem]" />
        </div>
        {summary.isError && !summary.data ? (
          <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
        ) : (
          <>
            <ActivityStatTiles summary={summary.data} loading={summary.isPending} />
            <div className="grid gap-6 lg:grid-cols-3">
              <ActivityChart summary={summary.data} loading={summary.isPending} className="lg:col-span-2" />
              <TopInstallationsCard devices={summary.data?.top_devices} days={summary.data?.days} loading={summary.isPending} />
            </div>
          </>
        )}
      </section>

      <ActivityLog installations={installations.data?.items} />
    </div>
  )
}
