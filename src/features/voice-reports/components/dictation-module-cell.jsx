import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { ModuleStateBadge } from '@/features/modules/components/module-state-badge'
import { isLicenseAmbiguous } from '@/lib/license-resolution'
import { moduleLicense, modulesPath } from '../voice-reports.utils'

/**
 * Estado del módulo de dictado del equipo, con enlace a Módulos para cambiarlo.
 * En un Mac con varias licencias no se elige una: se resume y se enlaza a la sección completa.
 */
export function DictationModuleCell({ item, showLink = true }) {
  const license = moduleLicense(item)
  const link = showLink && (
    <Link to={modulesPath(item)} onClick={(event) => event.stopPropagation()} className="text-xs font-medium text-primary hover:underline">
      Gestionar
    </Link>
  )
  if (isLicenseAmbiguous(item)) {
    return (
      <span className="inline-flex flex-col items-start gap-0.5">
        <Badge variant={item.enabled ? 'success' : 'neutral'} dot>
          {item.enabled ? 'Activo' : 'Apagado'}
        </Badge>
        {link}
      </span>
    )
  }
  if (!license) {
    return (
      <Badge variant="warning" dot>
        Sin licencia vigente
      </Badge>
    )
  }
  return (
    <span className="inline-flex flex-col items-start gap-0.5">
      <ModuleStateBadge state={license.module} />
      {link}
    </span>
  )
}
