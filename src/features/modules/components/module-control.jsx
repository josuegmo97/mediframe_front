import { useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MODULE_LABEL } from '../modules.utils'
import { ModuleDialog } from './module-dialog'
import { ModuleStateBadge } from './module-state-badge'

/** Estado de un módulo con el botón para cambiarlo. `owner` = nombre del médico para el diálogo. */
export function ModuleControl({ licenseId, moduleKey, state, owner, disabled = false }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex min-w-0 items-center justify-between gap-2">
      <ModuleStateBadge state={state} />
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0"
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation()
          setOpen(true)
        }}
        aria-label={`Cambiar ${MODULE_LABEL[moduleKey] ?? moduleKey}`}
        title="Cambiar"
      >
        <SlidersHorizontal />
      </Button>
      <ModuleDialog open={open} onOpenChange={setOpen} licenseId={licenseId} moduleKey={moduleKey} state={state} owner={owner} />
    </div>
  )
}
