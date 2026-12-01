import { SUPPORT_STATUS_META } from '@/lib/constants'
import { toCsv } from '@/lib/csv'
import { normalizeDeviceId } from '@/lib/device-description'
import { inUseLicensesByDevice } from '@/lib/license-resolution'
import { formatDateTime } from '@/lib/format'

const normalize = (value) => String(value ?? '').toLowerCase()

/** Filtro en cliente. estado: '' | '0' | '1'. dispositivo: texto (se normaliza como el backend). */
export function filterSupportMessages(messages, { q = '', dispositivo = '', version = '', estado = '' } = {}) {
  const query = normalize(q).trim()
  const device = normalizeDeviceId(dispositivo)
  return (messages ?? []).filter((message) => {
    if (estado !== '' && String(message.status) !== String(estado)) return false
    if (version !== '' && String(message.version) !== version) return false
    if (device && !normalizeDeviceId(message.device).includes(device)) return false
    if (!query) return true
    return normalize(message.message).includes(query) || normalize(message.device).includes(query) || normalize(message.version).includes(query) || normalize(message.license_code).includes(query.replace(/-/g, ''))
  })
}

export function distinctSupportVersions(messages) {
  return [...new Set((messages ?? []).map((m) => String(m.version ?? '').trim()).filter(Boolean))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
}

export function countPending(messages) {
  return (messages ?? []).filter((m) => Number(m.status) === 0).length
}

export function supportMessagesToCsv(messages) {
  return toCsv(messages, [
    { header: 'FECHA', accessor: (m) => formatDateTime(m.created_at) },
    { header: 'DISPOSITIVO', accessor: 'device' },
    { header: 'VERSIÓN', accessor: 'version' },
    { header: 'LICENCIA', accessor: (m) => m.license_code ?? '' },
    { header: 'ESTADO', accessor: (m) => SUPPORT_STATUS_META[m.status]?.label ?? m.status },
    { header: 'MENSAJE', accessor: 'message' },
  ])
}

/**
 * Mensajes de soporte de una licencia: los que traen su `license_code` (apps ≥ 3.4) y, de apps
 * viejas sin código, los de su equipo solo si esa es la única licencia en uso del equipo.
 * `unattributed`: mensajes viejos del mismo equipo que no se pueden atribuir (Mac compartido).
 */
export function supportMessagesForLicense(messages, license, licenses, now = Date.now()) {
  const empty = { messages: [], unattributed: 0 }
  if (!license?.code) return empty
  const device = normalizeDeviceId(license.device)
  const deviceLicenses = device ? inUseLicensesByDevice(licenses, now).get(device) ?? [] : []
  const soleLicense = deviceLicenses.length === 1 && deviceLicenses[0].code === license.code
  const own = []
  let unattributed = 0
  for (const message of messages ?? []) {
    if (message.license_code) {
      if (message.license_code === license.code) own.push(message)
      continue
    }
    if (!device || normalizeDeviceId(message.device) !== device) continue
    if (soleLicense) own.push(message)
    else unattributed += 1
  }
  return { messages: own, unattributed }
}
