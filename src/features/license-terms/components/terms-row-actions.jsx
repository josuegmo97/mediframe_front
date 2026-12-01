import { useNavigate } from 'react-router-dom'
import { Eye, MoreHorizontal, RefreshCw, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { formatLicenseCode } from '@/lib/license-code'

/** Acciones de una solicitud vigente. onAction(license, 'request' | 'cancel'). */
export function TermsRowActions({ license, onAction }) {
  const navigate = useNavigate()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Acciones para la licencia ${formatLicenseCode(license.code)}`} onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem icon={<Eye />} onSelect={() => navigate(`/licencias/${license._id}`)}>
          Ver detalle
        </DropdownMenuItem>
        <DropdownMenuItem icon={<RefreshCw />} onSelect={() => onAction(license, 'request')}>
          Volver a solicitar
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive icon={<XCircle />} onSelect={() => onAction(license, 'cancel')}>
          Cancelar solicitud
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
