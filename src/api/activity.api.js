import { http, unwrap } from './http'

// Registro de actividad que envía la app (un documento por evento).

/**
 * params: { installation (clave de instalación) | device_id (todo el equipo), type: 'a,b', user_ref, from, to, page, limit (≤100) }
 * @returns {Promise<{items: object[], pagination: {page:number, limit:number, total:number, totalPages:number}}>}
 */
export function listActivityEvents(params = {}) {
  return http.get('/usage/events', { params }).then(unwrap)
}

/**
 * params: { days (1..180), installation | device_id, user_ref }
 * @returns {Promise<{days:number, from:string, total:number, totals_by_type: object, active_devices:number, series: object[], top_devices: object[]}>}
 */
export function getActivitySummary(params = {}) {
  return http.get('/usage/activity', { params }).then(unwrap)
}
