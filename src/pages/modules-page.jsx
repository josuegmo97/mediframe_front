import { useCallback, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Blocks, Settings2, SlidersHorizontal, X } from 'lucide-react'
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
import { LicenseModulesSheet } from '@/features/modules/components/license-modules-sheet'
import { ModuleCatalog } from '@/features/modules/components/module-catalog'
import { ModuleChips } from '@/features/modules/components/module-chips'
import { ModuleDialog } from '@/features/modules/components/module-dialog'
import { ModuleIcon } from '@/features/modules/components/module-icon'
import { ModuleStatTiles } from '@/features/modules/components/module-stat-tiles'
import { ModuleStateBadge } from '@/features/modules/components/module-state-badge'
import { useLicenseModulesQuery } from '@/features/modules/modules.queries'
import { MODULES, MODULE_BY_KEY, computeModuleStats, filterModuleItems, scopeSummary, sortByModuleStatus, statusFilterOptions } from '@/features/modules/modules.utils'
import { DEFAULT_PAGE_SIZE } from '@/lib/constants'
import { deviceLabel } from '@/lib/device-description'
import { formatLicenseCode } from '@/lib/license-code'

const EMPTY = []
const FILTER_DEFAULTS = { modulo: '', q: '', filtro: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }
const MODULE_OPTIONS = [{ value: '', label: 'Todos los módulos' }, ...MODULES.map((m) => ({ value: m.key, label: m.label }))]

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

const device = (item) => deviceLabel(item.device_description, 'Equipo sin descripción')

/** Cabecera del listado: qué se está viendo (los totales están en los tiles de arriba). */
function ScopeHeader({ module, isFetching, updatedAt, onRefresh }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <ModuleIcon module={module} size="lg" />
      <div className="min-w-[12rem] flex-1">
        <h2 className="truncate text-lg font-semibold text-fg">{module ? module.label : 'Todos los módulos'}</h2>
        <p className="text-sm text-fg-muted sm:truncate">
          {module ? module.description : 'Módulos activos de cada licencia. Elige un módulo para cambiarlo licencia por licencia.'}
        </p>
      </div>
      <DataFreshness updatedAt={updatedAt} isFetching={isFetching} onRefresh={onRefresh} />
    </div>
  )
}

