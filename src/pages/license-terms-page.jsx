import { useCallback, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Clock3, FileCheck2, FileText, KeyRound, Users, X } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DataFreshness } from '@/components/ui/data-freshness'
import { DataTable } from '@/components/ui/data-table'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { Pagination } from '@/components/ui/pagination'
import { RelativeTime } from '@/components/ui/relative-time'
import { SearchInput } from '@/components/ui/search-input'
import { Segmented } from '@/components/ui/segmented'
import { Select } from '@/components/ui/select'
import { StatTile } from '@/components/ui/stat-tile'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useListFilters } from '@/hooks/use-list-filters'
import { usePagination } from '@/hooks/use-pagination'
import { AcceptanceCountBadge, UserTypeBadge } from '@/features/license-terms/components/terms-badges'
import { AcceptanceCard, TermsLicenseCard } from '@/features/license-terms/components/terms-cards'
import { TermsRequestDialog } from '@/features/license-terms/components/terms-request-dialog'
import { TermsRowActions } from '@/features/license-terms/components/terms-row-actions'
import { TermsTextDialog } from '@/features/license-terms/components/terms-text-dialog'
import { computeTermsStats, filterTermsLicenses, lastAcceptedAt, termsAcceptanceRows } from '@/features/license-terms/license-terms.utils'
import { useLicensesQuery } from '@/features/licenses/licenses.queries'
import { DEFAULT_PAGE_SIZE, LICENSE_STATUS } from '@/lib/constants'
import { formatDateTime } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'

const EMPTY = []

const FILTER_DEFAULTS = { vista: 'licencias', q: '', estado: '', tipo: '', pagina: '1', por: String(DEFAULT_PAGE_SIZE) }

