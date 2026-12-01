import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { formatDateTime, formatRelative, shortId } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'
import { SupportRowActions } from './support-row-actions'
import { SupportStatusBadge } from './support-status-badge'

/**
 * Quién escribió: el médico de la licencia del mensaje (resolveSupportLicense) o "Varias
 * licencias en este equipo" si el Mac tiene varias y el mensaje es de una app sin código.
 */
export function SupportSender({ message, resolution }) {
  const known = resolution?.license || resolution?.license_ambiguous
  return (
    <div className="min-w-0 max-w-[14rem]">
      {known ? (
        <p className="truncate text-fg">
          <DoctorName entity={resolution} />
        </p>
      ) : message.license_code ? (
        <p className="truncate font-mono text-xs text-fg">{formatLicenseCode(message.license_code)}</p>
      ) : null}
      <p className="truncate font-mono text-xs text-fg-subtle">{shortId(message.device, 18)}</p>
    </div>
  )
}

export function SupportMessageCard({ message, resolution }) {
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs text-fg-subtle" title={formatDateTime(message.created_at)}>
            {formatRelative(message.created_at)}
          </p>
          <div className="text-sm font-medium">
            <SupportSender message={message} resolution={resolution} />
          </div>
        </div>
        <SupportRowActions message={message} />
      </div>
      <Link to={`/soporte/${message._id}`} className="mt-2 block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
        <p className="line-clamp-3 text-sm text-fg">{message.message}</p>
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SupportStatusBadge status={message.status} />
        <Badge variant="outline">v{message.version}</Badge>
      </div>
    </article>
  )
}
