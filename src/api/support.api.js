import { http, unwrap } from './http'

// Mensajes de soporte que envía la app. El recurso del backend se llama `/atc`.

/** @returns {Promise<{messages: object[], total: number}>} */
export function listSupportMessages() {
  return http.get('/atc').then(unwrap)
}

/** @returns {Promise<{atc: object}>} */
export function getSupportMessage(id) {
  return http.get(`/atc/${id}`).then(unwrap)
}

/** status: 0 pendiente | 1 atendido (número JSON). */
export function updateSupportStatus(id, status) {
  return http.patch(`/atc/${id}`, { status: Number(status) }).then(unwrap)
}
