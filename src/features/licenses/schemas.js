import { z } from 'zod'

export const createLicenseSchema = z.object({
  mode: z.enum(['single', 'batch']),
  quantity: z.coerce.number({ invalid_type_error: 'Ingresa una cantidad' }).int('Debe ser un número entero').min(1, 'Mínimo 1 licencia').max(100, 'Máximo 100 licencias por lote'),
  days_permission: z.coerce.number({ invalid_type_error: 'Ingresa los días' }).int('Debe ser un número entero').min(1, 'Mínimo 1 día').max(365, 'Máximo 365 días'),
  description: z.string().trim().max(500, 'Máximo 500 caracteres'),
})

const optionalText = (max, message) => z.string().trim().max(max, message)

/** Corrección manual del médico (PATCH /licenses/:id/owner); mismos límites que el backend. */
export const licenseOwnerSchema = z.object({
  owner_name: z.string().trim().min(2, 'Ingresa el nombre del médico (mínimo 2 caracteres)').max(120, 'Máximo 120 caracteres'),
  owner_email: optionalText(120, 'Máximo 120 caracteres').refine((value) => value === '' || z.string().email().safeParse(value).success, 'Correo inválido'),
  owner_phone: optionalText(40, 'Máximo 40 caracteres'),
  owner_identification: optionalText(40, 'Máximo 40 caracteres'),
})
