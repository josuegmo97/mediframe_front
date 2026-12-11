import {
  CircleArrowUp,
  CircleDot,
  CirclePause,
  CircleStop,
  Disc3,
  Download,
  FileDown,
  FileText,
  FolderOutput,
  FolderPlus,
  DatabaseBackup,
  LogIn,
  ListMusic,
  LogOut,
  Mic,
  Music,
  Camera,
  MonitorPlay,
  PlayCircle,
  Power,
  PowerOff,
  RadioTower,
  Settings2,
  ToggleLeft,
  ToggleRight,
  UserPlus,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { LANGUAGE_LABEL } from '@/lib/constants'
import { formatMegabytes, formatNumber, formatShortDuration, pluralize } from '@/lib/format'

/**
 * Catálogo de eventos de actividad que envía la app (backend: docs/USAGE_ACTIVITY.md).
 * Las claves de categoría van en la URL (`?categoria=estudios`), por eso están en español.
 */
export const ACTIVITY_CATEGORIES = [
  { key: 'sesiones', label: 'Sesiones', icon: LogIn },
  { key: 'estudios', label: 'Estudios', icon: Camera },
  { key: 'documentos', label: 'Documentos y exportaciones', icon: FileDown },
  { key: 'live', label: 'MediFrame Live', icon: RadioTower },
  { key: 'dictado', label: 'Dictado', icon: Mic },
  { key: 'musica', label: 'Música', icon: Music },
  { key: 'sistema', label: 'Sistema', icon: Settings2 },
]

const CATEGORY_BY_KEY = new Map(ACTIVITY_CATEGORIES.map((category) => [category.key, category]))

export const ACTIVITY_EVENT_TYPES = {
  app_opened: { label: 'App abierta', category: 'sesiones', icon: Power },
  app_closed: { label: 'App cerrada', category: 'sesiones', icon: PowerOff },
  session_started: { label: 'Inicio de sesión', category: 'sesiones', icon: LogIn },
  session_ended: { label: 'Cierre de sesión', category: 'sesiones', icon: LogOut },
  patient_created: { label: 'Paciente creado', category: 'estudios', icon: UserPlus },
  history_created: { label: 'Historia creada', category: 'estudios', icon: FolderPlus },
  study_started: { label: 'Estudio iniciado', category: 'estudios', icon: PlayCircle },
  study_ended: { label: 'Estudio finalizado', category: 'estudios', icon: CircleStop },
  document_exported: { label: 'Documento exportado', category: 'documentos', icon: FileText },
  study_exported: { label: 'Estudio exportado', category: 'documentos', icon: FolderOutput },
  backup_exported: { label: 'Respaldo exportado', category: 'documentos', icon: DatabaseBackup },
  live_enabled: { label: 'Live activado', category: 'live', icon: ToggleRight },
  live_disabled: { label: 'Live desactivado', category: 'live', icon: ToggleLeft },
  live_started: { label: 'Live encendido', category: 'live', icon: Wifi },
  live_stopped: { label: 'Live apagado', category: 'live', icon: WifiOff },
  live_viewer_connected: { label: 'Visor conectado', category: 'live', icon: MonitorPlay },
  live_export: { label: 'Descarga desde Live', category: 'live', icon: Download },
  dictation_completed: { label: 'Dictado completado', category: 'dictado', icon: Mic },
  music_started: { label: 'Música iniciada', category: 'musica', icon: Music },
  music_stopped: { label: 'Música detenida', category: 'musica', icon: CirclePause },
  music_track_picked: { label: 'Canción elegida', category: 'musica', icon: ListMusic },
  music_genre_selected: { label: 'Género elegido', category: 'musica', icon: Disc3 },
  app_updated: { label: 'App actualizada', category: 'sistema', icon: CircleArrowUp },
}

const UNKNOWN_CATEGORY = 'sistema'

/** { label, category, icon } de un tipo; los tipos desconocidos caen en "Sistema" con su nombre crudo. */
export function eventMeta(type) {
  const known = ACTIVITY_EVENT_TYPES[type]
  if (known) return known
  const raw = typeof type === 'string' && type.trim() ? type.trim() : null
  return { label: raw ?? 'Evento', category: UNKNOWN_CATEGORY, icon: CircleDot }
}

export function eventLabel(type) {
  return eventMeta(type).label
}

export function categoryMeta(key) {
  return CATEGORY_BY_KEY.get(key) ?? CATEGORY_BY_KEY.get(UNKNOWN_CATEGORY)
}

/** Tipos de una categoría, en el orden del catálogo. */
export function eventTypesOf(categoryKey) {
  return Object.entries(ACTIVITY_EVENT_TYPES)
    .filter(([, meta]) => meta.category === categoryKey)
    .map(([type]) => type)
}

/** Suma un mapa { tipo: n } por categoría: { sesiones: n, estudios: n, … } (todas las claves presentes). */
export function totalsByCategory(byType) {
  const totals = Object.fromEntries(ACTIVITY_CATEGORIES.map((category) => [category.key, 0]))
  for (const [type, count] of Object.entries(byType ?? {})) {
    const value = Number(count)
    if (!Number.isFinite(value)) continue
    totals[eventMeta(type).category] += value
  }
  return totals
}

// --- Descripción de props -------------------------------------------------------------

const FORMAT_LABEL = { pdf: 'PDF', word: 'Word', docx: 'Word', zip: 'ZIP', dicom: 'DICOM', folder: 'Carpeta' }
const ACTION_LABEL = { save: 'guardado', share: 'compartido' }
const NETWORK_LABEL = { wifi: 'Wi-Fi', ethernet: 'Ethernet', lan: 'Red local', hotspot: 'Punto de acceso' }
const DEVICE_KIND_LABEL = {
  tablet: 'Tablet',
  phone: 'Teléfono',
  mobile: 'Teléfono',
  desktop: 'Computadora',
  computer: 'Computadora',
  laptop: 'Computadora',
  tv: 'TV',
}
const STOP_REASON_LABEL = {
  user: 'por el usuario',
  manual: 'por el usuario',
  app_closed: 'al cerrar la app',
  app_quit: 'al cerrar la app',
  quit: 'al cerrar la app',
  logout: 'al cerrar sesión',
  account_changed: 'al cambiar de cuenta',
  module_off: 'al desactivar el módulo',
  disabled: 'al desactivar Live',
  network: 'por cambio de red',
  network_lost: 'por cambio de red',
  error: 'por un error',
}

/** Géneros de la música de fondo (claves de `assets/music/tracks.json` en la app). */
const GENRE_LABEL = {
  all: 'Todos los géneros',
  lofi: 'Lo-fi',
  jazz: 'Jazz',
  blues: 'Blues',
  latin: 'Latina',
  upbeat: 'Animada',
  classical: 'Clásica',
  piano: 'Piano',
  acoustic: 'Acústica',
}

const num = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
const str = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null)
const fromMap = (map, value) => {
  const text = str(value)
  if (!text) return null
  return map[text.toLowerCase()] ?? text
}
const count = (value, singular, plural) => {
  const n = num(value)
  return n == null ? null : `${formatNumber(n)} ${pluralize(n, singular, plural)}`
}
const join = (parts) => parts.filter(Boolean).join(' · ')
/** "Unwind (Lo-fi)"; el id de la pista si no llegó el título. */
const song = (title, track, genre) => {
  const name = str(title) ?? str(track)
  if (!name) return null
  const g = fromMap(GENRE_LABEL, genre)
  return g ? `${name} (${g})` : name
}

