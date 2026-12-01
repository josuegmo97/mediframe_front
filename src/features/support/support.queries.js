import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as supportApi from '@/api/support.api'
import { useAuth } from '@/features/auth/auth-provider'
import { qk } from '@/lib/query-keys'

const MINUTE = 60_000
const EMPTY = []

export function useSupportMessagesQuery(options = {}) {
  const { isAdmin } = useAuth()
  return useQuery({
    queryKey: qk.support.list(),
    queryFn: supportApi.listSupportMessages,
    select: (data) => data?.messages ?? EMPTY,
    staleTime: 10 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && (options.enabled ?? true),
  })
}

export function useSupportMessageQuery(id) {
  const { isAdmin } = useAuth()
  const queryClient = useQueryClient()
  const listState = queryClient.getQueryState(qk.support.list())
  const cached = listState?.data?.messages?.find((message) => message._id === id)
  return useQuery({
    queryKey: qk.support.detail(id),
    queryFn: () => supportApi.getSupportMessage(id).then((data) => data.atc),
    initialData: cached,
    initialDataUpdatedAt: cached ? listState?.dataUpdatedAt : undefined,
    staleTime: 10 * MINUTE,
    gcTime: 60 * MINUTE,
    enabled: isAdmin && Boolean(id),
  })
}

export function useUpdateSupportStatus() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    mutationFn: ({ id, status }) => supportApi.updateSupportStatus(id, status),
    // El backend devuelve el mensaje bajo la clave `atc`
    onSuccess: ({ atc: message }) => {
      if (!message) return
      queryClient.setQueryData(qk.support.list(), (old) => (old ? { ...old, messages: (old.messages ?? []).map((m) => (m._id === message._id ? message : m)) } : old))
      queryClient.setQueryData(qk.support.detail(message._id), message)
    },
  })
}
