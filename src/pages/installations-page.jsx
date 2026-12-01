import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, MonitorSmartphone } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataFreshness } from '@/components/ui/data-freshness'
import { DataTable } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useListFilters } from '@/hooks/use-list-filters'
import { usePagination } from '@/hooks/use-pagination'
import { RelativeTime } from '@/components/ui/relative-time'
import { InstallationCard } from '@/features/installations/components/installation-card'
import { InstallationsFilters } from '@/features/installations/components/installations-filters'
import { InstallationStatTiles } from '@/features/installations/components/installation-stat-tiles'
import { LiveStatusBadge } from '@/features/installations/components/live-status-badge'
import { useInstallationsQuery } from '@/features/installations/installations.queries'
import { SharedMacBadge } from '@/features/installations/components/shared-mac-badge'
import { distinctVersions, filterInstallations, installationMachine, installationsToCsv, lastActivity, recentEventCount } from '@/features/installations/installations.utils'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { installationKeyOf, installationPath } from '@/lib/installation-key'
import { isLicenseAmbiguous } from '@/lib/license-resolution'
import { DEFAULT_PAGE_SIZE } from '@/lib/constants'
import { downloadCsv, timestampedFilename } from '@/lib/csv'
import { formatNumber, shortId } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'
import { toast } from '@/lib/toast'

const EMPTY = []

const FILTER_DEFAULTS = { q: '', licencia: '', version: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }

export default function InstallationsPage() {
  useDocumentTitle('Instalaciones')
  const navigate = useNavigate()
  const query = useInstallationsQuery()
  const items = query.data?.items ?? EMPTY
  const { filters, setFilter, reset, isDirty } = useListFilters(FILTER_DEFAULTS)

  const versions = useMemo(() => distinctVersions(items), [items])
  const filtered = useMemo(() => filterInstallations(items, filters), [items, filters])
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  const pagination = usePagination({ items: filtered, page: Number(filters.pagina) || 1, pageSize: Number(filters.por) || DEFAULT_PAGE_SIZE, onPageChange })

  const handleExport = () => {
    if (!filtered.length) return toast.info('No hay instalaciones para exportar')
    downloadCsv(timestampedFilename('instalaciones'), installationsToCsv(filtered))
    toast.success(`Exportadas ${filtered.length} instalaciones`)
  }

  const numeric = (key) => ({ key, header: { patients: 'Pacientes', histories: 'Historias', users: 'Usuarios', pdf: 'PDF' }[key], align: 'right', hideBelow: key === 'users' || key === 'pdf' ? 'xl' : undefined, cell: (item) => <span className="tabular-nums text-fg">{formatNumber(item[key])}</span> })

  const columns = [
    {
      key: 'doctor',
      header: 'Médico',
      cell: (item) => (
        <div className="min-w-0 max-w-[16rem]">
          <p className="truncate font-medium text-fg">
            <DoctorName entity={item} />
          </p>
          <p className="truncate font-mono text-xs text-fg-subtle">
            {item.license?.code ? formatLicenseCode(item.license.code) : isLicenseAmbiguous(item) ? `${formatNumber(item.licenses?.length ?? 0)} licencias posibles` : shortId(item.device_id, 18)}
          </p>
        </div>
      ),
    },
    {
      key: 'machine',
      header: 'Equipo',
      hideBelow: 'md',
      cell: (item) => {
        const machine = installationMachine(item)
        return (
          <div className="min-w-0 max-w-[16rem] space-y-1">
            <p className="truncate text-fg-muted">{machine.model ?? shortId(item.device_id, 13)}</p>
            {machine.computerName && <p className="truncate text-xs text-fg-subtle">Nombre del equipo: {machine.computerName}</p>}
            <SharedMacBadge item={item} />
          </div>
        )
      },
    },
    { key: 'version', header: 'Versión', cell: (item) => <Badge variant="outline">v{item.version}</Badge> },
    numeric('patients'),
    numeric('histories'),
    numeric('users'),
    numeric('pdf'),
    { key: 'live', header: 'Live', hideBelow: 'lg', cell: (item) => <LiveStatusBadge item={item} /> },
    {
      key: 'activity',
      header: 'Última actividad',
      hideBelow: 'lg',
      cell: (item) => {
        const last = lastActivity(item)
        return (
          <div className="min-w-0">
            <RelativeTime value={last.at} />
            <p className="max-w-[12rem] truncate text-xs text-fg-subtle">{last.label}</p>
            {/* Eventos de 30 días dentro de la celda: una columna más desborda la tabla en xl */}
            <p className="text-xs tabular-nums text-fg-subtle">{formatNumber(recentEventCount(item))} eventos en 30 d</p>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Instalaciones"
        description="Cada cuenta con MediFrame (un Mac puede tener varias): su médico, uso acumulado, estado de MediFrame Live y su actividad más reciente."
        meta={query.isSuccess && <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-sm tabular-nums text-fg-muted">{formatNumber(items.length)}</span>}
        actions={
          <Button variant="outline" onClick={handleExport} disabled={!filtered.length} leftIcon={<Download />}>
            Exportar CSV
          </Button>
        }
      />

      <InstallationStatTiles stats={query.data?.stats} loading={query.isPending} />

      {query.data?.stats?.ambiguousLicense > 0 && (
        <Alert
          variant="warning"
          title={`${formatNumber(query.data.stats.ambiguousLicense)} ${query.data.stats.ambiguousLicense === 1 ? 'instalación tiene' : 'instalaciones tienen'} varias licencias posibles`}
          action={
            filters.licencia !== 'varias' && (
              <Button size="sm" variant="outline" onClick={() => setFilter('licencia', 'varias')}>
                Ver
              </Button>
            )
          }
        >
          Son cuentas de un Mac compartido con versiones de la app que aún no informan su licencia. No se asigna ningún médico hasta que la app lo confirme.
        </Alert>
      )}

      <div className="flex flex-col gap-3">
        <InstallationsFilters filters={filters} setFilter={setFilter} reset={reset} isDirty={isDirty} versions={versions} resultCount={filtered.length} />
        <div className="flex justify-end">
          <DataFreshness updatedAt={query.dataUpdatedAt} isFetching={query.isFetching} onRefresh={() => query.refetch()} />
        </div>
      </div>

      {query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          {query.isError && query.data && <Alert variant="warning">No se pudo actualizar la lista. Mostrando datos guardados.</Alert>}
          <DataTable
            columns={columns}
            rows={pagination.pageItems}
            rowKey={(item) => installationKeyOf(item)}
            loading={query.isPending}
            caption="Instalaciones de MediFrame"
            onRowClick={(item) => navigate(installationPath(item))}
            renderCard={(item) => <InstallationCard item={item} />}
            emptyState={
              isDirty ? (
                <EmptyState icon={MonitorSmartphone} title="Sin resultados" description="Ninguna instalación coincide con los filtros." action={<Button variant="outline" onClick={reset}>Limpiar filtros</Button>} />
              ) : (
                <EmptyState icon={MonitorSmartphone} title="Aún no hay instalaciones" description="Aparecerán aquí cuando la app envíe sus primeros datos de uso." />
              )
            }
          />
          <Pagination {...pagination} onPageChange={onPageChange} onPageSizeChange={(size) => setFilter('por', String(size))} itemLabel="instalaciones" />
        </>
      )}
    </div>
  )
}