export default function ModulesPage() {
  useDocumentTitle('Módulos')
  const query = useLicenseModulesQuery()
  const items = query.data?.items ?? EMPTY
  const { filters, setFilter, setFilters } = useListFilters(FILTER_DEFAULTS)
  const module = MODULE_BY_KEY[filters.modulo] ?? null
  const moduleKey = module?.key ?? ''

  const stats = useMemo(() => (query.data ? computeModuleStats(items) : undefined), [items, query.data])
  const summary = useMemo(() => (query.data ? scopeSummary(items, moduleKey) : undefined), [items, moduleKey, query.data])
  const filtered = useMemo(() => {
    const rows = filterModuleItems(items, { ...filters, modulo: moduleKey })
    // Con un módulo elegido, primero quienes lo tienen (por vencer, prueba, permanente, vencido).
    return module ? sortByModuleStatus(rows, module.key) : rows
  }, [items, filters, moduleKey, module])
  // "Limpiar" quita búsqueda y estado, no el módulo elegido.
  const isDirty = Boolean(filters.q || filters.filtro)
  const reset = () => setFilters({ q: '', filtro: '' })
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  const pagination = usePagination({ items: filtered, page: Number(filters.pagina) || 1, pageSize: Number(filters.por) || DEFAULT_PAGE_SIZE, onPageChange })

  // Panel "Gestionar" (todos los módulos de una licencia) y diálogo de un módulo. Se guardan ids
  // para leer siempre la fila actualizada tras un cambio.
  const [managingId, setManagingId] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const managing = managingId ? items.find((item) => item._id === managingId) ?? null : null
  const editing = editingId ? items.find((item) => item._id === editingId) ?? null : null

  const chooseModule = (key) => setFilters({ modulo: key, filtro: '' })
  const openRow = (item) => (module ? setEditingId(item._id) : setManagingId(item._id))

  const actionButton = (item) =>
    module ? (
      <Button variant="outline" size="sm" leftIcon={<SlidersHorizontal />} onClick={(event) => { event.stopPropagation(); setEditingId(item._id) }} aria-label={`Cambiar ${module.label} de ${item.owner_name || 'la licencia'}`}>
        Cambiar
      </Button>
    ) : (
      <Button variant="outline" size="sm" leftIcon={<Settings2 />} onClick={(event) => { event.stopPropagation(); setManagingId(item._id) }} aria-label={`Gestionar módulos de ${item.owner_name || 'la licencia'}`}>
        Gestionar
      </Button>
    )

  const columns = [
    { key: 'doctor', header: 'Médico', cell: (item) => <Doctor item={item} /> },
    { key: 'device', header: 'Equipo', hideBelow: 'lg', cell: (item) => <span className="block max-w-[16rem] truncate text-fg-muted">{device(item)}</span> },
    module
      ? { key: 'state', header: 'Estado', cell: (item) => <ModuleStateBadge state={item.modules?.[module.key] ?? null} /> }
      : { key: 'modules', header: 'Módulos activos', cell: (item) => <ModuleChips states={item.modules} /> },
    { key: 'action', header: <span className="sr-only">Acción</span>, align: 'right', width: '8.5rem', cell: actionButton },
  ]

  const renderCard = (item) => (
    <div className="space-y-3 rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="min-w-0">
        <Doctor item={item} />
        <p className="mt-1 truncate text-xs text-fg-subtle">{device(item)}</p>
      </div>
      <div className="flex items-center justify-between gap-3">
        {module ? <ModuleStateBadge state={item.modules?.[module.key] ?? null} /> : <ModuleChips states={item.modules} max={3} />}
        {actionButton(item)}
      </div>
    </div>
  )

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

          <ModuleStatTiles summary={summary} module={module} loading={query.isPending} onFilter={(value) => setFilter('filtro', value)} activeFilter={filters.filtro} />

          <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] lg:items-start">
            <aside className="hidden lg:sticky lg:top-20 lg:block">
              <ModuleCatalog value={moduleKey} onChange={chooseModule} stats={stats} total={items.length} loading={query.isPending} />
            </aside>

            <section className="min-w-0 space-y-4" aria-label="Licencias">
              <ScopeHeader module={module} isFetching={query.isFetching} updatedAt={query.dataUpdatedAt} onRefresh={() => query.refetch()} />
              <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_13rem_auto] md:items-center">
                <div className="md:col-span-3 lg:hidden">
                  <Select aria-label="Módulo" value={moduleKey} onChange={(event) => chooseModule(event.target.value)} options={MODULE_OPTIONS} />
                </div>
                <SearchInput value={filters.q} onChange={(value) => setFilter('q', value)} placeholder="Médico, código, correo, equipo…" aria-label="Buscar licencias" />
                <Select aria-label="Filtrar por estado" value={filters.filtro} onChange={(event) => setFilter('filtro', event.target.value)} options={statusFilterOptions(moduleKey)} />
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
                onRowClick={openRow}
                caption={module ? `${module.label} por licencia` : 'Módulos por licencia'}
                renderCard={renderCard}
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
          </div>
        </>
      )}

      <LicenseModulesSheet open={Boolean(managing)} onOpenChange={(open) => !open && setManagingId(null)} license={managing} />
      {module && (
        <ModuleDialog
          open={Boolean(editing)}
          onOpenChange={(open) => !open && setEditingId(null)}
          licenseId={editing?._id}
          moduleKey={module.key}
          state={editing?.modules?.[module.key] ?? null}
          owner={editing?.owner_name || undefined}
        />
      )}
    </div>
  )
}
