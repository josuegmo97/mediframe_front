import { useState } from 'react'
import { SearchInput } from '@/components/ui/search-input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/cn'
import { formatNumber } from '@/lib/format'
import { MODULES, searchModules } from '../modules.utils'
import { ModuleIcon } from './module-icon'

/** A partir de cuántos módulos el catálogo muestra su buscador. */
const SEARCH_FROM = 7

function CatalogItem({ module, title, meta, warning, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
        active ? 'bg-accent/25 text-fg' : 'text-fg-muted hover:bg-surface-2 hover:text-fg'
      )}
    >
      <ModuleIcon module={module} size="sm" active={active} />
      <span className="min-w-0 flex-1">
        <span className={cn('block truncate text-sm', active ? 'font-semibold text-fg' : 'font-medium')}>{title}</span>
        <span className="block truncate text-xs text-fg-subtle">{meta}</span>
      </span>
      {warning > 0 && (
        <span className="shrink-0 rounded-full bg-warning/15 px-1.5 text-xs font-semibold tabular-nums text-warning-fg dark:text-warning" title={`${warning} por vencer`}>
          {warning}
        </span>
      )}
    </button>
  )
}

/**
 * Catálogo de módulos (columna lateral): "Todos" y cada módulo con sus licencias activas y las
 * pruebas por vencer. Con muchos módulos aparece un buscador y la lista hace scroll.
 */
export function ModuleCatalog({ value, onChange, stats, total, loading }) {
  const [query, setQuery] = useState('')
  const modules = searchModules(query)
  const meta = (count, word) => (loading ? null : `${formatNumber(count ?? 0)} ${word}`)

  return (
    <nav aria-label="Catálogo de módulos" className="overflow-hidden rounded-xl border border-border bg-surface shadow-card dark:shadow-none">
      <div className="space-y-2 border-b border-border px-4 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">Catálogo</h2>
          <span className="text-xs text-fg-subtle">{MODULES.length} módulos</span>
        </div>
        {MODULES.length >= SEARCH_FROM && <SearchInput value={query} onChange={setQuery} delay={0} placeholder="Buscar módulo…" aria-label="Buscar módulo" />}
      </div>
      <ul className="max-h-[min(36rem,calc(100dvh-12rem))] space-y-0.5 overflow-y-auto p-2 scrollbar-thin">
        {!query && (
          <li>
            <CatalogItem title="Todos los módulos" meta={meta(total, 'licencias en uso')} active={!value} onClick={() => onChange('')} />
          </li>
        )}
        {modules.map((module) => {
          const s = stats?.[module.key]
          return (
            <li key={module.key}>
              <CatalogItem
                module={module}
                title={module.label}
                meta={loading ? <Skeleton className="mt-1 h-3 w-16" /> : `${formatNumber(s?.active ?? 0)} ${s?.active === 1 ? 'activa' : 'activas'}${s?.trial ? ` · ${s.trial} en prueba` : ''}`}
                warning={s?.ending_soon ?? 0}
                active={value === module.key}
                onClick={() => onChange(module.key)}
              />
            </li>
          )
        })}
        {modules.length === 0 && <li className="px-3 py-6 text-center text-sm text-fg-subtle">Ningún módulo coincide.</li>}
      </ul>
    </nav>
  )
}
