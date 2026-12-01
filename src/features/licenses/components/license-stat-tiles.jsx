import { CheckCircle2, KeyRound, MonitorCheck, XCircle } from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'
import { LICENSE_STATUS } from '@/lib/constants'
import { formatNumber } from '@/lib/format'

/**
 * Tiles de licencias por estado. Con `onSelectStatus` actúan como filtro de la lista (página de
 * licencias); sin él, cada tile enlaza a la lista filtrada (inicio).
 * Las pistas salen de lo que traiga `stats`: `expiringSoon` (cálculo en cliente) o
 * `avgDaysPermission` (endpoint /licenses/stats).
 */
export function LicenseStatTiles({ stats, loading, activeStatus = '', onSelectStatus }) {
  const asFilter = typeof onSelectStatus === 'function'
  const avg = stats?.avgDaysPermission ? Math.round(stats.avgDaysPermission) : null

  // Props de navegación de cada tile según el modo
  const nav = (status) => {
    if (!asFilter) return { to: status === '' ? '/licencias' : `/licencias?estado=${status}` }
    if (status === '') return { onClick: () => onSelectStatus(''), active: activeStatus === '' }
    const selected = String(activeStatus) === String(status)
    return { onClick: () => onSelectStatus(selected ? '' : String(status)), active: selected }
  }

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <StatTile label={asFilter ? 'Total' : 'Licencias'} value={stats?.total} icon={KeyRound} tone="accent" loading={loading} hint={avg ? `Promedio ${formatNumber(avg)} días` : undefined} {...nav('')} />
      <StatTile label="Disponibles" value={stats?.available} icon={CheckCircle2} tone="success" loading={loading} {...nav(LICENSE_STATUS.AVAILABLE)} />
      <StatTile label="En uso" value={stats?.inUse} icon={MonitorCheck} tone="info" loading={loading} hint={stats?.expiringSoon ? `${stats.expiringSoon} vencen en 7 días` : undefined} {...nav(LICENSE_STATUS.IN_USE)} />
      <StatTile label="Expiradas" value={stats?.expired} icon={XCircle} tone="danger" loading={loading} {...nav(LICENSE_STATUS.EXPIRED)} />
    </div>
  )
}
