import { http, unwrap } from './http'

// Instalaciones de la app de escritorio (snapshot por dispositivo). El recurso del backend se llama `/usage`.

/** @returns {Promise<{items: object[], stats: {total:number, withLicense:number, withoutLicense:number, liveEnabled:number, liveRunning:number, activeLast30d:number, totals: object}}>} */
export function listInstallations() {
  return http.get('/usage').then(unwrap)
}

/** @returns {Promise<{item: object, activity_by_type: Record<string, number>, users: object[]}>} */
export function getInstallation(deviceId) {
  return http.get(`/usage/${encodeURIComponent(deviceId)}`).then(unwrap)
}
