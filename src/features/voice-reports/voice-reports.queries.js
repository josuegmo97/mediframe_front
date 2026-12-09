import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/api/voice-reports.api'
import { useAuth } from '@/features/auth/auth-provider'
import { normalizeDeviceId } from '@/lib/device-description'
import { qk } from '@/lib/query-keys'
import { DEFAULT_RANGE_DAYS, normalizeVoiceItem, normalizeVoiceList } from './voice-reports.utils'

const MINUTE = 60_000

/** Equipos con consumo en los últimos `days` días: { range, items, stats }. */
export function useVoiceReportDevicesQuery(days = DEFAULT_RANGE_DAYS, options = {}) {
  const { isAdmin } = useAuth()
  return useQuery({
    queryKey: qk.voiceReports.devices(days),
    queryFn: () => api.listVoiceReportDevices({ days }).then(normalizeVoiceList),
    placeholderData: (previous) => previous,
    staleTime: 5 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && (options.enabled ?? true),
  })
}

/** Un equipo; arranca con la fila de la lista del mismo rango si está en cache. */
export function useVoiceReportDeviceQuery(deviceId, days = DEFAULT_RANGE_DAYS) {
  const { isAdmin } = useAuth()
  const queryClient = useQueryClient()
  const key = normalizeDeviceId(deviceId)
  const listState = queryClient.getQueryState(qk.voiceReports.devices(days))
  const cached = listState?.data?.items?.find((item) => normalizeDeviceId(item.device_id) === key)
  return useQuery({
    queryKey: qk.voiceReports.device(key, days),
    queryFn: () => api.getVoiceReportDevice(key, { days }).then((data) => normalizeVoiceItem(data.item)),
    initialData: cached,
    initialDataUpdatedAt: cached ? listState?.dataUpdatedAt : undefined,
    placeholderData: (previous) => previous,
    staleTime: 5 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && Boolean(key),
  })
}

/** Historial paginado en servidor: { items, pagination }. */
export function useVoiceReportDeviceUsageQuery(deviceId, params) {
  const { isAdmin } = useAuth()
  const key = normalizeDeviceId(deviceId)
  return useQuery({
    queryKey: qk.voiceReports.usage(key, params),
    queryFn: () => api.getVoiceReportDeviceUsage(key, params),
    placeholderData: (previous) => previous,
    staleTime: 2 * MINUTE,
    gcTime: 30 * MINUTE,
    enabled: isAdmin && Boolean(key),
  })
}
