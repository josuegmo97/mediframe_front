import { Link } from 'react-router-dom'
import { RelativeTime } from '@/components/ui/relative-time'
import { formatDateTime } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'
import { currentTermsAcceptances } from '../license-terms.utils'
import { AcceptanceCountBadge, UserTypeBadge } from './terms-badges'
import { TermsRowActions } from './terms-row-actions'

/** Card móvil de una solicitud vigente con sus aceptaciones. */
export function TermsLicenseCard({ license, onAction }) {
  const acceptances = currentTermsAcceptances(license)
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="flex items-start justify-between gap-2">
        <Link to={`/licencias/${license._id}`} className="min-w-0 flex-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
          <p className="font-mono text-base tracking-wider text-fg">{formatLicenseCode(license.code)}</p>
          <p className="truncate text-sm text-fg-muted">{license.owner_name || 'Sin propietario'}</p>
        </Link>
        <TermsRowActions license={license} onAction={onAction} />
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <AcceptanceCountBadge license={license} />
        <span className="text-xs text-fg-subtle">
          Solicitada <RelativeTime value={license.terms_requested_at} />
        </span>
      </div>
      {acceptances.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
          {acceptances.map((item, index) => (
            <li key={`${item.accepted_at}-${index}`} className="flex items-center justify-between gap-2">
              <span className="truncate text-fg">{item.user_name || 'Usuario sin nombre'}</span>
              <span className="shrink-0 text-xs text-fg-subtle">{formatDateTime(item.accepted_at)}</span>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}

/** Card móvil de una aceptación (fila de termsAcceptanceRows). */
export function AcceptanceCard({ row }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 truncate font-medium text-fg">{row.user_name || 'Usuario sin nombre'}</p>
        <UserTypeBadge isSubUser={row.is_sub_user} />
      </div>
      <p className="mt-1 text-xs text-fg-subtle">{formatDateTime(row.accepted_at)}</p>
      <Link to={`/licencias/${row.license._id}`} className="mt-2 block font-mono text-sm tracking-wider text-fg-muted hover:text-fg">
        {formatLicenseCode(row.license.code)}
      </Link>
    </article>
  )
}
