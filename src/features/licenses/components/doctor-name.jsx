import { Users } from 'lucide-react'
import { Tooltip } from '@/components/ui/tooltip'
import { cn } from '@/lib/cn'
import { AMBIGUOUS_LICENSE_LABEL, NO_LICENSE_LABEL, candidateNames, isLicenseAmbiguous, ownerName } from '@/lib/license-resolution'

/**
 * Médico de una entidad `{ license, licenses, license_ambiguous }`. Si el equipo tiene varias
 * licencias posibles no elige ninguna: dice "Varias licencias en este equipo" y lista las candidatas.
 */
export function DoctorName({ entity, className, emptyLabel = NO_LICENSE_LABEL }) {
  if (isLicenseAmbiguous(entity)) {
    const names = candidateNames(entity)
    const list = names.length ? `Posibles: ${names.join(', ')}` : undefined
    return (
      <Tooltip content={list}>
        <span className={cn('inline-flex min-w-0 items-center gap-1.5 text-warning-fg dark:text-warning', className)} aria-label={list ? `${AMBIGUOUS_LICENSE_LABEL}. ${list}` : undefined}>
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{AMBIGUOUS_LICENSE_LABEL}</span>
        </span>
      </Tooltip>
    )
  }
  if (entity?.license) return <span className={cn('truncate', className)}>{ownerName(entity.license) ?? 'Sin nombre'}</span>
  return <span className={cn('truncate text-fg-subtle', className)}>{emptyLabel}</span>
}
