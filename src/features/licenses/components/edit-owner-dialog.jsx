import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { FormField } from '@/components/ui/form-field'
import { Input } from '@/components/ui/input'
import { applyFieldErrors, normalizeApiError } from '@/lib/api-error'
import { formatLicenseCode } from '@/lib/license-code'
import { toast } from '@/lib/toast'
import { useUpdateLicenseOwner } from '../licenses.queries'
import { licenseOwnerSchema } from '../schemas'

const FIELDS = ['owner_name', 'owner_email', 'owner_phone', 'owner_identification']

const defaultsFor = (license) => Object.fromEntries(FIELDS.map((field) => [field, license?.[field] ?? '']))

/** Corrige nombre, correo, teléfono e identificación del médico de una licencia. */
export function EditOwnerDialog({ license, open, onOpenChange }) {
  const mutation = useUpdateLicenseOwner()
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(licenseOwnerSchema), defaultValues: defaultsFor(license) })

  useEffect(() => {
    if (open) reset(defaultsFor(license))
  }, [open, license, reset])

  const pending = isSubmitting || mutation.isPending

  const onSubmit = async (values) => {
    try {
      await mutation.mutateAsync({ id: license._id, values })
      toast.success('Datos del médico actualizados')
      onOpenChange(false)
    } catch (error) {
      const normalized = normalizeApiError(error)
      if (!applyFieldErrors(setError, normalized, FIELDS)) setError('root', { message: normalized.message })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !pending && onOpenChange(next)}>
      <DialogContent size="md">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex min-h-0 flex-1 flex-col">
          <DialogHeader>
            <DialogTitle>Editar datos del médico</DialogTitle>
            <DialogDescription>Licencia {license ? formatLicenseCode(license.code) : '—'}</DialogDescription>
          </DialogHeader>

          <DialogBody className="space-y-5">
            {errors.root && <Alert variant="danger">{errors.root.message}</Alert>}
            <FormField label="Nombre" required error={errors.owner_name?.message}>
              <Input id="owner-name" autoComplete="off" placeholder="Nombre y apellido" {...register('owner_name')} />
            </FormField>
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField label="Correo" error={errors.owner_email?.message}>
                <Input id="owner-email" type="email" inputMode="email" autoComplete="off" placeholder="correo@ejemplo.com" {...register('owner_email')} />
              </FormField>
              <FormField label="Teléfono" error={errors.owner_phone?.message}>
                <Input id="owner-phone" type="tel" inputMode="tel" autoComplete="off" {...register('owner_phone')} />
              </FormField>
            </div>
            <FormField label="Identificación" error={errors.owner_identification?.message}>
              <Input id="owner-identification" autoComplete="off" {...register('owner_identification')} />
            </FormField>
          </DialogBody>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" loading={pending}>
              Guardar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
