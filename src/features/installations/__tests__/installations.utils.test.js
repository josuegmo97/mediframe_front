import { describe, expect, it } from 'vitest'
import {
  filterInstallations,
  installationLabel,
  installationMachine,
  isSharedMac,
  resolvedLicenseId,
  installationOptionLabel,
  installationOptions,
  installationsToCsv,
  lastActivity,
  liveAdoption,
  liveStatus,
  osLabel,
  recentEventCount,
  recentlyActive,
  snapshotTriggerLabel,
  versionsInUse,
} from '../installations.utils'

const NOW = new Date('2026-09-12T12:00:00Z')

describe('versionsInUse', () => {
  it('prefers installations and folds the tail into "Otras"', () => {
    const items = [
      ...Array(5).fill({ version: '3.1.0' }),
      ...Array(3).fill({ version: '3.0.2' }),
      { version: '2.9.0' },
      { version: '2.8.0' },
      { version: '' },
    ]
    const result = versionsInUse(items, [], 2)
    expect(result).toEqual([
      { label: '3.1.0', value: 5 },
      { label: '3.0.2', value: 3 },
      { label: 'Otras', value: 3, isOther: true },
    ])
  })

  it('falls back to in-use licenses when there are no installations', () => {
    const result = versionsInUse([], [{ status: 2, version: '3.1.0', expired_at: '2027-01-01T00:00:00Z' }, { status: 1, version: '' }], 6, NOW.getTime())
    expect(result).toEqual([{ label: '3.1.0', value: 1 }])
  })
})

describe('liveStatus', () => {
  it('reads meta.live', () => {
    expect(liveStatus({ meta: { live: { enabled: true, running: true } } })).toBe('running')
    expect(liveStatus({ meta: { live: { enabled: true, running: false } } })).toBe('enabled')
    expect(liveStatus({ meta: { live: { enabled: false } } })).toBe('off')
    expect(liveStatus({ meta: { live: {} } })).toBeNull()
    expect(liveStatus({ meta: null })).toBeNull()
    expect(liveStatus({})).toBeNull()
  })

  it('counts adoption only among installations that report it', () => {
    const items = [
      { meta: { live: { enabled: true, running: true } } },
      { meta: { live: { enabled: true } } },
      { meta: { live: { enabled: false } } },
      { meta: { live: { enabled: false } } },
      { meta: null },
    ]
    expect(liveAdoption(items)).toEqual({ reporting: 4, running: 1, enabled: 1, off: 2 })
  })
})

describe('lastActivity', () => {
  it('prefers the last event over the snapshot', () => {
    const item = { trigger: 'flush', received_at: '2026-09-01T00:00:00Z', activity: { events: 7, last_event_at: '2026-09-10T00:00:00Z', last_event_type: 'study_ended' } }
    expect(lastActivity(item)).toEqual({ at: '2026-09-10T00:00:00Z', label: 'Estudio finalizado', source: 'event' })
    expect(recentEventCount(item)).toBe(7)
  })

  it('falls back to the snapshot trigger, including the new triggers', () => {
    expect(lastActivity({ trigger: 'live', received_at: '2026-09-01T00:00:00Z', activity: { events: 0, last_event_at: null } })).toEqual({ at: '2026-09-01T00:00:00Z', label: 'MediFrame Live', source: 'snapshot' })
    expect(lastActivity({ trigger: 'study', received_at: 'x' }).label).toBe('Estudio')
    expect(lastActivity({}).label).toBe('—')
    expect(snapshotTriggerLabel('export')).toBe('Exportación')
    expect(snapshotTriggerLabel('session')).toBe('Sesión')
    expect(snapshotTriggerLabel('weird')).toBe('weird')
    expect(recentEventCount({})).toBe(0)
  })

  it('sorts by the most recent activity and limits', () => {
    const result = recentlyActive(
      [
        { device_id: 'a', received_at: '2026-09-01T00:00:00Z' },
        { device_id: 'b', received_at: '2026-09-02T00:00:00Z', activity: { last_event_at: '2026-09-11T00:00:00Z', last_event_type: 'app_opened' } },
        { device_id: 'c', received_at: '2026-09-05T00:00:00Z' },
        { device_id: 'd', received_at: null },
      ],
      2
    )
    expect(result.map((r) => r.device_id)).toEqual(['b', 'c'])
  })
})

