import { cn } from '@/lib/cn'

/**
 * Pestañas simples controladas (el contenido lo pinta la página según `value`).
 * options: [{ value, label, count? }]
 */
export function Tabs({ value, onValueChange, options, label, className }) {
  return (
    <div role="tablist" aria-label={label} className={cn('flex gap-1 overflow-x-auto border-b border-border scrollbar-thin', className)}>
      {options.map((option) => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            id={`tab-${option.value}`}
            aria-selected={selected}
            onClick={() => onValueChange(option.value)}
            className={cn(
              '-mb-px flex min-h-touch shrink-0 items-center gap-2 border-b-2 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 lg:min-h-0 lg:py-2.5',
              selected ? 'border-primary text-fg' : 'border-transparent text-fg-muted hover:text-fg'
            )}
          >
            {option.label}
            {option.count != null && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs tabular-nums text-fg-muted">{option.count}</span>}
          </button>
        )
      })}
    </div>
  )
}
