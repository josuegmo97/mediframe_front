import { useMemo, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { KeyRound, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { CopyButton } from '@/components/ui/copy-button'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { PageSkeleton } from '@/components/layout/page-skeleton'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useSupportMessagesQuery } from '@/features/support/support.queries'
import { supportMessagesForLicense } from '@/features/support/support.utils'
import { EditOwnerDialog } from '@/features/licenses/components/edit-owner-dialog'
import { DeleteLicenseDialog } from '@/features/licenses/components/delete-license-dialog'
import { LicenseDetailSections } from '@/features/licenses/components/license-detail-sections'
import { useInstallationsQuery } from '@/features/installations/installations.queries'
import { LicenseStatusBadge } from '@/features/licenses/components/license-status-badge'
import { useLicenseQuery, useLicensesQuery } from '@/features/licenses/licenses.queries'
import { LICENSE_STATUS } from '@/lib/constants'
import { resolveLicenseInstallation } from '@/lib/license-resolution'
import { effectiveLicenseStatus, formatLicenseCode } from '@/lib/license-code'

export default function LicenseDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const query = useLicenseQuery(id)
  const license = query.data
  useDocumentTitle(license ? `Licencia ${formatLicenseCode(license.code)}` : 'Licencia')
  const [deleting, setDeleting] = useState(false)
  // `?editar=medico` (enlace desde el detalle de una instalación) abre la edición del médico
  const [searchParams, setSearchParams] = useSearchParams()
  const editingOwner = searchParams.get('editar') === 'medico'
  const setEditingOwner = (open) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (open) next.set('editar', 'medico')
        else next.delete('editar')
        return next
      },
      { replace: true }
    )

  // Datos relacionados solo desde cache (enabled:false): no se gastan peticiones extra
  const installations = useInstallationsQuery({ enabled: false })
  const support = useSupportMessagesQuery({ enabled: false })
  const licenses = useLicensesQuery({ enabled: false })

  // Un Mac puede tener varias cuentas con licencias distintas: nunca se asume "la instalación del equipo"
  const usage = useMemo(() => resolveLicenseInstallation(license, installations.data?.items), [license, installations.data])
  const supportForLicense = useMemo(() => supportMessagesForLicense(support.data, license, licenses.data), [support.data, license, licenses.data])

  if (query.isPending) return <PageSkeleton />

  if (query.isError && !license) {
    if (query.error?.isNotFound || query.error?.code === 'CAST_ERROR') {
      return <EmptyState icon={KeyRound} title="Licencia no encontrada" description="Puede que haya sido eliminada." action={<Button variant="outline" onClick={() => navigate('/licencias')}>Volver a licencias</Button>} />
    }
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  const deletable = effectiveLicenseStatus(license) === LICENSE_STATUS.AVAILABLE

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/licencias"
        backLabel="Licencias"
        title={<span className="font-mono tracking-wider">{formatLicenseCode(license.code)}</span>}
        meta={
          <span className="flex items-center gap-2">
            <CopyButton value={formatLicenseCode(license.code)} label="Copiar código" />
            <LicenseStatusBadge license={license} showDays />
          </span>
        }
        description={license.description || undefined}
        actions={
          deletable && (
            <Button variant="outline" className="text-danger-text hover:bg-danger/10" onClick={() => setDeleting(true)} leftIcon={<Trash2 />}>
              Eliminar
            </Button>
          )
        }
      />

      <LicenseDetailSections
        license={license}
        usage={usage}
        installationsLoaded={Boolean(installations.data)}
        supportMessages={supportForLicense.messages}
        unattributedSupport={supportForLicense.unattributed}
        supportLoaded={Boolean(support.data)}
        onEditOwner={() => setEditingOwner(true)}
      />

      <EditOwnerDialog license={license} open={editingOwner} onOpenChange={setEditingOwner} />
      <DeleteLicenseDialog license={license} open={deleting} onOpenChange={setDeleting} onDeleted={() => navigate('/licencias', { replace: true })} />
    </div>
  )
}
