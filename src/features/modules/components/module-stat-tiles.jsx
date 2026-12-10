import { Blocks, CalendarClock, CalendarX2, KeyRound } from 'lucide-react'
import { StatTile } from '@/components/ui/stat-tile'

/**
 * Resumen del alcance elegido (todos los módulos o uno): siempre cuatro tiles, sin importar
 * cuántos módulos existan. Cada tile aplica el filtro de estado correspondiente.
 */
export function ModuleStatTiles({ summary, module, loading, onFilter, activeFilter }) {
  const tiles = [
    { filter: '', label: 'Licencias en uso', value: summary?.total, icon: KeyRound, tone: 'accent', hint: module ? `Alcance: ${module.label}` : 'Todos los módulos' },
    {
      filter: 'con',
      label: module ? `Con ${module.short}` : 'Con módulos',
      value: summary?.active,
      icon: module?.icon ?? Blocks,
      tone: 'success',
      hint: summary ? `${summary.trial} en prueba` : undefined,
    },
    { filter: 'por-vencer', label: 'Por vencer', value: summary?.endingSoon, icon: CalendarClock, tone: summary?.endingSoon ? 'warning' : 'neutral', hint: 'Pruebas con 3 días o menos' },
    { filter: 'vencidos', label: 'Vencidos', value: summary?.expired, icon: CalendarX2, tone: summary?.expired ? 'danger' : 'neutral', hint: 'Se ocultaron solos al vencer' },
  ]
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map((tile) => (
        <StatTile
          key={tile.filter || 'all'}
          label={tile.label}
          value={tile.value}
          icon={tile.icon}
          tone={tile.tone}
          hint={tile.hint}
          loading={loading}
          onClick={onFilter ? () => onFilter(tile.filter) : undefined}
          active={activeFilter === tile.filter}
        />
      ))}
    </div>
  )
}
