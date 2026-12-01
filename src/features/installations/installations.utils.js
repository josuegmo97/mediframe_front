import { eventLabel } from '@/features/activity/activity-events'
import { compareVersionsDesc, topWithOther } from '@/lib/aggregate'
import { LICENSE_STATUS, SNAPSHOT_TRIGGER_LABEL } from '@/lib/constants'
import { toCsv } from '@/lib/csv'
import { deviceLabel, humanizeMacModel, parseDeviceDescription } from '@/lib/device-description'
import { formatDateTime, shortId, toDate } from '@/lib/format'
import { installationKeyOf } from '@/lib/installation-key'
import { effectiveLicenseStatus, formatLicenseCode, licenseCodeMatches } from '@/lib/license-code'
import { candidateNames, doctorLabel, isLicenseAmbiguous, NO_LICENSE_LABEL, ownerName } from '@/lib/license-resolution'

const normalize = (value) => String(value ?? '').toLowerCase()

/** Texto buscable de las licencias (resuelta y candidatas) de una instalación. */
function licenseHaystack(item) {
  const licenses = [item.license, ...(item.licenses ?? [])].filter(Boolean)
  return licenses.flatMap((license) => [license.code, license.owner_name, license.owner_email, license.owner_identification, deviceLabel(license.device_description, '')])
}

/** Filtro en cliente. licencia: '' | 'con' | 'sin' | 'varias'; version: '' | texto exacto. */
export function filterInstallations(items, { q = '', licencia = '', version = '' } = {}) {
  const query = normalize(q).trim()
  return (items ?? []).filter((item) => {
    const ambiguous = isLicenseAmbiguous(item)
    if (licencia === 'con' && !item.license) return false
    if (licencia === 'sin' && (item.license || ambiguous)) return false
    if (licencia === 'varias' && !ambiguous) return false
    if (version !== '' && String(item.version) !== version) return false
    if (!query) return true
    const license = item.license ?? {}
    return (
      normalize(item.device_id).includes(query) ||
      normalize(item.install_id).includes(query) ||
      normalize(item.version).includes(query) ||
      licenseCodeMatches(license.code, query) ||
      (item.licenses ?? []).some((candidate) => licenseCodeMatches(candidate?.code, query)) ||
      licenseHaystack(item).some((value) => normalize(value).includes(query))
    )
  })
}

export function distinctVersions(items) {
  return [...new Set((items ?? []).map((item) => String(item.version ?? '').trim()).filter(Boolean))].sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
}

/**
 * Título de la instalación: el médico de su licencia. Nunca el nombre del Mac (puede ser de otra
 * cuenta del mismo equipo). Sin médico: "Varias licencias en este equipo" o "Sin licencia".
 */
export function installationLabel(item) {
  return doctorLabel(item)
}

/** Descripción del equipo de la instalación (modelo, nombre del equipo) a partir de `meta` o de sus licencias. */
export function installationMachine(item) {
  const description = [item?.license, ...(item?.licenses ?? [])].find((license) => license?.device_description)?.device_description
  const parsed = parseDeviceDescription(description)
  const fromMeta = item?.meta?.machine_model ? humanizeMacModel(item.meta.machine_model)?.label ?? item.meta.machine_model : null
  return {
    model: fromMeta ?? parsed?.modelLabel ?? parsed?.model ?? null,
    computerName: parsed?.computerName ?? null,
  }
}

/** Línea secundaria: "MacBook Pro (18,3) · DEV-AAAA…" (sin el nombre del equipo, que se rotula aparte). */
export function installationSubtitle(item) {
  return [installationMachine(item).model, shortId(item?.device_id, 13)].filter(Boolean).join(' · ')
}

/** Más de una cuenta del sistema usa MediFrame en el mismo equipo. */
export function isSharedMac(item) {
  return Number(item?.device_installations) > 1
}

