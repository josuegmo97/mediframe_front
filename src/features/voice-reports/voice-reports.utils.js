import { toCsv } from '@/lib/csv'
import { deviceLabel } from '@/lib/device-description'
import { formatDateTime, shortId } from '@/lib/format'
import { licenseCodeMatches } from '@/lib/license-code'
import { candidateNames, isLicenseAmbiguous, ownerName } from '@/lib/license-resolution'
import { moduleStatus } from '@/features/modules/modules.utils'

export const RANGE_OPTIONS = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
]
export const DEFAULT_RANGE_DAYS = 30

/** Rango válido (7/30/90) a partir del valor de la URL. */
export function parseRangeDays(value) {
  const days = Number(value)
  return RANGE_OPTIONS.some((option) => Number(option.value) === days) ? days : DEFAULT_RANGE_DAYS
}

/**
 * El backend pone la primera licencia en `license` aunque el Mac tenga varias (license_ambiguous);
 * el panel nunca elige una: con varias, `license` queda en null y se listan las candidatas.
 */
export function normalizeVoiceItem(item) {
  if (!item) return item
  return item.license_ambiguous ? { ...item, license: null } : item
}

/** Normaliza la respuesta de la lista. */
export function normalizeVoiceList(data) {
  return data ? { ...data, items: (data.items ?? []).map(normalizeVoiceItem) } : data
}

const normalize = (value) => String(value ?? '').toLowerCase()

/** Filtro en cliente. habilitado: '' | 'si' | 'no' (módulo de dictado vigente en alguna licencia del equipo). */
export function filterVoiceReportDevices(items, { q = '', habilitado = '' } = {}) {
  const query = normalize(q).trim()
  return (items ?? []).filter((item) => {
    if (habilitado === 'si' && !item.enabled) return false
    if (habilitado === 'no' && item.enabled) return false
    if (!query) return true
    return (
      normalize(item.device_id).includes(query) ||
      (item.licenses ?? []).some(
        (license) =>
          licenseCodeMatches(license.code, query) ||
          normalize(license.owner_name).includes(query) ||
          normalize(license.owner_email).includes(query) ||
          normalize(deviceLabel(license.device_description, '')).includes(query)
      )
    )
  })
}

/** Etiqueta legible del Mac: modelo · nombre del equipo, o el id acortado. */
export function voiceDeviceLabel(item) {
  const description = (item?.license ?? item?.licenses?.[0])?.device_description
  return deviceLabel(description, null) ?? shortId(item?.device_id, 13)
}

/** Licencia a la que se enlaza "Gestionar módulo": la única del equipo, o null si hay varias / ninguna. */
export function moduleLicense(item) {
  if (!item || isLicenseAmbiguous(item)) return null
  return item.license ?? null
}

/** Ruta a Módulos filtrada por la licencia del equipo (código) o, con varias, por el equipo. */
export function modulesPath(item) {
  const license = moduleLicense(item)
  if (license?.code) return `/modulos?q=${encodeURIComponent(license.code)}`
  return item?.device_id ? `/modulos?q=${encodeURIComponent(item.device_id)}` : '/modulos'
}

export function voiceReportDevicesToCsv(items) {
  return toCsv(items, [
    { header: 'DISPOSITIVO', accessor: 'device_id' },
    { header: 'EQUIPO', accessor: (i) => deviceLabel((i.license ?? i.licenses?.[0])?.device_description, '') },
    { header: 'LICENCIA', accessor: (i) => (isLicenseAmbiguous(i) ? 'Varias' : i.license?.code ?? '') },
    { header: 'MÉDICO', accessor: (i) => (isLicenseAmbiguous(i) ? candidateNames(i).join(' / ') : ownerName(i.license) ?? '') },
    { header: 'MÓDULO', accessor: (i) => (isLicenseAmbiguous(i) ? (i.enabled ? 'Activo' : 'Apagado') : moduleStatus(i.license?.module).label) },
    { header: 'DICTADOS', accessor: (i) => i.usage?.success ?? 0 },
    { header: 'ERRORES', accessor: (i) => i.usage?.errors ?? 0 },
    { header: 'COSTO USD', accessor: (i) => i.usage?.cost_usd ?? 0 },
    { header: 'SEGUNDOS', accessor: (i) => i.usage?.transcription_seconds ?? 0 },
    { header: 'SESIONES', accessor: (i) => i.usage?.sessions ?? 0 },
    { header: 'ACEPTADOS', accessor: (i) => i.usage?.accepted ?? 0 },
    { header: 'DESCARTADOS', accessor: (i) => i.usage?.discarded ?? 0 },
    { header: 'USUARIOS', accessor: (i) => i.usage?.distinct_users ?? 0 },
    { header: 'ÚLTIMO USO', accessor: (i) => formatDateTime(i.usage?.last_used_at) },
  ])
}
