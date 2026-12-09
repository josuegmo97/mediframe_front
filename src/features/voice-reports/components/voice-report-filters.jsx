import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SearchInput } from '@/components/ui/search-input'
import { Select } from '@/components/ui/select'
import { RANGE_OPTIONS } from '../voice-reports.utils'

export function VoiceReportFilters({ filters, setFilter, reset, isDirty, resultCount }) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_11rem_11rem_auto] md:items-center">
      <SearchInput value={filters.q} onChange={(value) => setFilter('q', value)} placeholder="Dispositivo, código, médico…" aria-label="Buscar dispositivos" />
      <Select aria-label="Rango de días" value={filters.dias} onChange={(event) => setFilter('dias', event.target.value)} options={RANGE_OPTIONS.map((o) => ({ value: o.value, label: `Últimos ${o.label}` }))} />
      <Select
        aria-label="Filtrar por módulo"
        value={filters.habilitado}
        onChange={(event) => setFilter('habilitado', event.target.value)}
        options={[
          { value: '', label: 'Módulo activo y no' },
          { value: 'si', label: 'Módulo activo' },
          { value: 'no', label: 'Módulo apagado' },
        ]}
      />
      <div className="flex items-center justify-between gap-2 md:justify-end">
        <span className="text-sm text-fg-muted md:hidden">{resultCount} resultados</span>
        {isDirty && (
          <Button variant="ghost" size="sm" onClick={reset} leftIcon={<X />}>
            Limpiar
          </Button>
        )}
      </div>
    </div>
  )
}
