import { http, unwrap } from './http'

/**
 * Consumo del dictado por voz (solo lectura). Quién puede dictar se administra por licencia
 * en Módulos (`/licenses/:id/modules/dictation`).
 */
const BASE = '/voice-reports/admin'

/** @returns {Promise<{range: {days, start, timezone}, items: object[], stats: {total, enabled, totals}}>} */
export function listVoiceReportDevices({ days } = {}) {
  return http.get(`${BASE}/devices`, { params: { days } }).then(unwrap)
}

/** @returns {Promise<{range: object, item: object}>} */
export function getVoiceReportDevice(deviceId, { days } = {}) {
  return http.get(`${BASE}/devices/${encodeURIComponent(deviceId)}`, { params: { days } }).then(unwrap)
}

/** @returns {Promise<{device_id: string, items: object[], pagination: object}>} */
export function getVoiceReportDeviceUsage(deviceId, params = {}) {
  return http.get(`${BASE}/devices/${encodeURIComponent(deviceId)}/usage`, { params }).then(unwrap)
}
