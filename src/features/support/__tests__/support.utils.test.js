import { describe, expect, it } from 'vitest'
import { supportMessagesForLicense } from '../support.utils'

const NOW = new Date('2026-12-01T00:00:00Z').getTime()
const FUTURE = '2027-06-01T00:00:00Z'
const ana = { code: 'A1', device: 'MAC-1', status: 2, expired_at: FUTURE }
const luis = { code: 'L1', device: 'MAC-1', status: 2, expired_at: FUTURE }
const solo = { code: 'S1', device: 'MAC-2', status: 2, expired_at: FUTURE }
const LICENSES = [ana, luis, solo]
const MESSAGES = [
  { _id: '1', device: 'MAC-1', license_code: 'A1' },
  { _id: '2', device: 'MAC-1', license_code: 'L1' },
  { _id: '3', device: 'MAC-1', license_code: null },
  { _id: '4', device: 'MAC-2', license_code: null },
  { _id: '5', device: 'MAC-2', license_code: 'S1' },
]

describe('supportMessagesForLicense', () => {
  it('attributes by license code and never by a shared device', () => {
    expect(supportMessagesForLicense(MESSAGES, ana, LICENSES, NOW)).toEqual({ messages: [MESSAGES[0]], unattributed: 1 })
  })

  it('includes old messages of the device when it is the only license in use there', () => {
    expect(supportMessagesForLicense(MESSAGES, solo, LICENSES, NOW).messages.map((m) => m._id)).toEqual(['4', '5'])
  })

  it('handles missing data', () => {
    expect(supportMessagesForLicense(null, null, null)).toEqual({ messages: [], unattributed: 0 })
  })
})
