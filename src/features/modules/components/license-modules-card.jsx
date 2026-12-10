import { useState } from 'react'
import { Blocks, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MODULES, activeModules } from '../modules.utils'
import { LicenseModulesSheet } from './license-modules-sheet'
import { ModuleDialog } from './module-dialog'
import { ModuleRow } from './module-row'

/**
 * Módulos de una licencia en uso (detalle de licencia): solo los encendidos o vencidos, y
 * "Gestionar" abre el panel con el catálogo completo. Usa el virtual `module_states` del backend.
 */
export function LicenseModulesCard({ license }) {
  const [managing, setManaging] = useState(false)
  const [editing, setEditing] = useState(null)
  const states = license.module_states ?? {}
  const entries = activeModules(states)
  const owner = license.owner_name || undefined

  return (
    <Card className="xl:col-span-2">
      <CardHeader className="flex-row items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/20 text-fg-muted">
          <Blocks className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle>Módulos</CardTitle>
          <CardDescription>
            {entries.length} de {MODULES.length} activos. Apagados por defecto: la app los oculta. Fechas en hora de Venezuela.
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" className="shrink-0" leftIcon={<Settings2 />} onClick={() => setManaging(true)}>
          Gestionar
        </Button>
      </CardHeader>
      <CardContent>
        {entries.length ? (
          <ul className="grid gap-2 lg:grid-cols-2">
            {entries.map(({ module, state }) => (
              <ModuleRow key={module.key} module={module} state={state} onChange={() => setEditing(module.key)} />
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-fg-subtle">
            Ningún módulo activo. Usa <span className="font-medium text-fg-muted">Gestionar</span> para activar uno.
          </p>
        )}
      </CardContent>
      <LicenseModulesSheet open={managing} onOpenChange={setManaging} license={{ ...license, modules: states }} />
      <ModuleDialog
        open={Boolean(editing)}
        onOpenChange={(next) => !next && setEditing(null)}
        licenseId={license._id}
        moduleKey={editing}
        state={editing ? states[editing] ?? null : null}
        owner={owner}
      />
    </Card>
  )
}
