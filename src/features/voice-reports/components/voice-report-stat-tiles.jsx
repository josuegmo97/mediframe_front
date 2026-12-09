import { AlertTriangle, DollarSign, Mic, MonitorSmartphone, Users } from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'
import { formatUsd } from '@/lib/format'

/** Resumen del rango (últimos N días, hora de Venezuela). `basePath` permite enlazar desde Inicio. */
export function VoiceReportStatTiles({ stats, range, loading, basePath = '/dictado' }) {
  const totals = stats?.totals ?? {}
  const rangeHint = range?.days ? `Últimos ${range.days} días` : undefined
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <StatTile
        label="Equipos"
        value={stats?.total}
        icon={MonitorSmartphone}
        tone="accent"
        loading={loading}
        to={basePath}
        hint={stats ? `${stats.enabled ?? 0} con el módulo activo` : undefined}
        className="col-span-2 md:col-span-1"
      />
      <StatTile label="Dictados" value={totals.success} icon={Mic} tone="success" loading={loading} hint={rangeHint} />
      <StatTile label="Errores" value={totals.errors} icon={AlertTriangle} tone={totals.errors ? 'danger' : 'neutral'} loading={loading} />
      <StatTile label="Costo" value={loading ? undefined : formatUsd(totals.cost_usd)} icon={DollarSign} tone="warning" loading={loading} hint="Estimado con las tarifas de DeepSeek" />
      <StatTile label="Usuarios distintos" value={totals.distinct_users} icon={Users} tone="info" loading={loading} hint={totals.sessions != null ? `${totals.sessions} sesiones` : undefined} />
    </div>
  )
}
