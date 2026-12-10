import { describe, expect, it } from 'vitest'
import {
  addDays,
  caracasDay,
  choiceLastDay,
  choiceToBody,
  activeModules,
  computeModuleStats,
  filterModuleItems,
  MODULES,
  scopeSummary,
  searchModules,
  sortByModuleStatus,
  statusFilterOptions,
  formatCaracasDate,
  initialChoice,
  moduleStatus,
  moduleStatusDetail,
  todayInCaracas,
  validateUntil,
} from '../modules.utils'

// 2026-12-08 03:30 UTC = 2026-12-07 23:30 en Caracas (UTC-4)
const LATE_NIGHT = new Date('2026-12-08T03:30:00.000Z')

const trial = (days, expires = '2026-12-23T03:59:59.999Z') => ({ enabled: true, granted: true, expired: false, trial: true, expires_at: expires, days_left: days })
const permanent = { enabled: true, granted: true, expired: false, trial: false, expires_at: null, days_left: null }
const expired = { enabled: false, granted: true, expired: true, trial: true, expires_at: '2026-12-01T03:59:59.999Z', days_left: null }
const off = { enabled: false, granted: false, expired: false, trial: false, expires_at: null, days_left: null }

describe('Venezuela dates', () => {
  it('uses the calendar day in Caracas, not UTC or the browser', () => {
    expect(caracasDay(LATE_NIGHT)).toBe('2026-12-07')
    expect(todayInCaracas(LATE_NIGHT)).toBe('2026-12-07')
    // fin del día 22 dic en Caracas = 23 dic 03:59 UTC
    expect(formatCaracasDate('2026-12-23T03:59:59.999Z')).toBe('22 dic 2026')
  })

  it('adds calendar days', () => {
    expect(addDays('2026-12-07', 15)).toBe('2026-12-22')
    expect(addDays('2026-12-25', 30)).toBe('2027-01-24')
    expect(addDays('no', 1)).toBeNull()
  })

  it('never renders null/undefined', () => {
    expect(formatCaracasDate(null)).toBe('—')
    expect(formatCaracasDate(undefined)).toBe('—')
  })
})

describe('moduleStatus', () => {
  it('labels every state', () => {
    expect(moduleStatus(off)).toMatchObject({ key: 'off', label: 'Apagado', tone: 'neutral' })
    expect(moduleStatus(null)).toMatchObject({ key: 'off' })
    expect(moduleStatus(permanent)).toMatchObject({ key: 'permanent', label: 'Permanente', tone: 'success' })
    expect(moduleStatus(trial(15))).toMatchObject({ key: 'trial', label: 'Prueba · 15 días', tone: 'info', endingSoon: false })
    expect(moduleStatus(trial(1))).toMatchObject({ label: 'Prueba · 1 día', tone: 'warning', endingSoon: true })
    expect(moduleStatus(trial(0))).toMatchObject({ label: 'Prueba · último día', endingSoon: true })
    expect(moduleStatus(expired)).toMatchObject({ key: 'expired', label: 'Vencido', tone: 'danger' })
  })

  it('details the end date in Caracas', () => {
    expect(moduleStatusDetail(trial(15))).toBe('Vence el 22 dic 2026')
    expect(moduleStatusDetail(expired)).toBe('Venció el 30 nov 2026')
    expect(moduleStatusDetail(permanent)).toBeNull()
    expect(moduleStatusDetail(off)).toBeNull()
  })
})

describe('dialog choices', () => {
  it('starts from the current state', () => {
    expect(initialChoice(off)).toEqual({ choice: 'off', until: '' })
    expect(initialChoice(permanent)).toEqual({ choice: 'permanent', until: '' })
    expect(initialChoice(trial(15))).toEqual({ choice: 'until', until: '2026-12-22' })
    expect(initialChoice(expired)).toEqual({ choice: 'off', until: '' })
  })

  it('builds the PATCH body', () => {
    expect(choiceToBody('off')).toEqual({ enabled: false })
    expect(choiceToBody('permanent')).toEqual({ enabled: true })
    expect(choiceToBody('d15')).toEqual({ enabled: true, days: 15 })
    expect(choiceToBody('d30')).toEqual({ enabled: true, days: 30 })
    expect(choiceToBody('until', '2027-01-31')).toEqual({ enabled: true, until: '2027-01-31' })
  })

  it('previews the last visible day (Caracas)', () => {
    expect(choiceLastDay('d15', '', LATE_NIGHT)).toBe('2026-12-22')
    expect(choiceLastDay('until', '2027-01-31', LATE_NIGHT)).toBe('2027-01-31')
    expect(choiceLastDay('permanent', '', LATE_NIGHT)).toBeNull()
  })

  it('validates the until date against today in Caracas', () => {
    expect(validateUntil('2026-12-07', LATE_NIGHT)).toBeNull()
    expect(validateUntil('2026-12-06', LATE_NIGHT)).toBe('La fecha no puede ser anterior a hoy')
    expect(validateUntil('', LATE_NIGHT)).toBe('Elige una fecha')
  })
})

