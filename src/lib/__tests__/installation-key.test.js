import { describe, expect, it } from 'vitest'
import { buildInstallationKey, encodeInstallationKey, installationKeyOf, installationPath, normalizeInstallationKey, parseInstallationKey } from '../installation-key'

const INSTALL = '3f2b8c1e-1111-4a2b-9c3d-0123456789ab'

describe('installation keys', () => {
  it('builds and parses device-only and device~install keys', () => {
    expect(buildInstallationKey('{dev-1}', null)).toBe('DEV-1')
    expect(buildInstallationKey('dev-1', INSTALL)).toBe(`DEV-1~${INSTALL}`)
    expect(buildInstallationKey('', INSTALL)).toBe('')
    expect(parseInstallationKey(`DEV-1~${INSTALL}`)).toEqual({ deviceId: 'DEV-1', installId: INSTALL })
    expect(parseInstallationKey('dev-1')).toEqual({ deviceId: 'DEV-1', installId: null })
    expect(parseInstallationKey('DEV-1~')).toEqual({ deviceId: 'DEV-1', installId: null })
    expect(normalizeInstallationKey(` {dev-1}~${INSTALL} `)).toBe(`DEV-1~${INSTALL}`)
  })

  it('prefers the backend installation_key', () => {
    expect(installationKeyOf({ installation_key: `DEV-1~${INSTALL}`, device_id: 'X' })).toBe(`DEV-1~${INSTALL}`)
    expect(installationKeyOf({ device_id: 'dev-2', install_id: null })).toBe('DEV-2')
    expect(installationKeyOf(null)).toBe('')
  })

  it('encodes the separator in URLs and round-trips through decodeURIComponent', () => {
    const key = `DEV-1~${INSTALL}`
    expect(encodeInstallationKey(key)).toBe(`DEV-1%7E${INSTALL}`)
    expect(installationPath(key)).toBe(`/instalaciones/DEV-1%7E${INSTALL}`)
    expect(installationPath({ device_id: 'DEV-2' })).toBe('/instalaciones/DEV-2')
    expect(decodeURIComponent(encodeInstallationKey(key))).toBe(key)
  })
})