const DESCRIBERS = {
  app_opened: (p) => (num(p.startup_ms) != null ? `Arranque en ${new Intl.NumberFormat('es', { maximumFractionDigits: 1 }).format(p.startup_ms / 1000)} s` : ''),
  app_closed: (p) => (num(p.session_s) != null ? `Abierta ${formatShortDuration(p.session_s)}` : ''),
  app_updated: (p) => {
    const from = str(p.from)
    const to = str(p.to)
    if (from && to) return `${from} → ${to}`
    return to ? `A la versión ${to}` : ''
  },
  session_ended: (p) => (num(p.duration_s) != null ? `Sesión de ${formatShortDuration(p.duration_s)}` : ''),
  study_ended: (p) => {
    const photos = num(p.photos)
    const videos = num(p.videos)
    const captures = photos === 0 && videos === 0 ? ['Sin capturas'] : [photos ? count(photos, 'foto') : null, videos ? count(videos, 'video') : null]
    const voice = num(p.voice_commands) ? count(p.voice_commands, 'comando de voz', 'comandos de voz') : null
    return join([...captures, num(p.duration_s) != null ? formatShortDuration(p.duration_s) : null, voice])
  },
  document_exported: (p) =>
    join([
      fromMap(FORMAT_LABEL, p.format),
      fromMap(ACTION_LABEL, p.action),
      num(p.images) != null ? count(p.images, 'imagen', 'imágenes') : null,
      str(p.language) ? LANGUAGE_LABEL[str(p.language)] ?? str(p.language) : null,
    ]),
  study_exported: (p) =>
    join([
      fromMap(FORMAT_LABEL, p.format),
      num(p.files) != null ? count(p.files, 'archivo') : null,
      num(p.mb) != null ? formatMegabytes(p.mb) : null,
      num(p.failed) ? `${formatNumber(p.failed)} con error` : null,
    ]),
  backup_exported: (p) => (num(p.mb) != null ? formatMegabytes(p.mb) : ''),
  live_started: (p) => join([fromMap(NETWORK_LABEL, p.network), num(p.port) != null ? `puerto ${p.port}` : null]),
  live_stopped: (p) => join([num(p.uptime_s) != null ? `Encendido ${formatShortDuration(p.uptime_s)}` : null, fromMap(STOP_REASON_LABEL, p.reason)]),
  live_viewer_connected: (p) => join([fromMap(DEVICE_KIND_LABEL, p.device_kind), num(p.viewers) != null ? count(p.viewers, 'visor', 'visores') : null]),
  live_export: (p) => fromMap(FORMAT_LABEL, p.kind) ?? '',
  dictation_completed: (p) =>
    join([num(p.seconds) != null ? formatShortDuration(p.seconds) : null, typeof p.improved === 'boolean' ? (p.improved ? 'Redactado' : 'Texto literal') : null]),
  music_started: (p) =>
    join([song(p.title, p.track, p.genre), p.shuffle === true ? 'aleatorio' : null, num(p.volume) != null ? `volumen ${formatNumber(p.volume)} %` : null]),
  music_stopped: (p) => {
    const top = song(p.top_title, p.top_track, p.top_genre)
    return join([
      num(p.listened_s) != null ? `Escuchó ${formatShortDuration(p.listened_s)}` : null,
      num(p.tracks) != null ? count(p.tracks, 'canción', 'canciones') : null,
      num(p.skips) ? count(p.skips, 'salto', 'saltos') : null,
      top ? `más escuchada: ${top}` : null,
      fromMap(STOP_REASON_LABEL, p.reason),
    ])
  },
  music_track_picked: (p) => song(p.title, p.track, p.genre) ?? '',
  music_genre_selected: (p) => fromMap(GENRE_LABEL, p.genre) ?? '',
}

/**
 * Resumen legible de las props de un evento ("14 fotos · 2 videos · 5 min").
 * Devuelve '' cuando no hay nada que mostrar; nunca "null"/"undefined".
 */
export function describeEvent(event) {
  const describe = DESCRIBERS[event?.type]
  const props = event?.props && typeof event.props === 'object' ? event.props : {}
  if (!describe) return ''
  return describe(props) || ''
}
