import { describe, expect, it } from 'vitest'
import {
  activityByTypeRows,
  activityEventParams,
  activityHighlights,
  appUserLabel,
  appUserLabels,
  dateRangeParams,
  eventFilterValue,
  normalizeRange,
  parseEventFilterValue,
  seriesByCategory,
  typesParam,
  userActivitySummary,
} from '../activity.utils'

describe('appUserLabels', () => {
  const users = [
    { ref: 'o1', kind: 'owner' },
    { ref: 'o2', kind: 'owner' },
    { ref: 's1', kind: 'sub', parent_ref: 'o2' },
    { ref: 's2', kind: 'sub', parent_ref: 'missing' },
    { ref: 'x', kind: null },
    { ref: 'o1', kind: 'owner' },
  ]

  it('numbers owners and sub-users separately in the given order', () => {
    const labels = appUserLabels(users)
    expect(labels.get('o1').label).toBe('Titular 1')
    expect(labels.get('o2').label).toBe('Titular 2')
    expect(labels.get('s1')).toMatchObject({ label: 'Sub-usuario 1', parentLabel: 'Titular 2' })
    expect(labels.get('s2')).toMatchObject({ label: 'Sub-usuario 2', parentLabel: null })
    expect(labels.get('x').label).toBe('Usuario 1')
    expect(labels.size).toBe(5)
  })

  it('handles missing lists', () => {
    expect(appUserLabels(null).size).toBe(0)
  })

  it('resolves an event user with or without cached labels', () => {
    const labels = appUserLabels(users)
    expect(appUserLabel('s1', 'sub', labels)).toBe('Sub-usuario 1')
    expect(appUserLabel('zz', 'owner', labels)).toBe('Titular')
    expect(appUserLabel('zz', 'sub', null)).toBe('Sub-usuario')
    expect(appUserLabel('zz', null, null)).toBe('Usuario')
    expect(appUserLabel(null, null, labels)).toBe('—')
  })
})

describe('event filters', () => {
  it('round-trips the select value', () => {
    expect(eventFilterValue({ categoria: 'live' })).toBe('c:live')
    expect(eventFilterValue({ categoria: 'live', tipo: 'live_started' })).toBe('t:live_started')
    expect(eventFilterValue({})).toBe('')
    expect(parseEventFilterValue('c:estudios')).toEqual({ categoria: 'estudios', tipo: '' })
    expect(parseEventFilterValue('t:study_ended')).toEqual({ categoria: '', tipo: 'study_ended' })
    expect(parseEventFilterValue('')).toEqual({ categoria: '', tipo: '' })
  })

  it('builds the backend type param', () => {
    expect(typesParam({ tipo: 'study_ended', categoria: 'live' })).toBe('study_ended')
    expect(typesParam({ categoria: 'documentos' })).toBe('document_exported,study_exported,backup_exported')
    expect(typesParam({ categoria: 'nope' })).toBeUndefined()
    expect(typesParam({})).toBeUndefined()
  })

  it('converts local day bounds to an inclusive ISO range', () => {
    const { from, to } = dateRangeParams('2026-11-01', '2026-11-30')
    expect(new Date(from).getDate()).toBe(1)
    expect(new Date(from).getHours()).toBe(0)
    expect(new Date(to).getDate()).toBe(30)
    expect(new Date(to).getHours()).toBe(23)
    expect(dateRangeParams('nope', '')).toEqual({})
  })

  it('maps URL filters to GET /usage/events params', () => {
    expect(activityEventParams({ categoria: 'dictado', instalacion: 'DEV~abc-123', usuario: 'abc', pagina: '3', por: '50' })).toEqual({
      page: 3,
      limit: 50,
      type: 'dictation_completed',
      installation: 'DEV~abc-123',
      user_ref: 'abc',
    })
    expect(activityEventParams({ pagina: 'x', por: '500' })).toEqual({ page: 1, limit: 100 })
  })

  it('normalizes the summary range', () => {
    expect(normalizeRange('7')).toBe('7')
    expect(normalizeRange('365')).toBe('30')
    expect(normalizeRange(undefined)).toBe('30')
  })
})

describe('summary helpers', () => {
  const summary = {
    days: 7,
    total: 12,
    active_devices: 3,
    totals_by_type: { study_ended: 4, document_exported: 2, study_exported: 1, live_started: 2, live_viewer_connected: 3 },
    series: [
      { date: '2026-11-30', total: 5, by_type: { study_ended: 4, session_started: 1 } },
      { date: '2026-12-01', total: 0, by_type: {} },
    ],
  }

  it('groups the daily series by category', () => {
    const rows = seriesByCategory(summary.series)
    expect(rows[0]).toMatchObject({ date: '2026-11-30', label: '30 nov', total: 5, estudios: 4, sesiones: 1, live: 0 })
    expect(rows[1]).toMatchObject({ total: 0, estudios: 0 })
    expect(seriesByCategory(undefined)).toEqual([])
  })

  it('computes the tiles', () => {
    expect(activityHighlights(summary)).toEqual({ total: 12, activeDevices: 3, studiesEnded: 4, documentsExported: 2, studiesExported: 1, liveEvents: 5 })
    expect(activityHighlights(null).total).toBe(0)
  })

  it('sorts per-type counts and drops zeros', () => {
    expect(activityByTypeRows({ a_unknown: 1, study_ended: 5, live_started: 0, session_started: 5 }).map((r) => [r.type, r.count])).toEqual([
      ['study_ended', 5], // empates por etiqueta: "Estudio finalizado" < "Inicio de sesión"
      ['session_started', 5],
      ['a_unknown', 1],
    ])
  })

  it('summarizes a user activity', () => {
    expect(userActivitySummary({ session_started: 1, study_ended: 3, document_exported: 2, app_opened: 9 })).toBe('1 sesión · 3 estudios · 2 documentos')
    expect(userActivitySummary({})).toBe('')
    expect(userActivitySummary(null)).toBe('')
  })
})
