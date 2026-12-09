import { Link } from 'react-router-dom'
import { formatNumber, formatRelative, formatUsd, shortId } from '@/lib/format'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { formatLicenseCode } from '@/lib/license-code'
import { voiceDeviceLabel } from '../voice-reports.utils'
import { DictationModuleCell } from './dictation-module-cell'

export function VoiceReportDeviceCard({ item, days }) {
  const usage = item.usage ?? {}
  const detailPath = `/dictado/${encodeURIComponent(item.device_id)}${days ? `?dias=${days}` : ''}`
  return (
    <div className="rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="flex items-start justify-between gap-2">
        <Link to={detailPath} className="min-w-0 hover:underline">
          <p className="truncate font-semibold text-fg">{voiceDeviceLabel(item)}</p>
          <p className="truncate font-mono text-xs text-fg-subtle">{shortId(item.device_id, 18)}</p>
        </Link>
        <DictationModuleCell item={item} />
      </div>
      <p className="mt-2 truncate text-sm text-fg-muted">
        <DoctorName entity={item} emptyLabel="Sin licencia vigente" />
        {item.license && ` · ${formatLicenseCode(item.license.code)}`}
      </p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
        {[
          ['Dictados', formatNumber(usage.success)],
          ['Costo', formatUsd(usage.cost_usd, { compact: true })],
          ['Usuarios', formatNumber(usage.distinct_users)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg bg-surface-2 py-2">
            <dd className="text-base font-semibold tabular-nums text-fg">{value}</dd>
            <dt className="text-[11px] text-fg-subtle">{label}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-fg-subtle">{usage.last_used_at ? `Último dictado ${formatRelative(usage.last_used_at)}` : 'Sin dictados en el rango'}</p>
    </div>
  )
}
