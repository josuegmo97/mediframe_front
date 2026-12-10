import { Blocks } from 'lucide-react'
import { cn } from '@/lib/cn'

const SIZES = { sm: 'h-8 w-8 [&_svg]:h-4 [&_svg]:w-4', md: 'h-9 w-9 [&_svg]:h-[18px] [&_svg]:w-[18px]', lg: 'h-11 w-11 [&_svg]:h-5 [&_svg]:w-5' }

/** Icono de un módulo del catálogo (sin `module` = "Todos los módulos"). */
export function ModuleIcon({ module, size = 'md', active = false, className }) {
  const Icon = module?.icon ?? Blocks
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg transition-colors',
        active ? 'bg-primary text-primary-fg' : 'bg-accent/20 text-fg-muted',
        SIZES[size],
        className
      )}
    >
      <Icon aria-hidden="true" />
    </span>
  )
}