/** Etiqueta para selects y listas compactas: médico · código, o el estado de licencia · id acortado. */
export function installationOptionLabel(item) {
  const license = item?.license
  if (license?.code) return [ownerName(license), formatLicenseCode(license.code)].filter(Boolean).join(' · ')
  const state = isLicenseAmbiguous(item) ? 'Varias licencias' : NO_LICENSE_LABEL
  return `${state} · ${shortId(item?.device_id, 13)}`
}

/** Opciones del select de instalación (valor = clave de instalación), ordenadas por etiqueta. */
export function installationOptions(items) {
  return (items ?? [])
    .map((item) => ({ value: installationKeyOf(item), label: installationOptionLabel(item) }))
    .filter((option) => option.value)
    .sort((a, b) => a.label.localeCompare(b.label, 'es'))
}

/** Id de la licencia resuelta (el payload de `license` no trae id; se busca entre las candidatas). */
export function resolvedLicenseId(item) {
  const code = item?.license?.code
  if (!code) return null
  return item.license.id ?? (item.licenses ?? []).find((candidate) => candidate?.code === code)?.id ?? null
}

// --- MediFrame Live ------------------------------------------------------------------

export const LIVE_STATUS_META = {
  running: { label: 'Encendido', tone: 'success' },
  enabled: { label: 'Activado', tone: 'info' },
  off: { label: 'Apagado', tone: 'neutral' },
}

/** 'running' (servidor encendido) | 'enabled' (activado, sin servidor) | 'off' | null (la app no envía `meta.live`). */
export function liveStatus(item) {
  const live = item?.meta?.live
  if (!live || typeof live !== 'object') return null
  if (live.running === true) return 'running'
  if (live.enabled === true) return 'enabled'
  if (live.enabled === false || live.running === false) return 'off'
  return null
}

/** Adopción de MediFrame Live entre las instalaciones que ya envían detalles. */
export function liveAdoption(items) {
  const result = { reporting: 0, running: 0, enabled: 0, off: 0 }
  for (const item of items ?? []) {
    const status = liveStatus(item)
    if (!status) continue
    result.reporting += 1
    result[status] += 1
  }
  return result
}

// --- Actividad -----------------------------------------------------------------------

export function snapshotTriggerLabel(trigger) {
  if (!trigger) return '—'
  return SNAPSHOT_TRIGGER_LABEL[trigger] ?? String(trigger)
}

/**
 * Última actividad conocida: el último evento (30 días) si lo hay; si no, el último snapshot.
 * @returns {{ at: string|null, label: string, source: 'event'|'snapshot' }}
 */
export function lastActivity(item) {
  const activity = item?.activity
  if (activity?.last_event_at) return { at: activity.last_event_at, label: eventLabel(activity.last_event_type), source: 'event' }
  return { at: item?.received_at ?? null, label: snapshotTriggerLabel(item?.trigger), source: 'snapshot' }
}

/** Eventos de los últimos 30 días (0 si el backend no envía `activity`). */
export function recentEventCount(item) {
  return Number(item?.activity?.events) || 0
}

/** Instalaciones con actividad más reciente primero (evento o snapshot). */
export function recentlyActive(items, limit = 5) {
  return [...(items ?? [])]
    .map((item) => ({ item, at: toDate(lastActivity(item).at) }))
    .filter((entry) => entry.at)
    .sort((a, b) => b.at - a.at)
    .slice(0, limit)
    .map((entry) => entry.item)
}

/**
 * Versiones de la app en uso. Prefiere las instalaciones (una fila por instalación);
 * si no hay, usa las licencias en uso con `version`.
 */
export function versionsInUse(items, licenses, limit = 6, now = Date.now()) {
  const counts = new Map()
  const source = items?.length
    ? items.map((item) => item.version)
    : (licenses ?? []).filter((l) => effectiveLicenseStatus(l, now) === LICENSE_STATUS.IN_USE).map((l) => l.version)
  for (const raw of source) {
    const version = String(raw ?? '').trim() || 'Sin versión'
    counts.set(version, (counts.get(version) ?? 0) + 1)
  }
  const entries = [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value || compareVersionsDesc(a.label, b.label))
  return topWithOther(entries, limit, 'Otras')
}

