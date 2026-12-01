/**
 * Clave de una instalación de MediFrame (backend: docs/USAGE_ACTIVITY.md § 0).
 * Varias cuentas del sistema operativo del mismo Mac comparten `device_id` (hardware);
 * cada cuenta tiene su `install_id`. Clave = `device_id` (apps viejas) o `device_id~install_id`.
 */
import { normalizeDeviceId } from './device-description'

export const INSTALLATION_KEY_SEPARATOR = '~'

export function buildInstallationKey(deviceId, installId) {
  const device = normalizeDeviceId(deviceId)
  if (!device) return ''
  const install = String(installId ?? '').trim()
  return install ? `${device}${INSTALLATION_KEY_SEPARATOR}${install}` : device
}

/** Clave de un item de la API (usa `installation_key` si viene). */
export function installationKeyOf(item) {
  if (!item) return ''
  if (typeof item.installation_key === 'string' && item.installation_key.trim()) return item.installation_key.trim()
  return buildInstallationKey(item.device_id, item.install_id)
}

/** 'DEV~uuid' → { deviceId: 'DEV', installId: 'uuid' }; 'DEV' → { deviceId: 'DEV', installId: null }. */
export function parseInstallationKey(raw) {
  const text = String(raw ?? '').trim()
  const index = text.indexOf(INSTALLATION_KEY_SEPARATOR)
  if (index < 0) return { deviceId: normalizeDeviceId(text), installId: null }
  const installId = text.slice(index + 1).trim()
  return { deviceId: normalizeDeviceId(text.slice(0, index)), installId: installId || null }
}

/** Normaliza una clave venida de la URL (mismo criterio que el backend para el device_id). */
export function normalizeInstallationKey(raw) {
  const { deviceId, installId } = parseInstallationKey(raw)
  return buildInstallationKey(deviceId, installId)
}

/** Segmento de URL con el `~` codificado (%7E) para que no se pierda al copiar enlaces. */
export function encodeInstallationKey(key) {
  return encodeURIComponent(String(key ?? '')).replace(/~/g, '%7E')
}

/** Ruta del detalle de una instalación a partir de su clave o de un item. */
export function installationPath(keyOrItem) {
  const key = typeof keyOrItem === 'string' ? keyOrItem : installationKeyOf(keyOrItem)
  return `/instalaciones/${encodeInstallationKey(key)}`
}
