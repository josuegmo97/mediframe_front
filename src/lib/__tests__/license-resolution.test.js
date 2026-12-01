import { describe, expect, it } from 'vitest'
import {
  AMBIGUOUS_LICENSE_LABEL,
  candidateNames,
  doctorLabel,
  inUseLicensesByDevice,
  isLicenseAmbiguous,
  resolveDeviceLicense,
  resolveLicenseInstallation,
  resolveSupportLicense,
} from '../license-resolution'

const NOW = new Date('2026-12-01T00:00:00Z').getTime()
const FUTURE = '2027-06-01T00:00:00Z'
const ana = { _id: 'l1', code: '1111222233334444', owner_name: 'Dra. Ana Pérez', device: 'MAC-1', status: 2, expired_at: FUTURE, install_id: 'inst-a' }
const luis = { _id: 'l2', code: '5555666677778888', owner_name: 'Dr. Luis Gil', device: '{mac-1}', status: 2, expired_at: FUTURE, install_id: null }
const solo = { _id: 'l3', code: '9999000011112222', owner_name: 'Dr. Solo', device: 'MAC-2', status: 2, expired_at: FUTURE }
const expired = { _id: 'l4', code: '1234123412341234', owner_name: 'Vieja', device: 'MAC-2', status: 3 }
const LICENSES = [ana, luis, solo, expired]

describe('doctor label and ambiguity', () => {
  it('labels resolved, ambiguous and missing licenses', () => {
    expect(doctorLabel({ license: { owner_name: ' Dra. Ana ' } })).toBe('Dra. Ana')
    expect(doctorLabel({ license: { owner_name: '' } })).toBe('Sin nombre')
    expect(doctorLabel({ license: null, licenses: [ana, luis], license_ambiguous: true })).toBe(AMBIGUOUS_LICENSE_LABEL)
    expect(doctorLabel({ license: null, licenses: [] })).toBe('Sin licencia')
    expect(doctorLabel(null)).toBe('Sin licencia')
  })

  it('never treats a resolved license as ambiguous and lists candidates', () => {
    expect(isLicenseAmbiguous({ license: ana, license_ambiguous: true })).toBe(false)
    expect(candidateNames({ licenses: [ana, luis, { code: '4444333322221111', owner_name: '' }, ana] })).toEqual(['Dra. Ana Pérez', 'Dr. Luis Gil', '4444-3333-2222-1111'])
  })
})

describe('device resolution', () => {
  const byDevice = inUseLicensesByDevice(LICENSES, NOW)

  it('groups only in-use licenses by normalized device', () => {
    expect(byDevice.get('MAC-1').map((l) => l._id)).toEqual(['l1', 'l2'])
    expect(byDevice.get('MAC-2').map((l) => l._id)).toEqual(['l3'])
  })

  it('resolves only when the device has exactly one in-use license', () => {
    expect(resolveDeviceLicense('mac-2', byDevice)).toMatchObject({ license: solo, license_ambiguous: false })
    expect(resolveDeviceLicense('MAC-1', byDevice)).toMatchObject({ license: null, license_ambiguous: true })
    expect(resolveDeviceLicense('MAC-9', byDevice)).toMatchObject({ license: null, license_ambiguous: false })
  })
})

describe('resolveSupportLicense', () => {
  it('prefers the license code reported by the app', () => {
    expect(resolveSupportLicense({ device: 'MAC-1', license_code: luis.code }, LICENSES, NOW)).toMatchObject({ license: luis, source: 'code' })
  })

  it('does not guess on a shared Mac without license code', () => {
    const result = resolveSupportLicense({ device: 'MAC-1', license_code: null }, LICENSES, NOW)
    expect(result.license).toBeNull()
    expect(result.license_ambiguous).toBe(true)
    expect(result.licenses).toHaveLength(2)
  })

  it('falls back to the device when it has a single in-use license (or the code is unknown)', () => {
    expect(resolveSupportLicense({ device: 'MAC-2' }, LICENSES, NOW)).toMatchObject({ license: solo, source: 'device' })
    expect(resolveSupportLicense({ device: 'MAC-2', license_code: '0000000000000000' }, LICENSES, NOW)).toMatchObject({ license: solo, source: 'device' })
  })
})

describe('resolveLicenseInstallation', () => {
  const installA = { installation_key: 'MAC-1~inst-a', device_id: 'MAC-1', install_id: 'inst-a', license: null, licenses: [], license_ambiguous: false, received_at: '2026-11-01T00:00:00Z' }
  const installB = { installation_key: 'MAC-1~inst-b', device_id: 'MAC-1', install_id: 'inst-b', license: { code: luis.code }, licenses: [{ code: luis.code }], license_ambiguous: false, received_at: '2026-11-02T00:00:00Z' }
  const old = { installation_key: 'MAC-1', device_id: 'MAC-1', install_id: null, license: null, licenses: [{ code: ana.code }, { code: luis.code }], license_ambiguous: true }
  const single = { installation_key: 'MAC-2', device_id: 'MAC-2', install_id: null, license: null, licenses: [] }

  it('uses the installation the backend resolved to this license', () => {
    expect(resolveLicenseInstallation(luis, [installA, installB, old]).installation).toBe(installB)
  })

  it('then the install_id recorded on the license', () => {
    expect(resolveLicenseInstallation(ana, [installA, installB, old]).installation).toBe(installA)
  })

  it('falls back to the device only when it has a single installation', () => {
    expect(resolveLicenseInstallation(solo, [installA, single]).installation).toBe(single)
    const shared = resolveLicenseInstallation({ ...ana, install_id: null }, [installA, installB, old])
    expect(shared.installation).toBeNull()
    expect(shared.ambiguous).toBe(true)
    expect(shared.candidates).toHaveLength(3)
  })
})