describe('list helpers', () => {
  const items = [
    { _id: '1', code: 'AAAA1111BBBB2222', owner_name: 'Dra. Pérez', modules: { dictation: permanent, live: trial(2) } },
    { _id: '2', code: 'CCCC3333DDDD4444', owner_name: 'Dr. Gómez', modules: { dictation: off, live: expired } },
    { _id: '3', code: 'EEEE5555FFFF6666', owner_name: 'Dr. Ruiz', modules: { dictation: off, live: off } },
  ]

  it('filters by search and status', () => {
    expect(filterModuleItems(items, { q: 'pérez' }).map((i) => i._id)).toEqual(['1'])
    expect(filterModuleItems(items, { q: 'cccc-3333' }).map((i) => i._id)).toEqual(['2'])
    expect(filterModuleItems(items, { filtro: 'con' }).map((i) => i._id)).toEqual(['1'])
    expect(filterModuleItems(items, { filtro: 'por-vencer' }).map((i) => i._id)).toEqual(['1'])
    expect(filterModuleItems(items, { filtro: 'vencidos' }).map((i) => i._id)).toEqual(['2'])
  })

  it('counts per module', () => {
    expect(computeModuleStats(items)).toEqual({
      dictation: { active: 1, permanent: 1, trial: 0, ending_soon: 0, expired: 0 },
      live: { active: 1, permanent: 0, trial: 1, ending_soon: 1, expired: 1 },
      music: { active: 0, permanent: 0, trial: 0, ending_soon: 0, expired: 0 },
    })
  })
})

describe('catalog and scopes', () => {
  const items = [
    { _id: '1', owner_name: 'A', modules: { dictation: permanent, live: trial(2), music: off } },
    { _id: '2', owner_name: 'B', modules: { dictation: off, live: expired, music: trial(20) } },
    { _id: '3', owner_name: 'C', modules: { dictation: off, live: off, music: off } },
    { _id: '4', owner_name: 'D', modules: { dictation: off, live: off, music: permanent } },
  ]
  const ids = (list) => list.map((i) => i._id)

  it('every module has what the page needs', () => {
    for (const m of MODULES) {
      expect(m).toMatchObject({ key: expect.any(String), label: expect.any(String), short: expect.any(String), description: expect.any(String) })
      expect(m.icon).toBeTruthy()
    }
    expect(new Set(MODULES.map((m) => m.key)).size).toBe(MODULES.length)
  })

  it('filters by status within the chosen module', () => {
    expect(ids(filterModuleItems(items, { modulo: 'music', filtro: 'con' }))).toEqual(['2', '4'])
    expect(ids(filterModuleItems(items, { modulo: 'music', filtro: 'prueba' }))).toEqual(['2'])
    expect(ids(filterModuleItems(items, { modulo: 'music', filtro: 'sin' }))).toEqual(['1', '3'])
    expect(ids(filterModuleItems(items, { modulo: 'live', filtro: 'vencidos' }))).toEqual(['2'])
    // Sin módulo elegido: "sin" = ningún módulo encendido ni vencido.
    expect(ids(filterModuleItems(items, { filtro: 'sin' }))).toEqual(['3'])
    expect(ids(filterModuleItems(items, { filtro: 'prueba' }))).toEqual(['1', '2'])
    // Un módulo desconocido en la URL se trata como "todos".
    expect(ids(filterModuleItems(items, { modulo: 'nope', filtro: 'con' }))).toEqual(['1', '2', '4'])
  })

  it('summarizes the scope with the same rules as the filters', () => {
    expect(scopeSummary(items)).toEqual({ total: 4, active: 3, trial: 2, endingSoon: 1, expired: 1 })
    expect(scopeSummary(items, 'music')).toEqual({ total: 4, active: 2, trial: 1, endingSoon: 0, expired: 0 })
  })

  it('labels the status filter for the scope', () => {
    expect(statusFilterOptions('').find((o) => o.value === 'sin').label).toBe('Sin módulos')
    expect(statusFilterOptions('music').find((o) => o.value === 'sin').label).toBe('Apagado')
  })

  it('puts licenses that have the module first, the most urgent on top', () => {
    expect(ids(sortByModuleStatus(items, 'live'))).toEqual(['1', '2', '3', '4'])
    expect(ids(sortByModuleStatus(items, 'music'))).toEqual(['2', '4', '1', '3'])
  })

  it('lists the modules a license has on (or expired), in catalog order', () => {
    expect(activeModules(items[1].modules).map((e) => [e.module.key, e.status.key])).toEqual([
      ['live', 'expired'],
      ['music', 'trial'],
    ])
    expect(activeModules(items[2].modules)).toEqual([])
    expect(activeModules(undefined)).toEqual([])
  })

  it('searches the catalog by name or description', () => {
    expect(searchModules('').length).toBe(MODULES.length)
    expect(searchModules('MÚSICA').map((m) => m.key)).toEqual(['music'])
    expect(searchModules('red local').map((m) => m.key)).toEqual(['live'])
    expect(searchModules('zzz')).toEqual([])
  })
})
