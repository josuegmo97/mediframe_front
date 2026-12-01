import { useState } from 'react'
import { FileCheck2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatDateTime, formatRelative } from '@/lib/format'
import { currentTermsAcceptances } from '../license-terms.utils'
import { TermsRequestDialog } from './terms-request-dialog'
import { UserTypeBadge } from './terms-badges'

/** Solicitud de aceptación de términos de una licencia y sus aceptaciones vigentes. */
export function LicenseTermsSection({ license }) {
  const [confirming, setConfirming] = useState(null) // 'request' | 'cancel' | null
  const pending = Boolean(license.terms_request_id)
  const acceptances = currentTermsAcceptances(license)

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-fg">
            Términos y condiciones de uso
            {pending && <Badge variant="info" dot>Solicitados</Badge>}
          </h3>
          <p className="text-sm text-fg-muted">
            Cada usuario y sub-usuario de esta licencia deberá leer y aceptar los términos al iniciar sesión o, si ya tiene la app abierta, en menos de 10 minutos (con internet).
          </p>
          {pending && license.terms_requested_at && (
            <p className="text-xs text-fg-subtle">
              Solicitados el {formatDateTime(license.terms_requested_at)} ({formatRelative(license.terms_requested_at)})
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {pending && (
            <Button variant="ghost" size="sm" onClick={() => setConfirming('cancel')}>
              Cancelar solicitud
            </Button>
          )}
          <Button variant="outline" size="sm" leftIcon={<FileCheck2 />} onClick={() => setConfirming('request')}>
            {pending ? 'Volver a solicitar' : 'Solicitar aceptación'}
          </Button>
        </div>
      </div>

      {pending && (
        <div className="rounded-lg border border-border">
          <p className="border-b border-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-fg-muted">
            Aceptaciones ({acceptances.length})
          </p>
          {acceptances.length === 0 ? (
            <p className="px-3 py-3 text-sm text-fg-muted">Aún nadie ha aceptado esta solicitud.</p>
          ) : (
            <ul className="divide-y divide-border">
              {acceptances.map((item, index) => (
                <li key={`${item.accepted_at}-${index}`} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="truncate text-fg">{item.user_name || 'Usuario sin nombre'}</span>
                    {item.is_sub_user && <UserTypeBadge isSubUser />}
                  </span>
                  <span className="text-xs text-fg-subtle">{formatDateTime(item.accepted_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <TermsRequestDialog license={license} mode={confirming} onClose={() => setConfirming(null)} />
    </section>
  )
}
