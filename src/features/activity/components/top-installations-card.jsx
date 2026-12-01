import { Link } from 'react-router-dom'
import { Trophy } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { parseDeviceDescription } from '@/lib/device-description'
import { installationKeyOf, installationPath } from '@/lib/installation-key'
import { formatLicenseCode } from '@/lib/license-code'
import { formatNumber, formatRelative } from '@/lib/format'

/** Instalaciones con más eventos en el período (top_devices de GET /usage/activity). */
export function TopInstallationsCard({ devices, loading, days }) {
  const items = devices ?? []
  const max = Math.max(1, ...items.map((d) => Number(d.events) || 0))
  return (
    <Card className="flex flex-col">
      <CardHeader>
        <CardTitle className="text-base">Instalaciones más activas</CardTitle>
        <CardDescription>{days ? `Por número de eventos en los últimos ${days} días.` : 'Por número de eventos.'}</CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        {loading && !devices ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState compact icon={Trophy} title="Sin actividad" description="Ninguna instalación ha enviado eventos en este período." />
        ) : (
          <ol className="space-y-3">
            {items.map((device) => {
              // Solo el modelo: el nombre del equipo puede ser de otra cuenta del mismo Mac
              const parsed = parseDeviceDescription((device.license ?? device.licenses?.[0])?.device_description)
              const model = parsed?.modelLabel ?? parsed?.model ?? null
              return (
                <li key={installationKeyOf(device)}>
                  <Link to={installationPath(device)} className="group block rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="min-w-0 truncate text-sm font-medium text-fg group-hover:text-primary">
                        <DoctorName entity={device} />
                        {device.license?.code && <span className="ml-1.5 font-mono text-xs text-fg-subtle">{formatLicenseCode(device.license.code)}</span>}
                      </p>
                      <span className="shrink-0 text-sm font-semibold tabular-nums text-fg">{formatNumber(device.events)}</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-accent/20" aria-hidden="true">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.round(((Number(device.events) || 0) / max) * 100)}%` }} />
                    </div>
                    <p className="mt-1 truncate text-xs text-fg-subtle">
                      {[model, device.last_event_at ? `Último evento ${formatRelative(device.last_event_at)}` : null].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </Link>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
