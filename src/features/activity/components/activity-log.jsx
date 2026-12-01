import { useCallback, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { History, User, X } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DataFreshness } from '@/components/ui/data-freshness'
import { DataTable } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { Input } from '@/components/ui/input'
import { Pagination } from '@/components/ui/pagination'
import { RelativeTime } from '@/components/ui/relative-time'
import { Select } from '@/components/ui/select'
import { useListFilters } from '@/hooks/use-list-filters'
import { installationOptions } from '@/features/installations/installations.utils'
import { DoctorName } from '@/features/licenses/components/doctor-name'
import { DEFAULT_PAGE_SIZE } from '@/lib/constants'
import { formatNumber, shortId } from '@/lib/format'
import { installationKeyOf, installationPath, normalizeInstallationKey } from '@/lib/installation-key'
import { formatLicenseCode } from '@/lib/license-code'
import { qk } from '@/lib/query-keys'
import { describeEvent, eventLabel } from '../activity-events'
import { activityEventParams, appUserLabel, appUserLabels, eventFilterGroups, eventFilterValue, parseEventFilterValue } from '../activity.utils'
import { useActivityEventsQuery } from '../activity.queries'
import { EventIcon } from './event-icon'

const FILTER_DEFAULTS = { categoria: '', tipo: '', instalacion: '', usuario: '', desde: '', hasta: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }
const FILTER_KEYS = ['categoria', 'tipo', 'instalacion', 'usuario', 'desde', 'hasta']
const EVENT_GROUPS = eventFilterGroups()

/**
 * Etiquetas "Titular N" / "Sub-usuario N" por instalación, solo desde el cache del detalle
 * (GET /usage/:installationKey): no dispara peticiones. Sin cache se muestra el tipo genérico.
 */
function useUserLabelLookup() {
  const queryClient = useQueryClient()
  const cache = new Map()
  return (installationKey) => {
    const key = normalizeInstallationKey(installationKey)
    if (!key) return null
    if (!cache.has(key)) cache.set(key, appUserLabels(queryClient.getQueryData(qk.installations.detail(key))?.users))
    return cache.get(key)
  }
}

function EventSummary({ row }) {
  const detail = describeEvent(row)
  return (
    <div className="flex min-w-0 items-center gap-3">
      <EventIcon type={row.type} />
      <div className="min-w-0">
        <p className="truncate font-medium text-fg">{eventLabel(row.type)}</p>
        {detail && <p className="truncate text-xs text-fg-muted">{detail}</p>}
      </div>
    </div>
  )
}

function UserCell({ row, label, onSelect }) {
  if (!row.user_ref) return <span className="text-fg-subtle">{label}</span>
  return (
    <button
      type="button"
      onClick={() => onSelect(row.user_ref)}
      title="Ver solo la actividad de este usuario"
      className="rounded text-left text-fg-muted underline-offset-2 hover:text-fg hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      {label}
    </button>
  )
}

/** Instalación del evento: su médico (o "Varias licencias…") y el código o el equipo. */
function InstallationLink({ row }) {
  return (
    <Link to={installationPath(row)} className="block min-w-0 max-w-[15rem] rounded hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
      <p className="truncate text-fg">
        <DoctorName entity={row} />
      </p>
      <p className="truncate font-mono text-xs text-fg-subtle">{row.license?.code ? formatLicenseCode(row.license.code) : shortId(row.device_id, 13)}</p>
    </Link>
  )
}

function VersionBadge({ version }) {
  return version ? <Badge variant="outline">v{version}</Badge> : <span className="text-fg-subtle">—</span>
}

function ActivityEventCard({ row, userLabel, showInstallation }) {
  const detail = describeEvent(row)
  return (
    <article className="rounded-xl border border-border bg-surface p-4 shadow-card dark:shadow-none">
      <div className="flex items-start gap-3">
        <EventIcon type={row.type} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate font-medium text-fg">{eventLabel(row.type)}</p>
            <RelativeTime value={row.occurred_at} className="shrink-0 text-xs text-fg-subtle" />
          </div>
          {detail && <p className="text-sm text-fg-muted">{detail}</p>}
        </div>
      </div>
      {showInstallation && (
        <div className="mt-3 text-sm">
          <InstallationLink row={row} />
        </div>
      )}
      <p className="mt-2 text-xs text-fg-subtle">{[userLabel !== '—' ? userLabel : null, row.version ? `v${row.version}` : null].filter(Boolean).join(' · ') || '—'}</p>
    </article>
  )
}

/**
 * Registro de eventos paginado en el servidor, con filtros en la URL.
 * Con `installationKey` queda fijo a esa instalación (detalle); si no, `installations` alimenta el
 * select (valor = clave de instalación: una cuenta, no todo el Mac).
 */
