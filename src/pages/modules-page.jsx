import { useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Blocks, X } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DataFreshness } from '@/components/ui/data-freshness'
import { DataTable } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { SearchInput } from '@/components/ui/search-input'
import { Select } from '@/components/ui/select'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useListFilters } from '@/hooks/use-list-filters'
import { usePagination } from '@/hooks/use-pagination'
import { ModuleControl } from '@/features/modules/components/module-control'
import { ModuleStatTiles } from '@/features/modules/components/module-stat-tiles'
import { useLicenseModulesQuery } from '@/features/modules/modules.queries'
import { MODULES, computeModuleStats, filterModuleItems } from '@/features/modules/modules.utils'
import { DEFAULT_PAGE_SIZE } from '@/lib/constants'
import { deviceLabel } from '@/lib/device-description'
import { formatLicenseCode } from '@/lib/license-code'

const EMPTY = []
const FILTER_DEFAULTS = { q: '', filtro: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }
const FILTER_OPTIONS = [
  { value: '', label: 'Todas las licencias' },
  { value: 'con', label: 'Con algún módulo' },
  { value: 'por-vencer', label: 'Por vencer' },
  { value: 'vencidos', label: 'Vencidos' },
]

function Doctor({ item }) {
  return (
    <div className="min-w-0">
      <Link to={`/licencias/${item._id}`} className="block truncate font-medium text-fg hover:underline" onClick={(event) => event.stopPropagation()}>
        {item.owner_name || 'Sin nombre'}
      </Link>
      <p className="truncate font-mono text-xs text-fg-subtle">{formatLicenseCode(item.code)}</p>
    </div>
  )
}

function ModuleCard({ item }) {
  return (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="min-w-0">
        <Doctor item={item} />
        <p className="mt-1 truncate text-xs text-fg-subtle">{deviceLabel(item.device_description, 'Equipo sin descripción')}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {MODULES.map(({ key, short }) => (
          <div key={key} className="min-w-0 space-y-1.5 rounded-lg bg-surface-2 p-2.5">
            <p className="text-xs font-medium uppercase tracking-wide text-fg-muted">{short}</p>
            <ModuleControl licenseId={item._id} moduleKey={key} state={item.modules?.[key] ?? null} owner={item.owner_name || undefined} />
          </div>
        ))}
      </div>
    </div>
  )
}

export default function ModulesPage() {
  useDocumentTitle('Módulos')
  const query = useLicenseModulesQuery()
  const items = query.data?.items ?? EMPTY
  const stats = useMemo(() => (query.data ? computeModuleStats(items) : undefined), [items, query.data])
  const { filters, setFilter, reset, isDirty } = useListFilters(FILTER_DEFAULTS)

  const filtered = useMemo(() => filterModuleItems(items, filters), [items, filters])
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  const pagination = usePagination({ items: filtered, page: Number(filters.pagina) || 1, pageSize: Number(filters.por) || DEFAULT_PAGE_SIZE, onPageChange })

  const columns = [
    { key: 'doctor', header: 'Médico', cell: (item) => <Doctor item={item} /> },
    {
      key: 'device',
      header: 'Equipo',
      hideBelow: 'lg',
      cell: (item) => <span className="block max-w-[16rem] truncate text-fg-muted">{deviceLabel(item.device_description, '—')}</span>,
    },
    ...MODULES.map(({ key, label }) => ({
      key,
      header: label,
      width: '15rem',
      cell: (item) => <ModuleControl licenseId={item._id} moduleKey={key} state={item.modules?.[key] ?? null} owner={item.owner_name || undefined} />,
    })),
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Módulos"
        description="Funciones extra por licencia. Vienen apagadas y la app las oculta; al terminar un período de prueba se ocultan solas. Fechas en hora de Venezuela."
      />

      {query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          {query.isError && query.data && <Alert variant="warning">No se pudo actualizar la información. Mostrando datos guardados.</Alert>}

          <ModuleStatTiles total={query.data ? items.length : undefined} stats={stats} loading={query.isPending} onFilter={(value) => setFilter('filtro', value)} activeFilter={filters.filtro} />

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-fg-muted">Licencias en uso</h2>
              <DataFreshness updatedAt={query.dataUpdatedAt} isFetching={query.isFetching} onRefresh={() => query.refetch()} />
            </div>
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem_auto] md:items-center">
              <SearchInput value={filters.q} onChange={(value) => setFilter('q', value)} placeholder="Médico, código, correo, equipo…" aria-label="Buscar licencias" />
              <Select aria-label="Filtrar licencias" value={filters.filtro} onChange={(event) => setFilter('filtro', event.target.value)} options={FILTER_OPTIONS} />
              <div className="flex items-center justify-between gap-2 md:justify-end">
                <span className="text-sm text-fg-muted md:hidden">{filtered.length} resultados</span>
                {isDirty && (
                  <Button variant="ghost" size="sm" onClick={reset} leftIcon={<X />}>
                    Limpiar
                  </Button>
                )}
              </div>
            </div>
            <DataTable
              columns={columns}
              rows={pagination.pageItems}
              rowKey={(item) => item._id}
              loading={query.isPending}
              caption="Módulos por licencia"
              renderCard={(item) => <ModuleCard item={item} />}
              emptyState={
                isDirty ? (
                  <EmptyState icon={Blocks} title="Sin resultados" description="Ninguna licencia coincide con los filtros." action={<Button variant="outline" onClick={reset}>Limpiar filtros</Button>} />
                ) : (
                  <EmptyState icon={Blocks} title="No hay licencias en uso" description="Los módulos se activan sobre licencias activadas y vigentes." />
                )
              }
            />
            <Pagination {...pagination} onPageChange={onPageChange} onPageSizeChange={(size) => setFilter('por', String(size))} itemLabel="licencias" />
          </section>
        </>
      )}
    </div>
  )
}
