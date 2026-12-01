import { endOfDay, format, isValid, parseISO, startOfDay } from 'date-fns'
import { es } from 'date-fns/locale'
import { ACTIVITY_CATEGORIES, ACTIVITY_EVENT_TYPES, eventMeta, eventTypesOf, totalsByCategory } from './activity-events'

/** Rangos del resumen de actividad (días). */
export const ACTIVITY_RANGES = [
  { value: '7', label: '7 días' },
  { value: '30', label: '30 días' },
  { value: '90', label: '90 días' },
]
export const DEFAULT_ACTIVITY_RANGE = '30'

/** Rango válido del selector o el predeterminado. */
export function normalizeRange(value) {
  return ACTIVITY_RANGES.some((range) => range.value === String(value)) ? String(value) : DEFAULT_ACTIVITY_RANGE
}

// --- Usuarios de la app (titulares y sub-usuarios anónimos) ----------------------------

export const APP_USER_KIND_LABEL = { owner: 'Titular', sub: 'Sub-usuario' }

/**
 * Etiquetas "Titular 1", "Sub-usuario 2"… según el orden de `users` (GET /usage/:deviceId).
 * Los usuarios sin tipo conocido se numeran como "Usuario N".
 * @returns {Map<string, { label: string, kind: string|null, parentLabel: string|null }>}
 */
export function appUserLabels(users) {
  const counters = {}
  const labels = new Map()
  for (const user of users ?? []) {
    if (!user?.ref || labels.has(user.ref)) continue
    const base = APP_USER_KIND_LABEL[user.kind] ?? 'Usuario'
    counters[base] = (counters[base] ?? 0) + 1
    labels.set(user.ref, { label: `${base} ${counters[base]}`, kind: user.kind ?? null, parentLabel: null })
  }
  // Segundo paso: el titular de cada sub-usuario ya tiene etiqueta
  for (const user of users ?? []) {
    const entry = labels.get(user?.ref)
    if (entry && user.parent_ref) entry.parentLabel = labels.get(user.parent_ref)?.label ?? null
  }
  return labels
}

/** Etiqueta de un usuario en un evento: numerada si hay `labels`, si no "Titular"/"Sub-usuario", o "—". */
export function appUserLabel(ref, kind, labels) {
  const known = ref ? labels?.get(ref)?.label : null
  if (known) return known
  if (APP_USER_KIND_LABEL[kind]) return APP_USER_KIND_LABEL[kind]
  return ref ? 'Usuario' : '—'
}

// --- Filtros del registro ------------------------------------------------------------

/** Valor del select de evento: 'c:<categoría>' o 't:<tipo>' ('' = todos). */
export function eventFilterValue({ categoria = '', tipo = '' } = {}) {
  if (tipo) return `t:${tipo}`
  if (categoria) return `c:${categoria}`
  return ''
}

/** Inverso de eventFilterValue → { categoria, tipo } para la URL. */
export function parseEventFilterValue(value) {
  const text = String(value ?? '')
  if (text.startsWith('t:')) return { categoria: '', tipo: text.slice(2) }
  if (text.startsWith('c:')) return { categoria: text.slice(2), tipo: '' }
  return { categoria: '', tipo: '' }
}

/** Parámetro `type` del backend ('a,b') según la categoría o el tipo elegido; undefined = todos. */
export function typesParam({ categoria = '', tipo = '' } = {}) {
  if (tipo) return tipo
  if (categoria) {
    const types = eventTypesOf(categoria)
    return types.length ? types.join(',') : undefined
  }
  return undefined
}

const parseDay = (value) => {
  if (!value) return null
  const date = parseISO(String(value))
  return isValid(date) ? date : null
}

/** 'YYYY-MM-DD' (desde/hasta, hora local) → { from, to } en ISO, inclusivos; omite los inválidos. */
export function dateRangeParams(desde, hasta) {
  const params = {}
  const from = parseDay(desde)
  const to = parseDay(hasta)
  if (from) params.from = startOfDay(from).toISOString()
  if (to) params.to = endOfDay(to).toISOString()
  return params
}

/** Parámetros de GET /usage/events a partir de los filtros de la URL. */
export function activityEventParams({ categoria = '', tipo = '', instalacion = '', usuario = '', desde = '', hasta = '', pagina = '1', por = '20' } = {}) {
  const params = { page: Math.max(1, Number(pagina) || 1), limit: Math.min(100, Math.max(1, Number(por) || 20)) }
  const type = typesParam({ categoria, tipo })
  if (type) params.type = type
  // `instalacion` es la clave de instalación (device_id o device_id~install_id), no el equipo
  if (instalacion) params.installation = instalacion
  if (usuario) params.user_ref = usuario
  return { ...params, ...dateRangeParams(desde, hasta) }
}

// --- Resumen por días ----------------------------------------------------------------

/** Serie del backend → filas del gráfico apilado: { date, label, total, sesiones, estudios, … }. */
export function seriesByCategory(series) {
  return (series ?? []).map((day) => {
    const date = parseDay(day.date)
    return {
      date: day.date,
      label: date ? format(date, 'd MMM', { locale: es }) : String(day.date ?? ''),
      total: Number(day.total) || 0,
      ...totalsByCategory(day.by_type),
    }
  })
}

/** Cifras de los tiles del resumen a partir de `totals_by_type`. */
export function activityHighlights(summary) {
  const byType = summary?.totals_by_type ?? {}
  const n = (type) => Number(byType[type]) || 0
  const byCategory = totalsByCategory(byType)
  return {
    total: Number(summary?.total) || 0,
    activeDevices: Number(summary?.active_devices) || 0,
    studiesEnded: n('study_ended'),
    documentsExported: n('document_exported'),
    studiesExported: n('study_exported'),
    liveEvents: byCategory.live,
  }
}

/** Filas "tipo → conteo" ordenadas de mayor a menor, con su categoría, para listas de actividad. */
export function activityByTypeRows(byType) {
  return Object.entries(byType ?? {})
    .map(([type, count]) => ({ type, count: Number(count) || 0, ...eventMeta(type) }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'es'))
}

/** Opciones del select de evento agrupadas por categoría (para <optgroup>). */
export function eventFilterGroups() {
  return ACTIVITY_CATEGORIES.map((category) => ({
    ...category,
    types: Object.entries(ACTIVITY_EVENT_TYPES)
      .filter(([, meta]) => meta.category === category.key)
      .map(([type, meta]) => ({ type, label: meta.label })),
  }))
}

/** Resumen breve de la actividad de un usuario (by_type): "3 sesiones · 5 estudios · 2 documentos". */
export function userActivitySummary(byType) {
  const n = (type) => Number(byType?.[type]) || 0
  const parts = [
    [n('session_started'), 'sesión', 'sesiones'],
    [n('study_ended'), 'estudio', 'estudios'],
    [n('document_exported'), 'documento', 'documentos'],
  ]
    .filter(([value]) => value > 0)
    .map(([value, singular, plural]) => `${value} ${value === 1 ? singular : plural}`)
  return parts.join(' · ')
}
