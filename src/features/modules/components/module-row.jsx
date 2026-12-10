import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ModuleIcon } from './module-icon'
import { ModuleStateBadge } from './module-state-badge'

/** Un módulo de una licencia: icono, nombre, descripción, estado y botón para cambiarlo. */
export function ModuleRow({ module, state, onChange }) {
  return (
    <li className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3">
      <ModuleIcon module={module} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-fg">{module.label}</p>
        <p className="truncate text-xs text-fg-subtle">{module.description}</p>
      </div>
      <ModuleStateBadge state={state} className="shrink-0 items-end" />
      <Button variant="ghost" size="icon-sm" className="shrink-0" onClick={onChange} aria-label={`Cambiar ${module.label}`} title="Cambiar">
        <SlidersHorizontal />
      </Button>
    </li>
  )
}