export default function LicenseTermsPage() {
  useDocumentTitle('Términos y condiciones')
  const navigate = useNavigate()
  const query = useLicensesQuery()
  const licenses = query.data ?? EMPTY
  const { filters, setFilter, setFilters, reset, isDirty } = useListFilters(FILTER_DEFAULTS)
  const [action, setAction] = useState({ license: null, mode: null })
  const [textOpen, setTextOpen] = useState(false)
  const byAcceptance = filters.vista === 'aceptaciones'

  const stats = useMemo(() => computeTermsStats(licenses), [licenses])
  const requestRows = useMemo(() => filterTermsLicenses(licenses, filters), [licenses, filters])
  const acceptanceRows = useMemo(() => termsAcceptanceRows(licenses, filters), [licenses, filters])
  const rows = byAcceptance ? acceptanceRows : requestRows
  const onPageChange = useCallback((page) => setFilter('pagina', String(page)), [setFilter])
  const pagination = usePagination({ items: rows, page: Number(filters.pagina) || 1, pageSize: Number(filters.por) || DEFAULT_PAGE_SIZE, onPageChange })
  const filtersDirty = isDirty && (filters.q !== '' || filters.estado !== '' || filters.tipo !== '')

  const openAction = useCallback((license, mode) => setAction({ license, mode }), [])
  const showRequests = (estado) => setFilters({ vista: 'licencias', estado, tipo: '' })

  const requestColumns = [
    { key: 'code', header: 'Código', cell: (license) => <span className="font-mono tracking-wider text-fg">{formatLicenseCode(license.code)}</span> },
    { key: 'owner', header: 'Propietario', hideBelow: 'md', cell: (license) => <span className="block max-w-[14rem] truncate text-fg-muted">{license.owner_name || '—'}</span> },
    { key: 'requested', header: 'Solicitada', cell: (license) => <RelativeTime value={license.terms_requested_at} /> },
    { key: 'acceptances', header: 'Aceptaciones', cell: (license) => <AcceptanceCountBadge license={license} /> },
    { key: 'last', header: 'Última aceptación', hideBelow: 'lg', cell: (license) => <RelativeTime value={lastAcceptedAt(license)} /> },
    { key: 'actions', header: <span className="sr-only">Acciones</span>, align: 'right', width: 56, cell: (license) => <TermsRowActions license={license} onAction={openAction} /> },
  ]

  const acceptanceColumns = [
    { key: 'user', header: 'Usuario', cell: (row) => <span className="block max-w-[16rem] truncate text-fg">{row.user_name || 'Usuario sin nombre'}</span> },
    { key: 'type', header: 'Tipo', cell: (row) => <UserTypeBadge isSubUser={row.is_sub_user} /> },
    { key: 'code', header: 'Licencia', cell: (row) => <span className="font-mono tracking-wider text-fg-muted">{formatLicenseCode(row.license.code)}</span> },
    { key: 'owner', header: 'Propietario', hideBelow: 'lg', cell: (row) => <span className="block max-w-[14rem] truncate text-fg-muted">{row.license.owner_name || '—'}</span> },
    { key: 'accepted', header: 'Aceptó', cell: (row) => <span className="text-fg-muted">{formatDateTime(row.accepted_at)}</span> },
  ]

  const emptyState = filtersDirty ? (
    <EmptyState icon={FileCheck2} title="Sin resultados" description="Nada coincide con los filtros." action={<Button variant="outline" onClick={reset}>Limpiar filtros</Button>} />
  ) : byAcceptance ? (
    <EmptyState icon={Users} title="Aún no hay aceptaciones" description="Aparecerán aquí cuando los usuarios acepten los términos en la app." />
  ) : (
    <EmptyState icon={FileCheck2} title="No hay solicitudes de términos" description="Solicita la aceptación desde el detalle de una licencia en uso, en la tarjeta “Control de acceso”." />
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Términos y condiciones"
        description="Solicitudes de aceptación enviadas a las licencias y quién las aceptó. Cada usuario y sub-usuario debe aceptar en la app."
        actions={
          <>
            <Button variant="outline" onClick={() => setTextOpen(true)} leftIcon={<FileText />}>
              Ver términos
            </Button>
            <Button variant="outline" asChild>
              <Link to={`/licencias?estado=${LICENSE_STATUS.IN_USE}`}>
                <KeyRound />
                Solicitar a una licencia
              </Link>
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Solicitudes vigentes" value={stats.requested} icon={FileCheck2} tone="accent" loading={query.isPending} onClick={() => showRequests('')} active={!byAcceptance && filters.estado === ''} />
        <StatTile label="Con aceptación" value={stats.accepted} icon={CheckCircle2} tone="success" loading={query.isPending} onClick={() => showRequests('aceptada')} active={!byAcceptance && filters.estado === 'aceptada'} />
        <StatTile label="Sin aceptar" value={stats.pending} icon={Clock3} tone="warning" loading={query.isPending} onClick={() => showRequests('pendiente')} active={!byAcceptance && filters.estado === 'pendiente'} />
        <StatTile label="Aceptaciones" value={stats.acceptances} icon={Users} tone="info" loading={query.isPending} onClick={() => setFilters({ vista: 'aceptaciones', estado: '' })} active={byAcceptance} />
      </div>

      <div className="flex flex-col gap-3">
        <div className="grid gap-3 md:grid-cols-[16rem_minmax(0,1fr)_12rem_auto] md:items-center">
          <Segmented
            label="Vista"
            value={filters.vista}
            onValueChange={(vista) => setFilters({ vista, estado: '', tipo: '' })}
            options={[
              { value: 'licencias', label: 'Por licencia' },
              { value: 'aceptaciones', label: 'Aceptaciones' },
            ]}
          />
          <SearchInput
            value={filters.q}
            onChange={(value) => setFilter('q', value)}
            placeholder={byAcceptance ? 'Usuario, código, propietario…' : 'Código, propietario, correo, dispositivo…'}
            aria-label="Buscar"
          />
          {byAcceptance ? (
            <Select
              aria-label="Filtrar por tipo de usuario"
              value={filters.tipo}
              onChange={(event) => setFilter('tipo', event.target.value)}
              options={[
                { value: '', label: 'Todos los usuarios' },
                { value: 'titular', label: 'Titulares' },
                { value: 'sub', label: 'Sub-usuarios' },
              ]}
            />
          ) : (
            <Select
              aria-label="Filtrar por estado"
              value={filters.estado}
              onChange={(event) => setFilter('estado', event.target.value)}
              options={[
                { value: '', label: 'Todas las solicitudes' },
                { value: 'pendiente', label: 'Sin aceptar' },
                { value: 'aceptada', label: 'Con aceptación' },
              ]}
            />
          )}
          <div className="flex items-center justify-end">
            {filtersDirty && (
              <Button variant="ghost" size="sm" onClick={() => setFilters({ q: '', estado: '', tipo: '' })} leftIcon={<X />}>
                Limpiar
              </Button>
            )}
          </div>
        </div>
        <div className="flex justify-end">
          <DataFreshness updatedAt={query.dataUpdatedAt} isFetching={query.isFetching} onRefresh={() => query.refetch()} />
        </div>
      </div>

      {query.isError && !query.data ? (
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      ) : (
        <>
          {query.isError && query.data && <Alert variant="warning">No se pudo actualizar la lista. Mostrando datos guardados.</Alert>}
          {byAcceptance ? (
            <DataTable
              key="aceptaciones"
              columns={acceptanceColumns}
              rows={pagination.pageItems}
              loading={query.isPending}
              caption="Aceptaciones de términos"
              onRowClick={(row) => navigate(`/licencias/${row.license._id}`)}
              renderCard={(row) => <AcceptanceCard row={row} />}
              emptyState={emptyState}
            />
          ) : (
            <DataTable
              key="licencias"
              columns={requestColumns}
              rows={pagination.pageItems}
              loading={query.isPending}
              caption="Solicitudes de términos por licencia"
              onRowClick={(license) => navigate(`/licencias/${license._id}`)}
              renderCard={(license) => <TermsLicenseCard license={license} onAction={openAction} />}
              emptyState={emptyState}
            />
          )}
          <Pagination {...pagination} onPageChange={onPageChange} onPageSizeChange={(size) => setFilter('por', String(size))} itemLabel={byAcceptance ? 'aceptaciones' : 'licencias'} />
        </>
      )}

      <TermsRequestDialog license={action.license} mode={action.mode} onClose={() => setAction({ license: null, mode: null })} />
      <TermsTextDialog open={textOpen} onOpenChange={setTextOpen} />
    </div>
  )
}
