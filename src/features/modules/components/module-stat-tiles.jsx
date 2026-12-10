import { CalendarClock, KeyRound, MonitorPlay, Mic, Music } from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'

const ICONS = { dictation: Mic, live: MonitorPlay, music: Music }

const moduleHint = (s) => (s ? `${s.trial} en prueba · ${s.ending_soon} por vencer · ${s.expired} vencidos` : undefined)

/** Licencias en uso, activos por módulo y pruebas por vencer (≤ 3 días). */
export function ModuleStatTiles({ total, stats, loading, onFilter, activeFilter }) {
  const endingSoon = stats ? Object.values(stats).reduce((sum, s) => sum + s.ending_soon, 0) : undefined
  const expired = stats ? Object.values(stats).reduce((sum, s) => sum + s.expired, 0) : undefined
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      <StatTile label="Licencias en uso" value={total} icon={KeyRound} tone="accent" loading={loading} hint={expired != null ? `${expired} módulos vencidos` : undefined} onClick={onFilter ? () => onFilter('') : undefined} active={activeFilter === ''} />
      {[
        ['dictation', 'Dictado activo'],
        ['live', 'Live activo'],
        ['music', 'Música activa'],
      ].map(([key, label]) => (
        <StatTile key={key} label={label} value={stats?.[key]?.active} icon={ICONS[key]} tone="success" loading={loading} hint={moduleHint(stats?.[key])} />
      ))}
      <StatTile label="Por vencer" value={endingSoon} icon={CalendarClock} tone={endingSoon ? 'warning' : 'neutral'} loading={loading} hint="Pruebas con 3 días o menos" onClick={onFilter ? () => onFilter('por-vencer') : undefined} active={activeFilter === 'por-vencer'} />
    </div>
  )
}
