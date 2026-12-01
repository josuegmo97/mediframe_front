import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { formatNumber, formatRelative } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { installationPath } from '@/lib/installation-key'
import { installationMachine, installationSubtitle, lastActivity, liveStatus } from '../installations.utils'
import { LiveStatusBadge } from './live-status-badge'
import { SharedMacBadge } from './shared-mac-badge'

export function InstallationCard({ item }) {
  const last = lastActivity(item)
  const { computerName } = installationMachine(item)
  return (
    <Link to={installationPath(item)} className="block rounded-xl border border-border bg-surface p-4 shadow-card transition-colors hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:shadow-none">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold text-fg">
            <DoctorName entity={item} />
          </p>
          <p className="truncate text-xs text-fg-subtle">{installationSubtitle(item)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Badge variant="outline">v{item.version}</Badge>
          {liveStatus(item) && <LiveStatusBadge item={item} />}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-fg-muted">
        {item.license && <span className="font-mono text-xs">{formatLicenseCode(item.license.code)}</span>}
        {computerName && <span className="truncate text-xs">Nombre del equipo: {computerName}</span>}
        <SharedMacBadge item={item} />
      </div>
      <dl className="mt-3 grid grid-cols-4 gap-2 text-center">
        {[
          ['Pacientes', item.patients],
          ['Historias', item.histories],
          ['Usuarios', item.users],
          ['PDF', item.pdf],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-surface-2 py-2">
            <dd className="text-base font-semibold tabular-nums text-fg">{formatNumber(value)}</dd>
            <dt className="text-[11px] text-fg-subtle">{label}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-fg-subtle">
        {last.label} · {formatRelative(last.at)}
        {item.activity?.events ? ` · ${formatNumber(item.activity.events)} eventos en 30 d` : ''}
      </p>
    </Link>
  )
}