export function ActivityLog({ installationKey, installations, title = 'Registro de actividad' }) {
  const { filters, setFilter, setFilters } = useListFilters(FILTER_DEFAULTS)
  const fixedDevice = installationKey ? normalizeInstallationKey(installationKey) : ''
  const device = fixedDevice || filters.instalacion
  const params = useMemo(() => activityEventParams({ ...filters, instalacion: device }), [filters, device])
  const query = useActivityEventsQuery(params)
  const labelsFor = useUserLabelLookup()

  const rows = query.data?.items ?? []
  const meta = query.data?.pagination
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  // Con instalación fija, `instalacion` no cuenta como filtro del usuario
  const filtersDirty = FILTER_KEYS.some((key) => !(fixedDevice && key === 'instalacion') && filters[key] !== '')
  const clearFilters = () => setFilters(Object.fromEntries(FILTER_KEYS.map((key) => [key, ''])))

  // Página fuera de rango (p. ej. tras borrar eventos por TTL): vuelve a la última con datos
  useEffect(() => {
    if (meta && meta.total > 0 && rows.length === 0 && meta.page > meta.totalPages) onPageChange(meta.totalPages)
  }, [meta, rows.length, onPageChange])

  const deviceOptions = useMemo(() => {
    const options = installationOptions(installations)
    if (filters.instalacion && !options.some((o) => o.value === filters.instalacion)) options.unshift({ value: filters.instalacion, label: shortId(filters.instalacion, 24) })
    return [{ value: '', label: 'Todas las instalaciones' }, ...options]
  }, [installations, filters.instalacion])

  const userLabelOf = (row) => appUserLabel(row.user_ref, row.user_kind, labelsFor(installationKeyOf(row)))
  const selectUser = (ref) => setFilter('usuario', ref)
  const userChipLabel = filters.usuario ? appUserLabel(filters.usuario, rows.find((r) => r.user_ref === filters.usuario)?.user_kind, labelsFor(device)) : null

  const pagination = meta
    ? {
        page: meta.page,
        pageSize: meta.limit,
        total: meta.total,
        totalPages: Math.max(1, meta.totalPages),
        from: meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1,
        to: Math.min(meta.page * meta.limit, meta.total),
      }
    : null

  const columns = [
    { key: 'date', header: 'Fecha', width: 140, cell: (row) => <RelativeTime value={row.occurred_at} /> },
    ...(fixedDevice ? [] : [{ key: 'device', header: 'Instalación', hideBelow: 'lg', cell: (row) => <InstallationLink row={row} /> }]),
    { key: 'event', header: 'Evento', cell: (row) => <EventSummary row={row} /> },
    { key: 'user', header: 'Usuario', hideBelow: 'md', cell: (row) => <UserCell row={row} label={userLabelOf(row)} onSelect={selectUser} /> },
    { key: 'version', header: 'Versión', hideBelow: 'xl', cell: (row) => <VersionBadge version={row.version} /> },
  ]

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
          <History className="h-4 w-4 text-fg-muted" aria-hidden="true" />
          {title}
          {meta && <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-sm tabular-nums text-fg-muted">{formatNumber(meta.total)}</span>}
        </h2>
        <DataFreshness updatedAt={query.dataUpdatedAt} isFetching={query.isFetching} onRefresh={() => query.refetch()} cooldownMs={15_000} />
      </div>

      <div className={fixedDevice ? 'grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto_auto] md:items-center' : 'grid gap-3 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto_auto] xl:items-center'}>
        <Select aria-label="Filtrar por evento" value={eventFilterValue(filters)} onChange={(event) => setFilters(parseEventFilterValue(event.target.value))}>
          <option value="">Todos los eventos</option>
          {EVENT_GROUPS.map((group) => (
            <optgroup key={group.key} label={group.label}>
              <option value={`c:${group.key}`}>{group.label} (todos)</option>
              {group.types.map((item) => (
                <option key={item.type} value={`t:${item.type}`}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
        {!fixedDevice && <Select aria-label="Filtrar por instalación" value={filters.instalacion} onChange={(event) => setFilter('instalacion', event.target.value)} options={deviceOptions} />}
        <label className="flex items-center gap-2 text-sm text-fg-muted">
          <span className="w-12 shrink-0 md:w-auto">Desde</span>
          <Input type="date" value={filters.desde} max={filters.hasta || undefined} onChange={(event) => setFilter('desde', event.target.value)} className="md:w-[10.5rem]" />
        </label>
        <label className="flex items-center gap-2 text-sm text-fg-muted">
          <span className="w-12 shrink-0 md:w-auto">Hasta</span>
          <Input type="date" value={filters.hasta} min={filters.desde || undefined} onChange={(event) => setFilter('hasta', event.target.value)} className="md:w-[10.5rem]" />
        </label>
        <div className="flex justify-end">
          {filtersDirty && (
            <Button variant="ghost" size="sm" onClick={clearFilters} leftIcon={<X />}>
              Limpiar
            </Button>
          )}
        </div>
      </div>

      {filters.usuario && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface-2 py-0.5 pl-2.5 pr-1 text-sm text-fg">
            <User className="h-3.5 w-3.5 text-fg-muted" aria-hidden="true" />
            Usuario: {userChipLabel}
            {userChipLabel === 'Usuario' && <span className="font-mono text-xs text-fg-subtle">{shortId(filters.usuario, 6)}</span>}
            <button type="button" onClick={() => setFilter('usuario', '')} aria-label="Quitar filtro de usuario" className="ml-0.5 flex h-6 w-6 items-center justify-center rounded-full text-fg-muted hover:bg-surface hover:text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        </div>
      )}

      {query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          {query.isError && query.data && <Alert variant="warning">No se pudo actualizar el registro. Mostrando datos guardados.</Alert>}
          <DataTable
            columns={columns}
            rows={rows}
            rowKey={(row) => row.id}
            loading={query.isPending}
            caption="Registro de actividad de la app"
            renderCard={(row) => <ActivityEventCard row={row} userLabel={userLabelOf(row)} showInstallation={!fixedDevice} />}
            className={query.isPlaceholderData ? 'opacity-70 transition-opacity' : undefined}
            emptyState={
              filtersDirty ? (
                <EmptyState icon={History} title="Sin resultados" description="Ningún evento coincide con los filtros." action={<Button variant="outline" onClick={clearFilters}>Limpiar filtros</Button>} />
              ) : (
                <EmptyState icon={History} title="Aún no hay actividad" description="Los eventos aparecerán aquí cuando las instalaciones con una versión reciente de la app los envíen." />
              )
            }
          />
          {pagination && <Pagination {...pagination} onPageChange={onPageChange} onPageSizeChange={(size) => setFilter('por', String(size))} itemLabel="eventos" />}
        </>
      )}
    </section>
  )
}
