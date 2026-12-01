import { Badge } from '@/components/ui/badge'
import { currentTermsAcceptances } from '../license-terms.utils'

/** Aceptaciones de la solicitud vigente ("Sin aceptar" si no hay ninguna). */
export function AcceptanceCountBadge({ license }) {
  const count = currentTermsAcceptances(license).length
  if (count === 0) return <Badge variant="warning" dot>Sin aceptar</Badge>
  return (
    <Badge variant="success" dot>
      {count} {count === 1 ? 'aceptación' : 'aceptaciones'}
    </Badge>
  )
}

/** Tipo de usuario de la app que aceptó: titular de la licencia o sub-usuario. */
export function UserTypeBadge({ isSubUser }) {
  return isSubUser ? <Badge variant="neutral">Sub-usuario</Badge> : <Badge variant="info">Titular</Badge>
}
