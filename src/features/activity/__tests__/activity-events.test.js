import { describe, expect, it } from 'vitest'
import { ACTIVITY_CATEGORIES, ACTIVITY_EVENT_TYPES, describeEvent, eventLabel, eventMeta, eventTypesOf, totalsByCategory } from '../activity-events'

const ev = (type, props) => ({ type, props })

describe('event catalog', () => {
  it('maps every known type to a valid category with label and icon', () => {
    const keys = new Set(ACTIVITY_CATEGORIES.map((c) => c.key))
    for (const [type, meta] of Object.entries(ACTIVITY_EVENT_TYPES)) {
      expect(keys.has(meta.category), type).toBe(true)
      expect(meta.label).toBeTruthy()
      expect(meta.icon).toBeTruthy()
    }
  })

  it('covers the backend contract types', () => {
    const contract = [
      'app_opened', 'app_closed', 'app_updated', 'session_started', 'session_ended', 'patient_created', 'history_created',
      'study_started', 'study_ended', 'document_exported', 'study_exported', 'backup_exported', 'live_enabled', 'live_disabled',
      'live_started', 'live_stopped', 'live_viewer_connected', 'live_export', 'dictation_completed',
      'music_started', 'music_stopped', 'music_track_picked', 'music_genre_selected',
    ]
    expect(Object.keys(ACTIVITY_EVENT_TYPES).sort()).toEqual([...contract].sort())
  })

  it('falls back to "Sistema" and the raw type for unknown events', () => {
    expect(eventMeta('future_thing')).toMatchObject({ label: 'future_thing', category: 'sistema' })
    expect(eventLabel(null)).toBe('Evento')
    expect(eventLabel(undefined)).toBe('Evento')
  })

  it('lists the types of a category in catalog order', () => {
    expect(eventTypesOf('dictado')).toEqual(['dictation_completed'])
    expect(eventTypesOf('musica')).toEqual(['music_started', 'music_stopped', 'music_track_picked', 'music_genre_selected'])
    expect(eventTypesOf('estudios')).toEqual(['patient_created', 'history_created', 'study_started', 'study_ended'])
    expect(eventTypesOf('nope')).toEqual([])
  })

  it('sums counts per category, unknown types into "sistema"', () => {
    expect(totalsByCategory({ study_ended: 3, study_started: 2, live_started: 1, music_stopped: 2, mystery: 4, bad: 'x' })).toEqual({
      sesiones: 0,
      estudios: 5,
      documentos: 0,
      live: 1,
      dictado: 0,
      musica: 2,
      sistema: 4,
    })
    expect(totalsByCategory(null).estudios).toBe(0)
  })
})

describe('describeEvent', () => {
  it('summarizes a finished study', () => {
    expect(describeEvent(ev('study_ended', { duration_s: 312, photos: 14, videos: 2, video_s: 95 }))).toBe('14 fotos · 2 videos · 5 min')
    expect(describeEvent(ev('study_ended', { duration_s: 45, photos: 1, videos: 0 }))).toBe('1 foto · 45 s')
    expect(describeEvent(ev('study_ended', { photos: 0, videos: 0, voice_commands: 3 }))).toBe('Sin capturas · 3 comandos de voz')
  })

  it('summarizes exports', () => {
    expect(describeEvent(ev('document_exported', { format: 'pdf', action: 'save' }))).toBe('PDF · guardado')
    expect(describeEvent(ev('document_exported', { format: 'word', action: 'share', images: 1, language: 'en' }))).toBe('Word · compartido · 1 imagen · Inglés')
    expect(describeEvent(ev('study_exported', { format: 'dicom', files: 24, mb: 350.5, failed: 2 }))).toBe('DICOM · 24 archivos · 350,5 MB · 2 con error')
    expect(describeEvent(ev('backup_exported', { mb: 2048 }))).toBe('2 GB')
  })

  it('summarizes MediFrame Live events', () => {
    expect(describeEvent(ev('live_viewer_connected', { device_kind: 'tablet', viewers: 2 }))).toBe('Tablet · 2 visores')
    expect(describeEvent(ev('live_viewer_connected', { viewers: 1 }))).toBe('1 visor')
    expect(describeEvent(ev('live_started', { port: 8787, network: 'wifi' }))).toBe('Wi-Fi · puerto 8787')
    expect(describeEvent(ev('live_stopped', { uptime_s: 3720, reason: 'user' }))).toBe('Encendido 1 h 02 min · por el usuario')
    expect(describeEvent(ev('live_export', { kind: 'docx' }))).toBe('Word')
  })

  it('summarizes background music events', () => {
    expect(describeEvent(ev('music_started', { track: 'unwind-lofi', title: 'Unwind', genre: 'lofi', shuffle: true, volume: 35 }))).toBe(
      'Unwind (Lo-fi) · aleatorio · volumen 35 %',
    )
    expect(
      describeEvent(ev('music_stopped', { listened_s: 3720, tracks: 18, skips: 3, top_track: 'jazz-slower', top_title: 'Jazz Slower', top_genre: 'jazz', reason: 'logout' })),
    ).toBe('Escuchó 1 h 02 min · 18 canciones · 3 saltos · más escuchada: Jazz Slower (Jazz) · al cerrar sesión')
    expect(describeEvent(ev('music_stopped', { listened_s: 40, tracks: 1, skips: 0, reason: 'module_off' }))).toBe('Escuchó 40 s · 1 canción · al desactivar el módulo')
    expect(describeEvent(ev('music_track_picked', { track: 'busted-guitar-jazz-2', genre: 'jazz' }))).toBe('busted-guitar-jazz-2 (Jazz)')
    expect(describeEvent(ev('music_genre_selected', { genre: 'all' }))).toBe('Todos los géneros')
    expect(describeEvent(ev('music_genre_selected', { genre: 'reggaeton' }))).toBe('reggaeton')
  })

  it('summarizes app and session events', () => {
    expect(describeEvent(ev('app_updated', { from: '3.3.0', to: '3.4.0' }))).toBe('3.3.0 → 3.4.0')
    expect(describeEvent(ev('app_opened', { startup_ms: 1250 }))).toBe('Arranque en 1,3 s')
    expect(describeEvent(ev('session_ended', { duration_s: 1500 }))).toBe('Sesión de 25 min')
    expect(describeEvent(ev('dictation_completed', { seconds: 42, improved: false }))).toBe('42 s · Texto literal')
  })

  it('keeps unknown string values and never leaks null/undefined/NaN', () => {
    expect(describeEvent(ev('live_viewer_connected', { device_kind: 'Smart TV' }))).toBe('Smart TV')
    const outputs = [
      describeEvent(ev('study_ended', {})),
      describeEvent(ev('study_ended', { photos: null, videos: undefined, duration_s: NaN })),
      describeEvent(ev('document_exported', { format: '', action: null })),
      describeEvent(ev('session_started')),
      describeEvent(ev('unknown_type', { a: 1 })),
      describeEvent(null),
      describeEvent({ type: 'study_ended', props: 'nope' }),
    ]
    for (const text of outputs) {
      expect(typeof text).toBe('string')
      expect(text).not.toMatch(/null|undefined|NaN/)
    }
    expect(outputs.every((text) => text === '')).toBe(true)
  })
})
