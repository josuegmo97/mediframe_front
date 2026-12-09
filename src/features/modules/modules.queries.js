import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/api/modules.api'
import { useAuth } from '@/features/auth/auth-provider'
import { qk } from '@/lib/query-keys'

const MINUTE = 60_000

/** Lista completa: { items, stats, timezone, server_now }. Se filtra en cliente. */
export function useLicenseModulesQuery(options = {}) {
  const { isAdmin } = useAuth()
  return useQuery({
    queryKey: qk.modules.list(),
    queryFn: api.listLicenseModules,
    staleTime: 2 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && (options.enabled ?? true),
  })
}

/**
 * Cambia un módulo (PATCH /licenses/:id/modules/:module). Actualiza la fila de la lista y el
 * `module_states` del detalle/lista de licencias, y refresca el consumo del dictado.
 * Variables: { licenseId, moduleKey, body }.
 */
export function useSetLicenseModule() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ licenseId, moduleKey, body }) => api.setLicenseModule(licenseId, moduleKey, body).then((data) => data.item),
    onSuccess: (item) => {
      if (!item?._id) return
      queryClient.setQueryData(qk.modules.list(), (old) => {
        if (!old?.items) return old
        const exists = old.items.some((row) => row._id === item._id)
        return { ...old, items: exists ? old.items.map((row) => (row._id === item._id ? item : row)) : [...old.items, item] }
      })
      const patchLicense = (license) => (license?._id === item._id ? { ...license, module_states: item.modules } : license)
      queryClient.setQueryData(qk.licenses.detail(item._id), patchLicense)
      queryClient.setQueryData(qk.licenses.list(), (old) => (old?.licenses ? { ...old, licenses: old.licenses.map(patchLicense) } : old))
      queryClient.invalidateQueries({ queryKey: qk.modules.list(), refetchType: 'none' })
      queryClient.invalidateQueries({ queryKey: qk.voiceReports.all, refetchType: 'none' })
    },
  })
}
