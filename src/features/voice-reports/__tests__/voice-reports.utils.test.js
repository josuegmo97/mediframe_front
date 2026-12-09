import { describe, expect, it } from 'vitest'
import { filterVoiceReportDevices, modulesPath, normalizeVoiceItem, parseRangeDays, voiceReportDevicesToCsv } from '../voice-reports.utils'

const doctor = (code, name, module = { enabled: true, trial: false }) => ({ _id: code, code, owner_name: name, module })

const single = { device_id: 'DEV-1', enabled: true, license: doctor('AAAA1111BBBB2222', 'Dra. Pérez'), licenses: [doctor('AAAA1111BBBB2222', 'Dra. Pérez')], license_ambiguous: false, usage: { success: 3, cost_usd: 0.01 } }
const shared = {
  device_id: 'DEV-2',
  enabled: false,
  license: doctor('CCCC3333DDDD4444', 'Dr. Gómez'),
  licenses: [doctor('CCCC3333DDDD4444', 'Dr. Gómez'), doctor('EEEE5555FFFF6666', 'Dr. Ruiz', { enabled: false })],
  license_ambiguous: true,
  usage: { success: 1 },
}

describe('voice reports utils', () => {
  it('never picks a license on a shared Mac', () => {
    expect(normalizeVoiceItem(shared).license).toBeNull()
    expect(normalizeVoiceItem(single).license.code).toBe('AAAA1111BBBB2222')
  })

  it('accepts only the 7/30/90 ranges', () => {
    expect(parseRangeDays('7')).toBe(7)
    expect(parseRangeDays('90')).toBe(90)
    expect(parseRangeDays('12')).toBe(30)
    expect(parseRangeDays(null)).toBe(30)
  })

  it('filters by any candidate doctor and by module', () => {
    const items = [single, normalizeVoiceItem(shared)]
    expect(filterVoiceReportDevices(items, { q: 'ruiz' }).map((i) => i.device_id)).toEqual(['DEV-2'])
    expect(filterVoiceReportDevices(items, { habilitado: 'si' }).map((i) => i.device_id)).toEqual(['DEV-1'])
    expect(filterVoiceReportDevices(items, { habilitado: 'no' }).map((i) => i.device_id)).toEqual(['DEV-2'])
  })

  it('links to Módulos by license code, or by device when shared', () => {
    expect(modulesPath(single)).toBe('/modulos?q=AAAA1111BBBB2222')
    expect(modulesPath(normalizeVoiceItem(shared))).toBe('/modulos?q=DEV-2')
  })

  it('exports usage without quota columns', () => {
    const csv = voiceReportDevicesToCsv([single])
    expect(csv).toContain('MÓDULO')
    expect(csv).toContain('Permanente')
    expect(csv).not.toMatch(/LÍMITE|BLOQUEADO|null|undefined/)
  })
})
