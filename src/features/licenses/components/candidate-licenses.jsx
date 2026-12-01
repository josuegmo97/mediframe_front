import { Link } from 'react-router-dom'
import { LICENSE_STATUS_META } from '@/lib/constants'
import { formatLicenseCode } from '@/lib/license-code'
import { ownerName } from '@/lib/license-resolution'

/**
 * Licencias candidatas de un equipo con varias cuentas: se listan todas (sin elegir una) para
 * que el administrador abra la correcta. `licenses`: [{ id|_id, code, owner_name, status }].
 */
export function CandidateLicenses({ licenses, title = 'Licencias de este equipo' }) {
  const items = (licenses ?? []).filter((license) => license?.code)
  if (!items.length) return <p className="text-sm text-fg-muted">No hay licencias candidatas.</p>
  return (
    <div className="rounded-lg border border-border">
      <p className="border-b border-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-fg-muted">{title}</p>
      <ul className="divide-y divide-border">
        {items.map((license) => {
          const id = license.id ?? license._id
          const status = LICENSE_STATUS_META[license.status]?.label
          const content = (
            <>
              <span className="min-w-0">
                <span className="block truncate text-fg">{ownerName(license) ?? 'Sin nombre'}</span>
                <span className="block font-mono text-xs text-fg-subtle">{formatLicenseCode(license.code)}</span>
              </span>
              {status && <span className="shrink-0 text-xs text-fg-subtle">{status}</span>}
            </>
          )
          return (
            <li key={license.code}>
              {id ? (
                <Link to={`/licencias/${id}`} className="flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors hover:bg-surface-2">
                  {content}
                </Link>
              ) : (
                <div className="flex items-center justify-between gap-3 px-3 py-2 text-sm">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
