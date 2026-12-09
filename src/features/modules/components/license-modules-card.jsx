import { Blocks } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { MODULES } from '../modules.utils'
import { ModuleControl } from './module-control'

/** Módulos extra de una licencia en uso (detalle de licencia). Usa el virtual `module_states` del backend. */
export function LicenseModulesCard({ license }) {
  const states = license.module_states ?? {}
  return (
    <Card className="xl:col-span-2">
      <CardHeader className="flex-row items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/20 text-fg-muted">
          <Blocks className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <CardTitle>Módulos</CardTitle>
          <CardDescription>Apagados por defecto: la app los oculta. Las fechas son en hora de Venezuela.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-3 sm:grid-cols-2">
          {MODULES.map(({ key, label }) => (
            <li key={key} className="space-y-2 rounded-lg border border-border p-3">
              <p className="text-sm font-semibold text-fg">{label}</p>
              <ModuleControl licenseId={license._id} moduleKey={key} state={states[key] ?? null} owner={license.owner_name || undefined} />
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
