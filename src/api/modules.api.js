import { http, unwrap } from './http'

/** Licencias en uso con sus módulos extra. @returns {Promise<{items: object[], stats: object, timezone: string, server_now: string}>} */
export function listLicenseModules() {
  return http.get('/licenses/modules').then(unwrap)
}

/**
 * Cambia un módulo de una licencia. body: { enabled:false } | { enabled:true } | { enabled:true, days } | { enabled:true, until:'YYYY-MM-DD' }.
 * @returns {Promise<{item: object}>}
 */
export function setLicenseModule(licenseId, moduleKey, body) {
  return http.patch(`/licenses/${licenseId}/modules/${moduleKey}`, body).then(unwrap)
}