describe('labels and export', () => {
  const withLicense = { device_id: 'ABCDEF12-3456', license: { code: '1234567890123456', owner_name: 'Clínica Norte' } }
  const without = { device_id: 'ZZZZZZZZ-0000-1111-2222' }
  const ambiguous = {
    device_id: 'MAC-1',
    install_id: 'inst-b',
    installation_key: 'MAC-1~inst-b',
    device_installations: 2,
    license: null,
    license_ambiguous: true,
    licenses: [
      { id: 'l1', code: '1111222233334444', owner_name: 'Dra. Ana' },
      { id: 'l2', code: '5555666677778888', owner_name: 'Dr. Luis' },
    ],
  }

  it('labels installations for selects by installation key', () => {
    expect(installationOptionLabel(withLicense)).toBe('Clínica Norte · 1234-5678-9012-3456')
    expect(installationOptionLabel(without)).toBe('Sin licencia · ZZZZZZZZ-0000…')
    expect(installationOptionLabel(ambiguous)).toBe('Varias licencias · MAC-1')
    expect(installationOptions([withLicense, without, ambiguous]).map((o) => o.value)).toEqual(['ABCDEF12-3456', 'ZZZZZZZZ-0000-1111-2222', 'MAC-1~inst-b'])
  })

  it('titles an installation by its doctor, never by the Mac name', () => {
    const named = { ...withLicense, license: { ...withLicense.license, device_description: 'Mac=Model:MacBookPro18,3|ComputerName:MacBook de Luis' } }
    expect(installationLabel(named)).toBe('Clínica Norte')
    expect(installationLabel(ambiguous)).toBe('Varias licencias en este equipo')
    expect(installationLabel(without)).toBe('Sin licencia')
    expect(installationMachine(named)).toEqual({ model: 'MacBook Pro (18,3)', computerName: 'MacBook de Luis' })
    expect(installationMachine({ meta: { machine_model: 'Mac14,9' } })).toEqual({ model: 'Mac (14,9)', computerName: null })
  })

  it('filters by license state including ambiguous installations', () => {
    const items = [withLicense, without, ambiguous]
    expect(filterInstallations(items, { licencia: 'varias' })).toEqual([ambiguous])
    expect(filterInstallations(items, { licencia: 'sin' })).toEqual([without])
    expect(filterInstallations(items, { licencia: 'con' })).toEqual([withLicense])
    expect(filterInstallations(items, { q: 'luis' })).toEqual([ambiguous])
  })

  it('finds the resolved license id among the candidates and flags shared Macs', () => {
    expect(resolvedLicenseId({ license: { code: 'A' }, licenses: [{ id: 'x', code: 'B' }, { id: 'y', code: 'A' }] })).toBe('y')
    expect(resolvedLicenseId({ license: null })).toBeNull()
    expect(isSharedMac(ambiguous)).toBe(true)
    expect(isSharedMac(withLicense)).toBe(false)
  })

  it('formats the OS', () => {
    expect(osLabel({ os: 'macos', os_version: '15.2' })).toBe('macOS 15.2')
    expect(osLabel({ os: 'windows' })).toBe('Windows')
    expect(osLabel(null)).toBeNull()
  })

  it('exports the new columns without null/undefined', () => {
    const csv = installationsToCsv([
      { device_id: 'a', version: '3.4.0', trigger: 'study', patients: 1, histories: 2, users: 1, pdf: 0, received_at: '2026-09-01T00:00:00Z', created_at: '2026-08-01T00:00:00Z', meta: { live: { enabled: true, running: true }, counts: { photos: 3 } }, activity: { events: 4, last_event_at: '2026-09-02T00:00:00Z', last_event_type: 'live_started' } },
      { device_id: 'b', version: '3.0.0', trigger: 'flush', patients: 0, histories: 0, users: 0, pdf: 0, received_at: null, created_at: null, meta: null },
    ])
    const [header, first, second] = csv.replace(/^\uFEFF/, '').split(/\r?\n/)
    expect(header).toContain('LIVE')
    expect(header).toContain('EVENTOS 30 D')
    expect(header).toContain('ÚLTIMA ACTIVIDAD')
    expect(first).toContain('Encendido')
    expect(first).toContain('Live encendido')
    const shared = installationsToCsv([{ device_id: 'MAC-1', install_id: 'inst-b', device_installations: 2, version: '3.4.0', license: null, license_ambiguous: true, licenses: [{ code: 'A', owner_name: 'Dra. Ana' }, { code: 'B', owner_name: 'Dr. Luis' }] }])
    expect(shared).toContain('Varias')
    expect(shared).toContain('Dra. Ana / Dr. Luis')
    expect(`${first}\n${second}`).not.toMatch(/null|undefined|NaN/)
  })
})
