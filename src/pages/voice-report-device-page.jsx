import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, Blocks, Check, DollarSign, Mic, Timer, Users } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Segmented } from '@/components/ui/segmented'
import { StatTile } from '@/components/ui/stat-tile'
import { PageSkeleton } from '@/components/layout/page-skeleton'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { ModuleStateBadge } from '@/features/modules/components/module-state-badge'
import { DictationModuleCell } from '@/features/voice-reports/components/dictation-module-cell'
import { VoiceReportUsageTable } from '@/features/voice-reports/components/voice-report-usage-table'
import { useVoiceReportDeviceQuery } from '@/features/voice-reports/voice-reports.queries'
import { DEFAULT_RANGE_DAYS, RANGE_OPTIONS, modulesPath, parseRangeDays, voiceDeviceLabel } from '@/features/voice-reports/voice-reports.utils'
import { isLicenseAmbiguous, ownerName } from '@/lib/license-resolution'
import { normalizeDeviceId, parseDeviceDescription } from '@/lib/device-description'
import { formatDateTime, formatDuration, formatRelative, formatUsd } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'

function LicenseModuleRow({ license }) {
  const id = license._id ?? license.id
  return (
    <li className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
      <span className="min-w-0">
        {id ? (
          <Link to={`/licencias/${id}`} className="block truncate text-fg hover:underline">
            {ownerName(license) ?? 'Sin nombre'}
          </Link>
        ) : (
          <span className="block truncate text-fg">{ownerName(license) ?? 'Sin nombre'}</span>
        )}
        <span className="block font-mono text-xs text-fg-subtle">{formatLicenseCode(license.code)}</span>
      </span>
      <ModuleStateBadge state={license.module} className="shrink-0 items-end" />
    </li>
  )
}

export default function VoiceReportDevicePage() {
  const { deviceId } = useParams()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const days = parseRangeDays(searchParams.get('dias'))
  const setDays = (value) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (Number(value) === DEFAULT_RANGE_DAYS) next.delete('dias')
        else next.set('dias', value)
        return next
      },
      { replace: true }
    )
  const query = useVoiceReportDeviceQuery(deviceId, days)
  const item = query.data
  useDocumentTitle(item ? `Dictado · ${voiceDeviceLabel(item)}` : 'Dictado por voz')

  if (query.isPending) return <PageSkeleton />
  if (query.isError && !item) {
    if (query.error?.isNotFound) {
      return <EmptyState icon={Mic} title="Dispositivo no encontrado" description="Este identificador no tiene dictados." action={<Button variant="outline" onClick={() => navigate('/dictado')}>Volver</Button>} />
    }
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  const usage = item.usage ?? {}
  const licenses = item.licenses ?? []
  const device = parseDeviceDescription((item.license ?? licenses[0])?.device_description)
  const ambiguous = isLicenseAmbiguous(item)
  const id = normalizeDeviceId(item.device_id)

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/dictado"
        backLabel="Dictado por voz"
        title={voiceDeviceLabel(item)}
        meta={<DictationModuleCell item={item} showLink={false} />}
        description={usage.last_used_at ? `Último dictado ${formatRelative(usage.last_used_at)}` : `Sin dictados en los últimos ${days} días`}
        actions={<Segmented label="Rango de días" value={String(days)} onValueChange={setDays} options={RANGE_OPTIONS} size="sm" className="w-auto min-w-[15rem]" />}
      />

      {query.isError && <Alert variant="warning">No se pudo actualizar el dispositivo. Mostrando datos guardados.</Alert>}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <StatTile label="Dictados" value={usage.success} icon={Mic} tone="success" hint={`Últimos ${days} días`} />
        <StatTile label="Errores" value={usage.errors} icon={AlertTriangle} tone={usage.errors ? 'danger' : 'neutral'} />
        <StatTile label="Costo" value={formatUsd(usage.cost_usd)} icon={DollarSign} tone="warning" />
        <StatTile label="Audio dictado" value={formatDuration(usage.transcription_seconds)} icon={Timer} tone="info" />
        <StatTile label="Aceptados" value={usage.accepted} icon={Check} tone="success" hint={`${usage.discarded ?? 0} descartados`} />
        <StatTile label="Usuarios distintos" value={usage.distinct_users} icon={Users} tone="neutral" hint={`${usage.sessions ?? 0} sesiones`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent/20 text-fg-muted">
              <Blocks className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle>Módulo de dictado</CardTitle>
              <CardDescription>
                {ambiguous ? 'Mac compartido: cada licencia tiene su propio módulo.' : 'Se activa o apaga por licencia en Módulos.'}
              </CardDescription>
            </div>
            <Button asChild variant="outline" size="sm" className="shrink-0">
              <Link to={modulesPath(item)}>Gestionar</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {licenses.length ? (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {licenses.map((license) => (
                  <LicenseModuleRow key={license.code} license={license} />
                ))}
              </ul>
            ) : (
              <p className="text-sm text-fg-muted">Sin licencia vigente: la app oculta el dictado.</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Dispositivo</CardTitle>
            <CardDescription>Mac donde se dictó.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <DescriptionList
              items={[
                { label: 'Identificador', value: id, mono: true, copyable: true, span: true },
                { label: 'Modelo', value: device?.modelLabel ?? device?.model ?? (device?.isParsed === false ? device.raw : null) },
                { label: 'Nombre del equipo', value: device?.computerName },
                { label: 'Licencia expira', value: !ambiguous && item.license?.expired_at ? formatDateTime(item.license.expired_at) : null },
              ]}
            />
            <Button asChild variant="outline" size="sm">
              <Link to={`/instalaciones?q=${encodeURIComponent(id)}`}>Ver instalaciones del equipo</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <VoiceReportUsageTable deviceId={id} />
    </div>
  )
}
