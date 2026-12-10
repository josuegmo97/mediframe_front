import { Badge } from '@/components/ui/badge'
import { activeModules } from '../modules.utils'

const suffix = ({ status, state }) => {
  if (status.key === 'expired') return ' · vencido'
  if (status.key === 'trial' && Number.isFinite(state?.days_left)) return state.days_left === 0 ? ' · hoy' : ` · ${state.days_left} d`
  return ''
}

/**
 * Módulos encendidos (o vencidos) de una licencia como chips de color según su estado; los que
 * no caben se resumen en "+N". Escala a cualquier cantidad de módulos.
 */
export function ModuleChips({ states, max = 4 }) {
  const entries = activeModules(states)
  if (entries.length === 0) return <span className="text-sm text-fg-subtle">Sin módulos</span>
  const shown = entries.slice(0, max)
  const hidden = entries.slice(max)
  return (
    <ul className="flex flex-wrap items-center gap-1.5" aria-label="Módulos activos">
      {shown.map((entry) => {
        const Icon = entry.module.icon
        return (
          <li key={entry.module.key}>
            <Badge variant={entry.status.tone} title={`${entry.module.label}: ${entry.status.label}`} className="gap-1 px-2">
              {Icon && <Icon className="h-3 w-3" aria-hidden="true" />}
              {entry.module.short}
              <span className="font-medium opacity-80">{suffix(entry)}</span>
            </Badge>
          </li>
        )
      })}
      {hidden.length > 0 && (
        <li>
          <Badge variant="outline" className="px-2" title={hidden.map((e) => `${e.module.label}: ${e.status.label}`).join('\n')}>
            +{hidden.length}
          </Badge>
        </li>
      )}
    </ul>
  )
}
