import { useQuery } from '@tanstack/react-query'
import * as activityApi from '@/api/activity.api'
import { useAuth } from '@/features/auth/auth-provider'
import { qk } from '@/lib/query-keys'

const MINUTE = 60_000

/** Registro paginado en el servidor (GET /usage/events). Conserva la página anterior mientras carga la siguiente. */
export function useActivityEventsQuery(params, options = {}) {
  const { isAdmin } = useAuth()
  return useQuery({
    queryKey: qk.activity.events(params),
    queryFn: () => activityApi.listActivityEvents(params),
    placeholderData: (previous) => previous,
    staleTime: MINUTE,
    gcTime: 15 * MINUTE,
    enabled: isAdmin && (options.enabled ?? true),
  })
}

/** Resumen por días (GET /usage/activity). params: { days, installation? | device_id?, user_ref? } */
export function useActivitySummaryQuery(params, options = {}) {
  const { isAdmin } = useAuth()
  return useQuery({
    queryKey: qk.activity.summary(params),
    queryFn: () => activityApi.getActivitySummary(params),
    // Al cambiar el rango se conserva el gráfico anterior, pero nunca el de otra instalación o usuario
    placeholderData: (previous, previousQuery) => {
      const prev = previousQuery?.queryKey?.[2]
      return prev?.installation === params?.installation && prev?.device_id === params?.device_id && prev?.user_ref === params?.user_ref ? previous : undefined
    },
    staleTime: 5 * MINUTE,
    gcTime: 30 * MINUTE,
    enabled: isAdmin && (options.enabled ?? true),
  })
}
