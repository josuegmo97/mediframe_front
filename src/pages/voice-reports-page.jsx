import { useCallback, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Blocks, Download, Mic } from 'lucide-react'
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
import { DictationModuleCell } from '@/features/voice-reports/components/dictation-module-cell'
import { VoiceReportDeviceCard } from '@/features/voice-reports/components/voice-report-device-card'
import { VoiceReportFilters } from '@/features/voice-reports/components/voice-report-filters'
import { VoiceReportStatTiles } from '@/features/voice-reports/components/voice-report-stat-tiles'
import { useVoiceReportDevicesQuery } from '@/features/voice-reports/voice-reports.queries'
import { DEFAULT_RANGE_DAYS, filterVoiceReportDevices, parseRangeDays, voiceDeviceLabel, voiceReportDevicesToCsv } from '@/features/voice-reports/voice-reports.utils'
import { formatCaracasDate } from '@/features/modules/modules.utils'
import { DEFAULT_PAGE_SIZE } from '@/lib/constants'
import { downloadCsv, timestampedFilename } from '@/lib/csv'
import { formatNumber, formatRelative, formatUsd, shortId } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'
import { isLicenseAmbiguous } from '@/lib/license-resolution'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { toast } from '@/lib/toast'

const EMPTY = []
const FILTER_DEFAULTS = { q: '', dias: String(DEFAULT_RANGE_DAYS), habilitado: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }

export default function VoiceReportsPage() {
  useDocumentTitle('Dictado por voz')
  const navigate = useNavigate()
  const { filters, setFilter, reset, isDirty } = useListFilters(FILTER_DEFAULTS)
  const days = parseRangeDays(filters.dias)
  const query = useVoiceReportDevicesQuery(days)
  const items = query.data?.items ?? EMPTY
  const range = query.data?.range

  const filtered = useMemo(() => filterVoiceReportDevices(items, filters), [items, filters])
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  const pagination = usePagination({ items: filtered, page: Number(filters.pagina) || 1, pageSize: Number(filters.por) || DEFAULT_PAGE_SIZE, onPageChange })
  const rangeQuery = days !== DEFAULT_RANGE_DAYS ? days : undefined

  const handleExport = () => {
    if (!filtered.length) return toast.info('No hay dispositivos para exportar')
    downloadCsv(timestampedFilename(`dictado-por-voz-${days}d`), voiceReportDevicesToCsv(filtered))
    toast.success(`Exportados ${filtered.length} dispositivos`)
  }

  const columns = [
    {
      key: 'device',
      header: 'Dispositivo',
      cell: (item) => (
        <div className="min-w-0">
          <p className="truncate font-medium text-fg">{voiceDeviceLabel(item)}</p>
          <p className="truncate font-mono text-xs text-fg-subtle">{shortId(item.device_id, 18)}</p>
        </div>
      ),
    },
    {
      key: 'license',
      header: 'Licencia',
      hideBelow: 'md',
      cell: (item) =>
        item.license || isLicenseAmbiguous(item) ? (
          <div className="min-w-0 max-w-[16rem]">
            <p className="truncate text-fg">
              <DoctorName entity={item} />
            </p>
            {item.license && <p className="truncate font-mono text-xs text-fg-subtle">{formatLicenseCode(item.license.code)}</p>}
          </div>
        ) : (
          <Badge variant="warning" dot>
            Sin licencia vigente
          </Badge>
        ),
    },
    { key: 'module', header: 'Módulo', cell: (item) => <DictationModuleCell item={item} /> },
    { key: 'success', header: 'Dictados', align: 'right', cell: (item) => <span className="tabular-nums text-fg">{formatNumber(item.usage?.success)}</span> },
    { key: 'errors', header: 'Errores', align: 'right', hideBelow: 'lg', cell: (item) => <span className={item.usage?.errors ? 'tabular-nums text-danger-text' : 'tabular-nums text-fg-muted'}>{formatNumber(item.usage?.errors)}</span> },
    { key: 'cost', header: 'Costo', align: 'right', hideBelow: 'lg', cell: (item) => <span className="tabular-nums text-fg">{formatUsd(item.usage?.cost_usd, { compact: true })}</span> },
    { key: 'users', header: 'Usuarios', align: 'right', hideBelow: 'xl', cell: (item) => <span className="tabular-nums text-fg">{formatNumber(item.usage?.distinct_users)}</span> },
    {
      key: 'last',
      header: 'Último dictado',
      hideBelow: 'lg',
      cell: (item) => <span className="text-fg-muted">{item.usage?.last_used_at ? formatRelative(item.usage.last_used_at) : '—'}</span>,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dictado por voz"
        description="Consumo y costo de los dictados: la transcripción ocurre en el equipo y la redacción con DeepSeek. Quién puede dictar se decide por licencia en Módulos."
        actions={
          <>
            <Button variant="outline" onClick={handleExport} disabled={!filtered.length} leftIcon={<Download />}>
              Exportar CSV
            </Button>
            <Button asChild variant="outline">
              <Link to="/modulos">
                <Blocks />
                Módulos
              </Link>
            </Button>
          </>
        }
      />

      {query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          {query.isError && query.data && <Alert variant="warning">No se pudo actualizar la información. Mostrando datos guardados.</Alert>}

          <VoiceReportStatTiles stats={query.data?.stats} range={range} loading={query.isPending} />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">
                Dispositivos
                {range?.start && <span className="ml-2 font-normal normal-case tracking-normal text-fg-subtle">desde el {formatCaracasDate(range.start)} (hora de Venezuela)</span>}
              </h2>
              <DataFreshness updatedAt={query.dataUpdatedAt} isFetching={query.isFetching} onRefresh={() => query.refetch()} />
            </div>
            <VoiceReportFilters filters={filters} setFilter={setFilter} reset={reset} isDirty={isDirty} resultCount={filtered.length} />
            <DataTable
              columns={columns}
              rows={pagination.pageItems}
              rowKey={(item) => item.device_id}
              loading={query.isPending}
              caption="Consumo del dictado por voz por dispositivo"
              onRowClick={(item) => navigate(`/dictado/${encodeURIComponent(item.device_id)}${rangeQuery ? `?dias=${rangeQuery}` : ''}`)}
              renderCard={(item) => <VoiceReportDeviceCard item={item} days={rangeQuery} />}
              emptyState={
                isDirty ? (
                  <EmptyState icon={Mic} title="Sin resultados" description="Ningún dispositivo coincide con los filtros." action={<Button variant="outline" onClick={reset}>Limpiar filtros</Button>} />
                ) : (
                  <EmptyState icon={Mic} title="Sin dictados en el rango" description="Aparecerán aquí los equipos que usen el dictado. Para habilitarlo, actívalo en Módulos." />
                )
              }
            />
            <Pagination {...pagination} onPageChange={onPageChange} onPageSizeChange={(size) => setFilter('por', String(size))} itemLabel="dispositivos" />
          </section>
        </>
      )}
    </div>
  )
}
