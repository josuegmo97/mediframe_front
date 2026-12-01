import { useEffect, useMemo } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { FileText, FolderHeart, Info, Laptop, MonitorSmartphone, Stethoscope, UserCog, Users } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { CopyButton } from '@/components/ui/copy-button'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Segmented } from '@/components/ui/segmented'
import { StatTile } from '@/components/ui/stat-tile'
import { Tabs } from '@/components/ui/tabs'
import { PageSkeleton } from '@/components/layout/page-skeleton'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useListFilters } from '@/hooks/use-list-filters'
import { useActivitySummaryQuery } from '@/features/activity/activity.queries'
import { ACTIVITY_RANGES, normalizeRange } from '@/features/activity/activity.utils'
import { ActivityChart } from '@/features/activity/components/activity-chart'
import { ActivityLog } from '@/features/activity/components/activity-log'
import { ActivityStatTiles } from '@/features/activity/components/activity-stat-tiles'
import { ActivityByTypeCard, InstallationMetaCards } from '@/features/installations/components/installation-overview'
import { InstallationUsersTable } from '@/features/installations/components/installation-users-table'
import { LiveStatusBadge } from '@/features/installations/components/live-status-badge'
import { SharedMacBadge } from '@/features/installations/components/shared-mac-badge'
import { useInstallationQuery, useInstallationsQuery } from '@/features/installations/installations.queries'
import { installationLabel, installationMachine, isSharedMac, lastActivity, liveStatus, resolvedLicenseId } from '@/features/installations/installations.utils'
import { CandidateLicenses } from '@/features/licenses/components/candidate-licenses'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { useLicensesQuery } from '@/features/licenses/licenses.queries'
import { normalizeDeviceId, parseDeviceDescription } from '@/lib/device-description'
import { formatDateTime, formatNumber, formatRelative, shortId } from '@/lib/format'
import { installationKeyOf, installationPath, normalizeInstallationKey, parseInstallationKey } from '@/lib/installation-key'
import { formatLicenseCode } from '@/lib/license-code'
import { isLicenseAmbiguous, ownerName } from '@/lib/license-resolution'

// `vista` (pestaña) y `dias` (rango del gráfico) conviven en la URL con los filtros del registro
const VIEW_DEFAULTS = { vista: 'resumen', dias: '30' }
const VIEWS = ['resumen', 'actividad', 'usuarios']
const LOG_FILTERS_CLEARED = { usuario: '', categoria: '', tipo: '', desde: '', hasta: '' }