// --- Detalle (meta) ------------------------------------------------------------------

const OS_LABEL = { macos: 'macOS', windows: 'Windows', linux: 'Linux' }

/** "macOS 15.2" a partir de meta.os / meta.os_version; null si no hay datos. */
export function osLabel(meta) {
  const os = typeof meta?.os === 'string' && meta.os ? OS_LABEL[meta.os.toLowerCase()] ?? meta.os : null
  const version = typeof meta?.os_version === 'string' && meta.os_version ? meta.os_version : null
  return [os, version].filter(Boolean).join(' ') || null
}

/** Etiqueta de un valor de `meta` con mapa conocido; null si falta (la UI muestra "—"). */
export function metaLabel(map, value) {
  if (value == null || value === '') return null
  return map[value] ?? String(value)
}

export const ACCOUNT_TYPE_LABEL = { personal: 'Personal', business: 'Empresa' }

export const LICENSE_STATE_LABEL = {
  active: 'Activa',
  expiring: 'Por vencer',
  expired: 'Expirada',
  paused: 'En pausa',
  none: 'Sin licencia',
}

export const LIVE_NETWORK_LABEL = { wifi: 'Wi-Fi', ethernet: 'Ethernet', lan: 'Red local', hotspot: 'Punto de acceso' }

export function installationsToCsv(items) {
  return toCsv(items, [
    { header: 'DISPOSITIVO', accessor: 'device_id' },
    { header: 'INSTALACIÓN', accessor: (i) => i.install_id ?? '' },
    { header: 'CUENTAS EN EL EQUIPO', accessor: (i) => i.device_installations ?? 1 },
    { header: 'MODELO', accessor: (i) => installationMachine(i).model ?? '' },
    { header: 'NOMBRE DEL EQUIPO', accessor: (i) => installationMachine(i).computerName ?? '' },
    { header: 'SISTEMA', accessor: (i) => osLabel(i.meta) ?? '' },
    { header: 'VERSIÓN APP', accessor: 'version' },
    { header: 'LICENCIA', accessor: (i) => (isLicenseAmbiguous(i) ? 'Varias' : i.license?.code ?? '') },
    { header: 'MÉDICO', accessor: (i) => (isLicenseAmbiguous(i) ? candidateNames(i).join(' / ') : ownerName(i.license) ?? '') },
    { header: 'CORREO', accessor: (i) => i.license?.owner_email ?? '' },
    { header: 'PACIENTES', accessor: 'patients' },
    { header: 'HISTORIAS', accessor: 'histories' },
    { header: 'USUARIOS', accessor: 'users' },
    { header: 'PDF', accessor: 'pdf' },
    { header: 'FOTOS', accessor: (i) => i.meta?.counts?.photos ?? '' },
    { header: 'VIDEOS', accessor: (i) => i.meta?.counts?.videos ?? '' },
    { header: 'LIVE', accessor: (i) => LIVE_STATUS_META[liveStatus(i)]?.label ?? '' },
    { header: 'EVENTOS 30 D', accessor: (i) => recentEventCount(i) },
    { header: 'ÚLTIMA ACTIVIDAD', accessor: (i) => formatDateTime(lastActivity(i).at) },
    { header: 'TIPO DE ÚLTIMA ACTIVIDAD', accessor: (i) => lastActivity(i).label },
    { header: 'ÚLTIMO EVENTO', accessor: 'trigger' },
    { header: 'ÚLTIMA SINCRONIZACIÓN', accessor: (i) => formatDateTime(i.received_at) },
    { header: 'PRIMERA SINCRONIZACIÓN', accessor: (i) => formatDateTime(i.created_at) },
  ])
}
