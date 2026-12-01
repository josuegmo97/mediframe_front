/**
 * Resolución del médico (licencia) de una instalación, un mensaje de soporte o un dispositivo.
 *
 * Varias cuentas de macOS del mismo Mac comparten `device_id`, así que "la licencia del equipo"
 * no existe: un equipo puede tener varias licencias en uso de médicos distintos. Regla: nunca
 * se elige una al azar; si hay varias candidatas se dice "Varias licencias en este equipo".
 */
import { LICENSE_STATUS } from './constants'
import { normalizeDeviceId } from './device-description'
import { effectiveLicenseStatus, formatLicenseCode } from './license-code'
import { installationKeyOf } from './installation-key'

export const AMBIGUOUS_LICENSE_LABEL = 'Varias licencias en este equipo'
export const NO_LICENSE_LABEL = 'Sin licencia'

const text = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null)

/** Nombre del médico de una licencia, o null. */
export function ownerName(license) {
  return text(license?.owner_name)
}

/** Nombre o, si no lo tiene, el código formateado. */
export function licenseDisplayName(license) {
  if (!license) return null
  return ownerName(license) ?? (license.code ? formatLicenseCode(license.code) : null)
}

/** true si el backend (o la resolución local) no pudo decidir entre varias licencias. */
export function isLicenseAmbiguous(entity) {
  return Boolean(entity?.license_ambiguous) && !entity?.license
}

/**
 * Etiqueta del médico de una entidad con `{ license, licenses, license_ambiguous }`:
 * nombre del médico | "Varias licencias en este equipo" | "Sin licencia".
 */
export function doctorLabel(entity) {
  if (isLicenseAmbiguous(entity)) return AMBIGUOUS_LICENSE_LABEL
  if (entity?.license) return ownerName(entity.license) ?? 'Sin nombre'
  return NO_LICENSE_LABEL
}

/** Nombres (o códigos) de las licencias candidatas, sin repetir. */
export function candidateNames(entity) {
  const names = (entity?.licenses ?? []).map(licenseDisplayName).filter(Boolean)
  return [...new Set(names)]
}

// --- Por dispositivo (solo como último recurso) -------------------------------------------

/** Licencias en uso agrupadas por dispositivo normalizado. */
export function inUseLicensesByDevice(licenses, now = Date.now()) {
  const map = new Map()
  for (const license of licenses ?? []) {
    const device = normalizeDeviceId(license?.device)
    if (!device || effectiveLicenseStatus(license, now) !== LICENSE_STATUS.IN_USE) continue
    if (!map.has(device)) map.set(device, [])
    map.get(device).push(license)
  }
  return map
}

/** { license, licenses, license_ambiguous } de un dispositivo: solo resuelve si hay exactamente una en uso. */
export function resolveDeviceLicense(deviceId, byDevice) {
  const candidates = byDevice?.get(normalizeDeviceId(deviceId)) ?? []
  if (candidates.length === 1) return { license: candidates[0], licenses: candidates, license_ambiguous: false, source: 'device' }
  if (candidates.length > 1) return { license: null, licenses: candidates, license_ambiguous: true, source: 'device' }
  return { license: null, licenses: [], license_ambiguous: false, source: null }
}

/**
 * Médico de un mensaje de soporte: primero por `license_code` (apps ≥ 3.4); si no, por el
 * dispositivo solo cuando ese equipo tiene exactamente una licencia en uso.
 */
export function resolveSupportLicense(message, licenses, now = Date.now(), byDevice = null) {
  const code = text(message?.license_code)
  if (code) {
    const license = (licenses ?? []).find((item) => item.code === code) ?? null
    if (license) return { license, licenses: [license], license_ambiguous: false, source: 'code' }
  }
  return resolveDeviceLicense(message?.device, byDevice ?? inUseLicensesByDevice(licenses, now))
}

/**
 * Instalación donde vive una licencia (para la tarjeta "Uso de la app" del detalle):
 * 1. la que el backend resolvió con esa licencia; 2. la del `install_id` de la licencia;
 * 3. una que la tenga como candidata sin ambigüedad; 4. por dispositivo, solo si el equipo
 * tiene una única instalación. Si no, `ambiguous` con las instalaciones del equipo.
 * @returns {{ installation: object|null, ambiguous: boolean, candidates: object[] }}
 */
export function resolveLicenseInstallation(license, installations) {
  const items = installations ?? []
  const none = { installation: null, ambiguous: false, candidates: [] }
  if (!license) return none
  const newest = (list) => [...list].sort((a, b) => new Date(b.received_at ?? 0) - new Date(a.received_at ?? 0))[0]

  const byResolved = items.filter((item) => item.license?.code && item.license.code === license.code)
  if (byResolved.length) return { installation: newest(byResolved), ambiguous: false, candidates: byResolved }

  if (license.install_id) {
    const byInstall = items.filter((item) => item.install_id && item.install_id === license.install_id)
    if (byInstall.length) return { installation: newest(byInstall), ambiguous: false, candidates: byInstall }
  }

  const byCandidate = items.filter((item) => !item.license_ambiguous && (item.licenses ?? []).some((l) => l?.code === license.code))
  if (byCandidate.length === 1) return { installation: byCandidate[0], ambiguous: false, candidates: byCandidate }

  const device = normalizeDeviceId(license.device)
  if (!device) return none
  const sameDevice = items.filter((item) => normalizeDeviceId(item.device_id) === device)
  if (sameDevice.length === 1) return { installation: sameDevice[0], ambiguous: false, candidates: sameDevice }
  if (sameDevice.length > 1) return { installation: null, ambiguous: true, candidates: sameDevice.sort((a, b) => installationKeyOf(a).localeCompare(installationKeyOf(b))) }
  return none
}
