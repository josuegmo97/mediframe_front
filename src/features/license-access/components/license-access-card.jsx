import { useState } from 'react'
import { PauseCircle, PlayCircle, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { LicenseTermsSection } from '@/features/license-terms/components/license-terms-section'
import { LICENSE_STATUS } from '@/lib/constants'
import { formatDateTime, formatRelative } from '@/lib/format'
import { effectiveLicenseStatus } from '@/lib/license-code'
import { isLicensePaused } from '../license-access.utils'
import { PauseLicenseDialog } from './pause-license-dialog'

function PauseSection({ license }) {
  const [confirming, setConfirming] = useState(false)
  const paused = isLicensePaused(license)
  const inUse = effectiveLicenseStatus(license) === LICENSE_STATUS.IN_USE

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
            Pausa de la licencia
            {paused && <Badge variant="warning" dot>Pausada</Badge>}
          </h3>
          <p className="text-sm text-fg-muted">
            {paused
              ? 'La app muestra "cuenta en mantenimiento" y no permite crear pacientes, estudios ni continuar estudios. Los días siguen corriendo.'
              : 'Al pausarla, el usuario puede navegar pero no crear pacientes, estudios ni continuar estudios. Los días siguen corriendo.'}
          </p>
          {paused && license.paused_at && (
            <p className="text-xs text-fg-subtle">Pausada el {formatDateTime(license.paused_at)} ({formatRelative(license.paused_at)})</p>
          )}
          {!inUse && !paused && <p className="text-xs text-fg-subtle">Solo se pueden pausar licencias en uso.</p>}
        </div>
        <Button
          variant={paused ? 'primary' : 'outline'}
          size="sm"
          disabled={!inUse && !paused}
          leftIcon={paused ? <PlayCircle /> : <PauseCircle />}
          onClick={() => setConfirming(true)}
        >
          {paused ? 'Reanudar' : 'Pausar'}
        </Button>
      </div>

      <PauseLicenseDialog license={license} open={confirming} onOpenChange={setConfirming} />
    </section>
  )
}

/** Control de acceso de una licencia en uso: pausa y solicitud de términos. */
export function LicenseAccessCard({ license }) {
  return (
    <Card className="xl:col-span-2">
      <CardHeader className="flex-row items-center gap-3">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/20 text-fg-muted">
          <ShieldAlert className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <CardTitle>Control de acceso</CardTitle>
          <CardDescription>Los cambios llegan a la app al abrirla con internet o, si ya está abierta, en menos de 10 minutos.</CardDescription>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <PauseSection license={license} />
        <div className="border-t border-border" />
        <LicenseTermsSection license={license} />
      </CardContent>
    </Card>
  )
}
