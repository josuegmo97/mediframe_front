import { useCallback, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Download, LifeBuoy } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataFreshness } from '@/components/ui/data-freshness'
import { DataTable } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { StatTile } from '@/components/ui/stat-tile'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useListFilters } from '@/hooks/use-list-filters'
import { usePagination } from '@/hooks/use-pagination'
import { useSupportMessagesQuery } from '@/features/support/support.queries'
import { supportMessagesToCsv, countPending, distinctSupportVersions, filterSupportMessages } from '@/features/support/support.utils'
import { SupportFilters } from '@/features/support/components/support-filters'
import { SupportMessageCard, SupportSender } from '@/features/support/components/support-message-card'
import { SupportRowActions } from '@/features/support/components/support-row-actions'
import { SupportStatusBadge } from '@/features/support/components/support-status-badge'
import { useLicensesQuery } from '@/features/licenses/licenses.queries'
import { DEFAULT_PAGE_SIZE } from '@/lib/constants'
import { downloadCsv, timestampedFilename } from '@/lib/csv'
import { inUseLicensesByDevice, resolveSupportLicense } from '@/lib/license-resolution'
import { formatDateTime, formatNumber, formatRelative } from '@/lib/format'
import { toast } from '@/lib/toast'
import { CheckCircle2, Inbox } from 'lucide-react'

const EMPTY = []

const FILTER_DEFAULTS = { q: '', dispositivo: '', version: '', estado: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }

export default function SupportPage() {
  useDocumentTitle('Soporte')
  const navigate = useNavigate()
  const query = useSupportMessagesQuery()
  const messages = query.data ?? EMPTY
  // Las licencias permiten mostrar el médico de cada mensaje (por su código de licencia)
  const licenses = useLicensesQuery()
  const { filters, setFilter, reset, isDirty } = useListFilters(FILTER_DEFAULTS)

  // Médico de cada mensaje: por `license_code`; por equipo solo si tiene una única licencia en uso
  const byDevice = useMemo(() => inUseLicensesByDevice(licenses.data), [licenses.data])
  const resolutionFor = (message) => resolveSupportLicense(message, licenses.data, Date.now(), byDevice)

  const versions = useMemo(() => distinctSupportVersions(messages), [messages])
  const filtered = useMemo(() => filterSupportMessages(messages, filters), [messages, filters])
  const pending = useMemo(() => countPending(messages), [messages])
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  const pagination = usePagination({ items: filtered, page: Number(filters.pagina) || 1, pageSize: Number(filters.por) || DEFAULT_PAGE_SIZE, onPageChange })

  const handleExport = () => {
    if (!filtered.length) return toast.info('No hay mensajes para exportar')
    downloadCsv(timestampedFilename('soporte'), supportMessagesToCsv(filtered))
    toast.success(`Exportados ${filtered.length} mensajes`)
  }

  const columns = [
    {
      key: 'date',
      header: 'Fecha',
      width: 150,
      cell: (m) => (
        <span className="text-fg-muted" title={formatDateTime(m.created_at)}>
          {formatRelative(m.created_at)}
        </span>
      ),
    },
    {
      key: 'device',
      header: 'Médico',
      hideBelow: 'md',
      cell: (m) => <SupportSender message={m} resolution={resolutionFor(m)} />,
    },
    { key: 'version', header: 'Versión', hideBelow: 'lg', cell: (m) => <Badge variant="outline">v{m.version}</Badge> },
    { key: 'message', header: 'Mensaje', cell: (m) => <p className="line-clamp-2 max-w-xl text-fg">{m.message}</p> },
    { key: 'status', header: 'Estado', cell: (m) => <SupportStatusBadge status={m.status} /> },
    { key: 'actions', header: <span className="sr-only">Acciones</span>, align: 'right', width: 56, cell: (m) => <SupportRowActions message={m} /> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Soporte"
        description="Mensajes enviados desde la app de escritorio por los usuarios de MediFrame."
        meta={query.isSuccess && <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-sm tabular-nums text-fg-muted">{formatNumber(messages.length)}</span>}
        actions={
          <Button variant="outline" onClick={handleExport} disabled={!filtered.length} leftIcon={<Download />}>
            Exportar CSV
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Pendientes" value={pending} icon={Inbox} tone={pending ? 'warning' : 'neutral'} loading={query.isPending} onClick={() => setFilter('estado', filters.estado === '0' ? '' : '0')} active={filters.estado === '0'} />
        <StatTile label="Atendidos" value={messages.length - pending} icon={CheckCircle2} tone="success" loading={query.isPending} onClick={() => setFilter('estado', filters.estado === '1' ? '' : '1')} active={filters.estado === '1'} />
      </div>

      <div className="flex flex-col gap-3">
        <SupportFilters filters={filters} setFilter={setFilter} reset={reset} isDirty={isDirty} versions={versions} resultCount={filtered.length} />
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
            loading={query.isPending}
            caption="Mensajes de soporte"
            onRowClick={(m) => navigate(`/soporte/${m._id}`)}
            renderCard={(m) => <SupportMessageCard message={m} resolution={resolutionFor(m)} />}
            emptyState={
              isDirty ? (
                <EmptyState icon={LifeBuoy} title="Sin resultados" description="Ningún mensaje coincide con los filtros." action={<Button variant="outline" onClick={reset}>Limpiar filtros</Button>} />
              ) : (
                <EmptyState icon={LifeBuoy} title="No hay mensajes de soporte" description="Cuando un usuario envíe un mensaje desde la app aparecerá aquí." />
              )
            }
          />
          <Pagination {...pagination} onPageChange={onPageChange} onPageSizeChange={(size) => setFilter('por', String(size))} itemLabel="mensajes" />
        </>
      )}
    </div>
  )
}
