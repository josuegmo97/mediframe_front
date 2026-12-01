import { useQuery, useQueryClient } from '@tanstack/react-query'
import * as installationsApi from '@/api/installations.api'
import { useAuth } from '@/features/auth/auth-provider'
import { normalizeDeviceId } from '@/lib/device-description'
import { installationKeyOf, normalizeInstallationKey, parseInstallationKey } from '@/lib/installation-key'
import { qk } from '@/lib/query-keys'

const MINUTE = 60_000

/** Todas las instalaciones: { items, stats }. */
export function useInstallationsQuery(options = {}) {
  const { isAdmin } = useAuth()
  return useQuery({
    queryKey: qk.installations.list(),
    queryFn: installationsApi.listInstallations,
    staleTime: 10 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && (options.enabled ?? true),
  })
}

/**
 * Detalle por clave de instalación (`device_id` o `device_id~install_id`):
 * { item, siblings, activity_by_type, users }. Mientras llega, muestra el item de la lista en
 * cache como placeholder (sin desglose), pero siempre pide el detalle: el desglose por tipo y por
 * usuario solo viene ahí. Un enlace viejo con solo `device_id` resuelve si el equipo tiene una
 * única instalación.
 */
export function useInstallationQuery(rawKey) {
  const { isAdmin } = useAuth()
  const queryClient = useQueryClient()
  const key = normalizeInstallationKey(rawKey)
  return useQuery({
    queryKey: qk.installations.detail(key),
    queryFn: () => installationsApi.getInstallation(key),
    placeholderData: () => {
      const items = queryClient.getQueryData(qk.installations.list())?.items ?? []
      let cached = items.find((item) => installationKeyOf(item) === key)
      if (!cached && !parseInstallationKey(key).installId) {
        const sameDevice = items.filter((item) => normalizeDeviceId(item.device_id) === key)
        cached = sameDevice.length === 1 ? sameDevice[0] : undefined
      }
      return cached ? { item: cached, siblings: null, activity_by_type: null, users: null } : undefined
    },
    staleTime: 5 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && Boolean(key),
  })
}
