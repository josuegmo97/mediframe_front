import { deviceLabel } from '@/lib/device-description'
import { EMPTY } from '@/lib/format'
import { licenseCodeMatches } from '@/lib/license-code'

/**
 * Módulos extra por licencia. Todas las fechas se muestran y calculan en hora de Venezuela
 * (America/Caracas), igual que el backend: un período vence al final del día indicado.
 */
export const VENEZUELA_TZ = 'America/Caracas'
export const ENDING_SOON_DAYS = 3

export const MODULES = [
  { key: 'dictation', label: 'Dictado por voz', short: 'Dictado' },
  { key: 'live', label: 'Live', short: 'Live' },
  { key: 'music', label: 'Música', short: 'Música' },
]

export const MODULE_LABEL = Object.fromEntries(MODULES.map((m) => [m.key, m.label]))

/** Opciones del diálogo de cambio, en orden. */
export const MODULE_CHOICES = [
  { value: 'off', label: 'Apagado' },
  { value: 'permanent', label: 'Permanente' },
  { value: 'd15', label: '15 días', days: 15 },
  { value: 'd30', label: '30 días', days: 30 },
  { value: 'until', label: 'Hasta fecha' },
]

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

const caracasParts = (value) => {
  const date = value instanceof Date ? value : new Date(value)
  if (value == null || value === '' || Number.isNaN(date.getTime())) return null
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: VENEZUELA_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date)
  const get = (type) => parts.find((p) => p.type === type)?.value
  return { year: get('year'), month: get('month'), day: get('day') }
}

/** Fecha de calendario (YYYY-MM-DD) de un instante en Caracas. */
export function caracasDay(value) {
  const parts = caracasParts(value)
  return parts ? `${parts.year}-${parts.month}-${parts.day}` : null
}

/** Hoy en Caracas (YYYY-MM-DD), sin importar la zona horaria del navegador. */
export function todayInCaracas(now = new Date()) {
  return caracasDay(now)
}

/** Suma días a una fecha de calendario YYYY-MM-DD. */
export function addDays(isoDay, days) {
  if (!ISO_DAY.test(isoDay ?? '')) return null
  const [y, m, d] = isoDay.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d + days))
  return date.toISOString().slice(0, 10)
}

/** "23 dic 2026" a partir de una fecha de calendario YYYY-MM-DD. */
export function formatDay(isoDay) {
  if (!ISO_DAY.test(isoDay ?? '')) return EMPTY
  const [y, m, d] = isoDay.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

/** Fecha de un instante en hora de Venezuela: "23 dic 2026". */
export function formatCaracasDate(value) {
  const day = caracasDay(value)
  return day ? formatDay(day) : EMPTY
}

/**
 * Estado visible de un módulo (state = `modules[key]` del backend).
 * @returns {{ key: 'off'|'permanent'|'trial'|'expired', label: string, tone: string, endingSoon: boolean }}
 */
export function moduleStatus(state) {
  if (state?.expired) return { key: 'expired', label: 'Vencido', tone: 'danger', endingSoon: false }
  if (!state?.enabled) return { key: 'off', label: 'Apagado', tone: 'neutral', endingSoon: false }
  if (!state.trial) return { key: 'permanent', label: 'Permanente', tone: 'success', endingSoon: false }
  const days = Number.isFinite(state.days_left) ? state.days_left : null
  const endingSoon = days != null && days <= ENDING_SOON_DAYS
  const rest = days == null ? '' : days === 0 ? ' · último día' : ` · ${days} ${days === 1 ? 'día' : 'días'}`
  return { key: 'trial', label: `Prueba${rest}`, tone: endingSoon ? 'warning' : 'info', endingSoon }
}

/** Texto secundario del estado: vencimiento o fecha en que venció (hora de Venezuela). */
export function moduleStatusDetail(state) {
  if (state?.expired && state.expires_at) return `Venció el ${formatCaracasDate(state.expires_at)}`
  if (state?.enabled && state.trial && state.expires_at) return `Vence el ${formatCaracasDate(state.expires_at)}`
  return null
}

/** Opción del diálogo que corresponde al estado actual. */
export function initialChoice(state) {
  const status = moduleStatus(state)
  if (status.key === 'permanent') return { choice: 'permanent', until: '' }
  if (status.key === 'trial') return { choice: 'until', until: caracasDay(state.expires_at) ?? '' }
  return { choice: 'off', until: '' }
}

/** Cuerpo del PATCH /licenses/:id/modules/:module para la opción elegida. */
export function choiceToBody(choice, until) {
  if (choice === 'off') return { enabled: false }
  if (choice === 'permanent') return { enabled: true }
  if (choice === 'until') return { enabled: true, until }
  const preset = MODULE_CHOICES.find((c) => c.value === choice)
  return preset?.days ? { enabled: true, days: preset.days } : null
}

/** Último día (YYYY-MM-DD, Caracas) que quedaría visible con la opción elegida; null si no vence. */
export function choiceLastDay(choice, until, now = new Date()) {
  if (choice === 'until') return ISO_DAY.test(until ?? '') ? until : null
  const preset = MODULE_CHOICES.find((c) => c.value === choice)
  return preset?.days ? addDays(todayInCaracas(now), preset.days) : null
}

/** Valida la fecha "hasta": obligatoria y desde hoy (Caracas). Devuelve el mensaje de error o null. */
export function validateUntil(until, now = new Date()) {
  if (!ISO_DAY.test(until ?? '')) return 'Elige una fecha'
  if (until < todayInCaracas(now)) return 'La fecha no puede ser anterior a hoy'
  return null
}

const normalize = (value) => String(value ?? '').toLowerCase()

const anyModule = (item, predicate) => MODULES.some(({ key }) => predicate(item.modules?.[key] ?? null))

/** filtro: '' | 'con' (algún módulo activo) | 'por-vencer' | 'vencidos'. */
export function filterModuleItems(items, { q = '', filtro = '' } = {}) {
  const query = normalize(q).trim()
  return (items ?? []).filter((item) => {
    if (filtro === 'con' && !anyModule(item, (s) => s?.enabled)) return false
    if (filtro === 'por-vencer' && !anyModule(item, (s) => moduleStatus(s).endingSoon)) return false
    if (filtro === 'vencidos' && !anyModule(item, (s) => s?.expired)) return false
    if (!query) return true
    return (
      normalize(item.owner_name).includes(query) ||
      normalize(item.owner_email).includes(query) ||
      licenseCodeMatches(item.code, query) ||
      normalize(item.device).includes(query) ||
      normalize(deviceLabel(item.device_description, '')).includes(query)
    )
  })
}

/** Contadores por módulo (se recalculan en cliente para reflejar los cambios al instante). */
export function computeModuleStats(items) {
  const list = items ?? []
  return Object.fromEntries(
    MODULES.map(({ key }) => {
      const states = list.map((item) => item.modules?.[key] ?? null)
      return [
        key,
        {
          active: states.filter((s) => s?.enabled).length,
          permanent: states.filter((s) => s?.enabled && !s.trial).length,
          trial: states.filter((s) => s?.enabled && s.trial).length,
          ending_soon: states.filter((s) => moduleStatus(s).endingSoon).length,
          expired: states.filter((s) => s?.expired).length,
        },
      ]
    })
  )
}
