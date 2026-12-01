import { describe, expect, it } from 'vitest'
import { licenseOwnerSchema } from '../schemas'

const base = { owner_name: 'Dra. Ana Pérez', owner_email: '', owner_phone: '', owner_identification: '' }

describe('licenseOwnerSchema', () => {
  it('accepts a name with optional empty fields and trims', () => {
    expect(licenseOwnerSchema.parse({ ...base, owner_name: '  Dra. Ana  ', owner_email: ' ana@x.com ' })).toEqual({ ...base, owner_name: 'Dra. Ana', owner_email: 'ana@x.com' })
  })

  it('requires 2..120 characters for the name', () => {
    expect(licenseOwnerSchema.safeParse({ ...base, owner_name: ' a ' }).success).toBe(false)
    expect(licenseOwnerSchema.safeParse({ ...base, owner_name: 'x'.repeat(121) }).success).toBe(false)
  })

  it('validates the email only when present and caps phone/identification', () => {
    expect(licenseOwnerSchema.safeParse({ ...base, owner_email: 'no-es-correo' }).success).toBe(false)
    expect(licenseOwnerSchema.safeParse({ ...base, owner_phone: '1'.repeat(41) }).success).toBe(false)
    expect(licenseOwnerSchema.safeParse({ ...base, owner_identification: 'V-1'.repeat(14) }).success).toBe(false)
  })
})
