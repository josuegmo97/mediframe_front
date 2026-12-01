import { useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { CheckCircle2, LifeBuoy, RotateCcw } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { DescriptionList } from '@/components/ui/description-list'
import { EmptyState } from '@/components/ui/empty-state'
import { ErrorState } from '@/components/ui/error-state'
import { PageHeader } from '@/components/ui/page-header'
import { PageSkeleton } from '@/components/layout/page-skeleton'
import { useDocumentTitle } from '@/hooks/use-document-title'
import { useSupportMessageQuery, useUpdateSupportStatus } from '@/features/support/support.queries'
import { SupportStatusBadge } from '@/features/support/components/support-status-badge'
import { LicenseStatusBadge } from '@/features/licenses/components/license-status-badge'
import { useLicensesQuery } from '@/features/licenses/licenses.queries'
import { SUPPORT_STATUS } from '@/lib/constants'
import { normalizeDeviceId, parseDeviceDescription } from '@/lib/device-description'
import { resolveSupportLicense } from '@/lib/license-resolution'
import { CandidateLicenses } from '@/features/licenses/components/candidate-licenses'
import { formatDateTime, formatRelative } from '@/lib/format'
import { formatLicenseCode } from '@/lib/license-code'
import { toast, toastApiError } from '@/lib/toast'

function licenseDescription(resolution, loaded, message) {
  if (!loaded) return 'Cargando licencias…'
  if (resolution?.source === 'code') return 'Licencia que indicó la app al enviar el mensaje.'
  if (resolution?.license) return 'Única licencia en uso de este equipo (la app no indicó la licencia).'
  if (resolution?.license_ambiguous) return 'Este equipo tiene varias licencias en uso y el mensaje no indica cuál; no se asigna ninguna.'
  return message?.license_code ? 'No se encontró la licencia que indicó la app.' : 'No hay licencia vinculada a este equipo.'
}

export default function SupportDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const query = useSupportMessageQuery(id)
  const message = query.data
  useDocumentTitle('Mensaje de soporte')
  const mutation = useUpdateSupportStatus()
  const licenses = useLicensesQuery()

  // Por `license_code` del mensaje; por equipo solo si tiene una única licencia en uso (nunca se adivina)
  const resolution = useMemo(() => (message ? resolveSupportLicense(message, licenses.data) : null), [licenses.data, message])
  const license = resolution?.license ?? null

  if (query.isPending) return <PageSkeleton />
  if (query.isError && !message) {
    if (query.error?.isNotFound || query.error?.code === 'CAST_ERROR') {
      return <EmptyState icon={LifeBuoy} title="Mensaje no encontrado" action={<Button variant="outline" onClick={() => navigate('/soporte')}>Volver a soporte</Button>} />
    }
    return <ErrorState error={query.error} onRetry={() => query.refetch()} />
  }

  // Solo el modelo y el nombre del Mac (no del médico); de la licencia resuelta o de una candidata
  const device = parseDeviceDescription((license ?? resolution?.licenses?.[0])?.device_description)
  const handled = Number(message.status) === SUPPORT_STATUS.HANDLED
  const toggle = async () => {
    try {
      await mutation.mutateAsync({ id: message._id, status: handled ? SUPPORT_STATUS.PENDING : SUPPORT_STATUS.HANDLED })
      toast.success(handled ? 'Mensaje marcado como pendiente' : 'Mensaje marcado como atendido')
    } catch (error) {
      toastApiError(error)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        backTo="/soporte"
        backLabel="Soporte"
        title="Mensaje de soporte"
        meta={
          <span className="flex items-center gap-2">
            <SupportStatusBadge status={message.status} />
            <Badge variant="outline">v{message.version}</Badge>
          </span>
        }
        description={`Recibido ${formatDateTime(message.created_at)} (${formatRelative(message.created_at)})`}
        actions={
          <Button variant={handled ? 'outline' : 'primary'} onClick={toggle} loading={mutation.isPending} leftIcon={handled ? <RotateCcw /> : <CheckCircle2 />}>
            {handled ? 'Marcar como pendiente' : 'Marcar como atendido'}
          </Button>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Mensaje</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-fg">{message.message}</p>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dispositivo</CardTitle>
            </CardHeader>
            <CardContent>
              <DescriptionList
                columns={1}
                items={[
                  { label: 'Identificador del equipo', value: message.device, mono: true, copyable: true },
                  { label: 'Identificador de la cuenta', value: message.install_id ?? null, mono: true, copyable: Boolean(message.install_id) },
                  { label: 'Versión de la app', value: message.version },
                  { label: 'Modelo', value: device?.modelLabel ?? device?.model ?? null },
                  { label: 'Nombre del equipo', value: device?.computerName ?? null },
                ]}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Licencia y médico</CardTitle>
              <CardDescription>{licenseDescription(resolution, Boolean(licenses.data), message)}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {license ? (
                <>
                  <DescriptionList
                    columns={1}
                    items={[
                      { label: 'Código', value: formatLicenseCode(license.code), mono: true },
                      { label: 'Médico', value: license.owner_name },
                      { label: 'Correo', value: license.owner_email, href: license.owner_email ? `mailto:${license.owner_email}` : undefined },
                      { label: 'Teléfono', value: license.owner_phone, href: license.owner_phone ? `tel:${license.owner_phone}` : undefined },
                    ]}
                  />
                  <div className="flex items-center gap-3">
                    <LicenseStatusBadge license={license} showDays />
                    <Button asChild variant="link" size="sm" className="h-auto p-0">
                      <Link to={`/licencias/${license._id}`}>Ver licencia</Link>
                    </Button>
                  </div>
                </>
              ) : resolution?.license_ambiguous ? (
                <CandidateLicenses licenses={resolution.licenses} title="Licencias en uso de este equipo" />
              ) : (
                <Button asChild variant="outline" size="sm">
                  <Link to={`/licencias?q=${encodeURIComponent(message.license_code || normalizeDeviceId(message.device))}`}>Buscar en licencias</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