function LicenseCard({ item, licenseId }) {
  const ambiguous = isLicenseAmbiguous(item)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Licencia y médico</CardTitle>
        <CardDescription>
          {item.license ? 'Licencia que usa esta cuenta.' : ambiguous ? 'El equipo tiene varias licencias en uso y esta cuenta aún no informa cuál es la suya.' : 'Esta cuenta no tiene licencia asociada.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {item.license ? (
          <>
            <DescriptionList
              items={[
                { label: 'Médico', value: ownerName(item.license) },
                { label: 'Código', value: formatLicenseCode(item.license.code), mono: true, copyable: formatLicenseCode(item.license.code) },
                { label: 'Estado', value: item.license.status_text },
                { label: 'Identificación', value: item.license.owner_identification },
                { label: 'Teléfono', value: item.license.owner_phone, href: item.license.owner_phone ? `tel:${item.license.owner_phone}` : undefined },
                { label: 'Correo', value: item.license.owner_email, href: item.license.owner_email ? `mailto:${item.license.owner_email}` : undefined },
                { label: 'Días de permiso', value: item.license.days_permission ? `${item.license.days_permission} días` : null },
                { label: 'Expira', value: item.license.expired_at ? `${formatDateTime(item.license.expired_at)}${item.license.days_remaining != null ? ` · quedan ${item.license.days_remaining} d` : ''}` : null },
              ]}
            />
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to={licenseId ? `/licencias/${licenseId}` : `/licencias?q=${encodeURIComponent(item.license.code)}`}>Ver licencia</Link>
              </Button>
              {licenseId && (
                <Button asChild variant="outline" size="sm">
                  <Link to={`/licencias/${licenseId}?editar=medico`}>
                    <UserCog />
                    Editar datos del médico
                  </Link>
                </Button>
              )}
            </div>
          </>
        ) : ambiguous ? (
          <CandidateLicenses licenses={item.licenses} />
        ) : (
          <div className="flex items-center gap-2">
            <CopyButton value={normalizeDeviceId(item.device_id)} label="Copiar identificador" showLabel variant="outline" />
            <Button asChild variant="link" size="sm">
              <Link to={`/licencias?q=${encodeURIComponent(normalizeDeviceId(item.device_id))}`}>Buscar en licencias</Link>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SiblingsCard({ siblings, installations }) {
  if (!siblings?.length) return null
  const byKey = new Map((installations ?? []).map((other) => [installationKeyOf(other), other]))
  return (
    <Card className="xl:col-span-2">
      <CardHeader className="flex-row items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent/20 text-fg-muted">
          <Laptop className="h-4 w-4" aria-hidden="true" />
        </span>
        <div>
          <CardTitle>Otras cuentas de este equipo</CardTitle>
          <CardDescription>Cada cuenta del sistema tiene su propia base de MediFrame, sus médicos y sus licencias.</CardDescription>
        </div>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {siblings.map((sibling) => {
            const other = byKey.get(sibling.installation_key)
            return (
              <li key={sibling.installation_key}>
                <Link to={installationPath(sibling.installation_key)} className="flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-primary">
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-fg">{other ? <DoctorName entity={other} /> : 'Otra cuenta'}</span>
                    <span className="block truncate font-mono text-xs text-fg-subtle">{shortId(sibling.installation_key, 24)}</span>
                  </span>
                  <span className="shrink-0 text-xs text-fg-subtle">Último envío {formatRelative(sibling.received_at)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </CardContent>
    </Card>
  )
}

function SummaryTab({ item, detail, detailLoading, licenseId, installations }) {
  const machine = installationMachine(item)
  const device = parseDeviceDescription(item.license?.device_description)
  return (
    <div className="space-y-6">
      {!item.meta && (
        <Alert variant="info" icon={Info} title="Sin detalles del equipo">
          Esta instalación usa una versión de la app que aún no envía detalles (equipo, MediFrame Live, almacenamiento y usuarios). Aparecerán cuando se actualice.
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pacientes" value={item.patients} icon={Stethoscope} tone="info" />
        <StatTile label="Historias" value={item.histories} icon={FolderHeart} tone="success" />
        <StatTile label="Usuarios de la app" value={item.users} icon={Users} tone="neutral" />
        <StatTile label="PDF generados" value={item.pdf} icon={FileText} tone="warning" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <LicenseCard item={item} licenseId={licenseId} />

        <Card>
          <CardHeader>
            <CardTitle>Equipo y cuenta</CardTitle>
            <CardDescription>{isSharedMac(item) ? `Mac compartido: ${formatNumber(item.device_installations)} cuentas usan MediFrame en él.` : 'Identificadores que reporta la app.'}</CardDescription>
          </CardHeader>
          <CardContent>
            <DescriptionList
              items={[
                { label: 'Identificador del equipo', value: normalizeDeviceId(item.device_id), mono: true, copyable: true, span: true },
                { label: 'Identificador de la cuenta', value: item.install_id ?? 'Versión de la app anterior a 3.4', mono: Boolean(item.install_id), copyable: item.install_id ? item.install_id : undefined, span: true },
                { label: 'Modelo', value: machine.model },
                { label: 'Nombre del equipo', value: machine.computerName, hint: machine.computerName ? 'Nombre del Mac; no identifica al médico.' : undefined },
                { label: 'Arquitectura', value: item.meta?.arch ?? device?.arch },
                { label: 'Versión de la app', value: item.version },
                { label: 'Primer envío de datos', value: formatDateTime(item.created_at) },
                { label: 'Último envío de datos', value: `${formatDateTime(item.received_at)} (${formatRelative(item.received_at)})` },
              ]}
            />
          </CardContent>
        </Card>

        <SiblingsCard siblings={detail?.siblings} installations={installations} />

        <InstallationMetaCards item={item} />
        <ActivityByTypeCard byType={detail?.activity_by_type} loading={detailLoading} className={item.meta ? undefined : 'xl:col-span-2'} />
      </div>
    </div>
  )
}

function ActivityTab({ installationKey, days, onDaysChange }) {
  // Con un usuario elegido en el registro, el resumen también se filtra por él
  const [searchParams] = useSearchParams()
  const userRef = searchParams.get('usuario') || undefined
  const summary = useActivitySummaryQuery({ days: Number(days), installation: installationKey, ...(userRef ? { user_ref: userRef } : {}) })
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Resumen</h2>
        <Segmented label="Rango de días" value={days} onValueChange={onDaysChange} options={ACTIVITY_RANGES} size="sm" className="w-auto min-w-[15rem]" />
      </div>
      {summary.isError && !summary.data ? (
        <ErrorState error={summary.error} onRetry={() => summary.refetch()} />
      ) : (
        <>
          <ActivityStatTiles summary={summary.data} loading={summary.isPending} perDevice />
          <ActivityChart summary={summary.data} loading={summary.isPending} />
        </>
      )}
      <ActivityLog installationKey={installationKey} />
    </div>
  )
}

export default function InstallationDetailPage() {
  const { installationKey: rawKey } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const query = useInstallationQuery(rawKey)
  const detail = query.data
  const item = detail?.item
  useDocumentTitle(item ? `Instalación · ${installationLabel(item)}` : 'Instalación')
  const { filters, setFilter, setFilters } = useListFilters(VIEW_DEFAULTS)
  const view = VIEWS.includes(filters.vista) ? filters.vista : 'resumen'
  const days = normalizeRange(filters.dias)
  // Solo desde cache: nombres de las otras cuentas del equipo y id de la licencia
  const installations = useInstallationsQuery({ enabled: false })
  const licenses = useLicensesQuery({ enabled: false })

  const key = item ? installationKeyOf(item) : ''
  // Enlaces viejos (solo device_id): se reemplaza la URL por la clave canónica de la instalación
  useEffect(() => {
    if (key && !query.isPlaceholderData && normalizeInstallationKey(rawKey) !== key) {
      navigate(`${installationPath(key)}${location.search}`, { replace: true })
    }
  }, [key, rawKey, query.isPlaceholderData, navigate, location.search])

  const licenseId = useMemo(() => {
    if (!item?.license?.code) return null
    return resolvedLicenseId(item) ?? licenses.data?.find((license) => license.code === item.license.code)?._id ?? null
  }, [item, licenses.data])

  if (query.isPending) return <PageSkeleton />
  if (!item) {
    if (query.error?.isNotFound) {
      return (
        <EmptyState
          icon={MonitorSmartphone}
          title="Instalación no encontrada"
          description="Este equipo no ha enviado datos o tiene varias cuentas con MediFrame: ábrela desde la lista de instalaciones."
          action={<Button variant="outline" onClick={() => navigate(`/instalaciones?q=${encodeURIComponent(parseInstallationKey(rawKey).deviceId)}`)}>Ver instalaciones de este equipo</Button>}
        />
      )
    }
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  const last = lastActivity(item)
  // Mientras se ve el item de la lista (placeholder), el desglose por tipo y por usuario aún no llegó
  const detailLoading = query.isPlaceholderData
  const users = detail?.users

  // Cambiar de pestaña limpia los filtros del registro; desde Usuarios se filtra por el usuario elegido
  const showView = (vista) => setFilters({ vista, ...LOG_FILTERS_CLEARED })
  const showUserActivity = (ref) => setFilters({ vista: 'actividad', ...LOG_FILTERS_CLEARED, usuario: ref })

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/instalaciones"
        backLabel="Instalaciones"
        title={<DoctorName entity={item} />}
        meta={
          <span className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">v{item.version}</Badge>
            <SharedMacBadge item={item} />
            {liveStatus(item) && (
              <span className="flex items-center gap-1.5 text-xs text-fg-muted">
                Live <LiveStatusBadge item={item} />
              </span>
            )}
          </span>
        }
        description={`Última actividad: ${last.label} · ${formatRelative(last.at)}${installationMachine(item).model ? ` · ${installationMachine(item).model}` : ''}`}
      />

      {query.isError && <Alert variant="warning">No se pudo actualizar el detalle. Mostrando datos guardados.</Alert>}
      {isLicenseAmbiguous(item) && (
        <Alert variant="warning" title="Varias licencias en este equipo">
          Varias cuentas del sistema usan MediFrame en este Mac y esta aún no informa qué licencia usa. No se asigna ningún médico para no mezclar datos; revisa las licencias candidatas en el resumen.
        </Alert>
      )}

      <Tabs
        label="Secciones de la instalación"
        value={view}
        onValueChange={showView}
        options={[
          { value: 'resumen', label: 'Resumen' },
          { value: 'actividad', label: 'Actividad', count: item.activity?.events ? formatNumber(item.activity.events) : undefined },
          { value: 'usuarios', label: 'Usuarios', count: users?.length ? formatNumber(users.length) : undefined },
        ]}
      />

      <div role="tabpanel" aria-labelledby={`tab-${view}`}>
        {view === 'resumen' && <SummaryTab item={item} detail={detail} detailLoading={detailLoading} licenseId={licenseId} installations={installations.data?.items} />}
        {view === 'actividad' && <ActivityTab installationKey={key} days={days} onDaysChange={(value) => setFilter('dias', value)} />}
        {view === 'usuarios' &&
          (query.isError && !users ? (
            <ErrorState error={query.error} onRetry={() => query.refetch()} />
          ) : (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
                <Users className="h-4 w-4 text-fg-muted" aria-hidden="true" />
                Titulares y sub-usuarios
              </h2>
              <InstallationUsersTable users={users} loading={detailLoading} onSelectUser={showUserActivity} />
            </section>
          ))}
      </div>
    </div>
  )
}
