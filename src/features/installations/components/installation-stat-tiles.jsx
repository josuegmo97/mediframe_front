import { Activity, FileText, FolderHeart, MonitorSmartphone, RadioTower, Stethoscope, Users } from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'
import { formatNumber } from '@/lib/format'

/** Tiles de la flota (instalaciones, activas, Live) y de los contadores acumulados. */
export function InstallationStatTiles({ stats, loading }) {
  const totals = stats?.totals ?? {}
  const total = stats?.total
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile
          label="Instalaciones"
          value={total}
          icon={MonitorSmartphone}
          tone="accent"
          loading={loading}
          hint={stats ? `${formatNumber(stats.withLicense)} con licencia · ${formatNumber(stats.withoutLicense)} sin licencia` : undefined}
        />
        <StatTile
          label="Activas (30 d)"
          value={stats?.activeLast30d}
          icon={Activity}
          tone="success"
          loading={loading}
          hint={stats?.activeLast30d != null && total ? `Con eventos en 30 días, de ${formatNumber(total)}` : undefined}
        />
        <StatTile
          label="Con Live activo"
          value={stats?.liveEnabled}
          icon={RadioTower}
          tone="info"
          loading={loading}
          hint={stats?.liveRunning != null ? `${formatNumber(stats.liveRunning)} con el servidor encendido` : undefined}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pacientes" value={totals.patients} icon={Stethoscope} tone="info" loading={loading} />
        <StatTile label="Historias" value={totals.histories} icon={FolderHeart} tone="success" loading={loading} />
        <StatTile label="Usuarios de la app" value={totals.users} icon={Users} tone="neutral" loading={loading} />
        <StatTile label="PDF generados" value={totals.pdf} icon={FileText} tone="warning" loading={loading} />
      </div>
    </div>
  )
}
