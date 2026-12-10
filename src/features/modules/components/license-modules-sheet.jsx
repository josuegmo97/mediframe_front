import { useEffect, useState } from 'react'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { SearchInput } from '@/components/ui/search-input'
import { deviceLabel } from '@/lib/device-description'
import { formatLicenseCode } from '@/lib/license-code'
import { MODULES, moduleStatus, searchModules } from '../modules.utils'
import { ModuleDialog } from './module-dialog'
import { ModuleRow } from './module-row'

const SEARCH_FROM = 7

function Group({ title, children, empty }) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">{title}</h3>
      {children.length ? <ul className="space-y-2">{children}</ul> : <p className="rounded-lg border border-dashed border-border px-3 py-4 text-center text-sm text-fg-subtle">{empty}</p>}
    </section>
  )
}

/**
 * Todos los módulos de una licencia en un panel lateral: primero los encendidos (o vencidos),
 * después los disponibles. Cada uno se cambia con el mismo diálogo que en la tabla.
 *
 * license: { _id, owner_name, code, device_description, modules } (fila de /licenses/modules o
 * licencia con `modules` = su `module_states`).
 */
export function LicenseModulesSheet({ open, onOpenChange, license }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)

  useEffect(() => {
    if (!open) {
      setQuery('')
      setEditing(null)
    }
  }, [open])

  if (!license) return null
  const states = license.modules ?? {}
  const modules = searchModules(query)
  const isOn = (module) => moduleStatus(states[module.key]).key !== 'off'
  const row = (module) => <ModuleRow key={module.key} module={module} state={states[module.key] ?? null} onChange={() => setEditing(module.key)} />
  const on = modules.filter(isOn)
  const off = modules.filter((m) => !isOn(m))
  const owner = license.owner_name || 'Sin nombre'

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="truncate text-lg font-semibold text-fg">{owner}</SheetTitle>
          <SheetDescription className="truncate text-sm text-fg-muted">
            <span className="font-mono">{formatLicenseCode(license.code)}</span> · {deviceLabel(license.device_description, 'Equipo sin descripción')}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-5">
          {MODULES.length >= SEARCH_FROM && <SearchInput value={query} onChange={setQuery} delay={0} placeholder="Buscar módulo…" aria-label="Buscar módulo" />}
          <Group title={`Activos · ${on.length}`} empty={query ? 'Ningún módulo activo coincide.' : 'Ningún módulo activo. Actívalos desde la lista de abajo.'}>
            {on.map(row)}
          </Group>
          <Group title={`Disponibles · ${off.length}`} empty={query ? 'Ningún módulo disponible coincide.' : 'Todos los módulos están activos.'}>
            {off.map(row)}
          </Group>
          <p className="text-xs text-fg-subtle">Apagados por defecto: la app los oculta. Fechas en hora de Venezuela.</p>
        </SheetBody>
        {/* Dentro del panel para que Radix lo apile como diálogo anidado. */}
        <ModuleDialog
          open={Boolean(editing)}
          onOpenChange={(next) => !next && setEditing(null)}
          licenseId={license._id}
          moduleKey={editing}
          state={editing ? states[editing] ?? null : null}
          owner={owner}
        />
      </SheetContent>
    </Sheet>
  )
}
