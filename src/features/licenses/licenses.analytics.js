// Agregados de licencias para los gráficos del inicio.
import { eachMonthOfInterval, format, startOfMonth, subMonths } from 'date-fns'
import { es } from 'date-fns/locale'
import { LICENSE_STATUS, LICENSE_STATUS_META } from '@/lib/constants'
import { parseDeviceDescription } from '@/lib/device-description'
import { toDate } from '@/lib/format'
import { effectiveLicenseStatus } from '@/lib/license-code'
import { topWithOther } from '@/lib/aggregate'

/** Licencias creadas por mes (últimos `months` meses, con ceros). */
export function licensesPerMonth(licenses, months = 12, now = new Date()) {
  const start = startOfMonth(subMonths(now, months - 1))
  const buckets = eachMonthOfInterval({ start, end: now }).map((date) => ({
    key: format(date, 'yyyy-MM'),
    label: format(date, 'MMM yy', { locale: es }),
    created: 0,
  }))
  const index = new Map(buckets.map((bucket) => [bucket.key, bucket]))
  for (const license of licenses ?? []) {
    const created = toDate(license.created_at)
    if (!created) continue
    const bucket = index.get(format(created, 'yyyy-MM'))
    if (bucket) bucket.created += 1
  }
  return buckets
}

/** Distribución por estado efectivo: [{ status, label, tone, value }] */
export function statusDistribution(licenses, now = Date.now()) {
  const counts = { 1: 0, 2: 0, 3: 0 }
  for (const license of licenses ?? []) {
    const status = effectiveLicenseStatus(license, now)
    if (counts[status] != null) counts[status] += 1
  }
  return [LICENSE_STATUS.AVAILABLE, LICENSE_STATUS.IN_USE, LICENSE_STATUS.EXPIRED].map((status) => ({
    status,
    label: LICENSE_STATUS_META[status].label,
    tone: LICENSE_STATUS_META[status].tone,
    value: counts[status],
  }))
}

/** Modelos de Mac (familia) de las licencias que tienen dispositivo. */
export function deviceModels(licenses, limit = 6) {
  const counts = new Map()
  for (const license of licenses ?? []) {
    if (!license.device) continue
    const parsed = parseDeviceDescription(license.device_description)
    const family = parsed?.modelFamily ?? (parsed?.raw ? parsed.raw : 'Desconocido')
    counts.set(family, (counts.get(family) ?? 0) + 1)
  }
  const entries = [...counts.entries()].map(([label, value]) => ({ label, value }))
  return topWithOther(entries, limit, 'Otros')
}
