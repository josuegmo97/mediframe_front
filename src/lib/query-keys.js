/** Fábrica de query keys. Las listas no llevan filtros: se descargan completas y se filtran en cliente. */
export const qk = {
  auth: {
    session: ['auth', 'session'],
  },
  users: {
    all: ['users'],
    list: () => ['users', 'list'],
    stats: () => ['users', 'stats'],
  },
  licenses: {
    all: ['licenses'],
    list: () => ['licenses', 'list'],
    stats: () => ['licenses', 'stats'],
    detail: (id) => ['licenses', 'detail', id],
  },
  support: {
    all: ['support'],
    list: () => ['support', 'list'],
    detail: (id) => ['support', 'detail', id],
  },
  installations: {
    all: ['installations'],
    list: () => ['installations', 'list'],
    detail: (deviceId) => ['installations', 'detail', deviceId],
  },
  // Registro de actividad y resumen por días (paginados/filtrados en el servidor)
  activity: {
    all: ['activity'],
    events: (params) => ['activity', 'events', params],
    summary: (params) => ['activity', 'summary', params],
  },
  contacts: {
    all: ['contacts'],
    list: () => ['contacts', 'list'],
  },
  // Módulos extra por licencia (dictado, live): lista completa, se filtra en cliente
  modules: {
    all: ['modules'],
    list: () => ['modules', 'list'],
  },
  // Consumo del dictado: el rango de días lo calcula el servidor
  voiceReports: {
    all: ['voice-reports'],
    devices: (days) => ['voice-reports', 'devices', days],
    device: (deviceId, days) => ['voice-reports', 'device', deviceId, days],
    usage: (deviceId, params) => ['voice-reports', 'usage', deviceId, params],
  },
}
