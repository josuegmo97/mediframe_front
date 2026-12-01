import { Activity, CircleStop, FileText, MonitorSmartphone, RadioTower } from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { activityHighlights } from '../activity.utils'

/** Tiles del resumen de actividad (etiquetas cortas + pista para que no se trunquen en 5 columnas). `perDevice` oculta "Instalaciones activas" (detalle de una instalación). */
export function ActivityStatTiles({ summary, loading, perDevice = false }) {
  const h = summary ? activityHighlights(summary) : null
  const pending = loading && !summary
  return (
    <div className={cn('grid grid-cols-2 gap-3', perDevice ? 'lg:grid-cols-4' : 'md:grid-cols-3 xl:grid-cols-5')}>
      <StatTile label="Eventos" hint="En total" value={h?.total} icon={Activity} tone="accent" loading={pending} className={perDevice ? undefined : 'col-span-2 md:col-span-1'} />
      {!perDevice && <StatTile label="Instalaciones" value={h?.activeDevices} icon={MonitorSmartphone} tone="info" loading={pending} hint="Con actividad" />}
      <StatTile label="Estudios" value={h?.studiesEnded} icon={CircleStop} tone="success" loading={pending} hint="Finalizados" />
      <StatTile
        label="Documentos"
        value={h?.documentsExported}
        icon={FileText}
        tone="warning"
        loading={pending}
        hint={h?.studiesExported ? `+${formatNumber(h.studiesExported)} estudios exportados` : 'Exportados'}
      />
      <StatTile label="MediFrame Live" value={h?.liveEvents} icon={RadioTower} tone="neutral" loading={pending} hint="Eventos" />
    </div>
  )
}
