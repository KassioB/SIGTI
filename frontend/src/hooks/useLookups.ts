import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { lookupsService, type LookupItemMap, type LookupKind } from "../services/lookups"

const NO_ITEMS: never[] = []

/** Lista de um cadastro. Sem `todos`, só os ativos (para escolher num formulário). */
export function useLookup<K extends LookupKind>(kind: K, todos = false, enabled = true) {
  const query = useQuery({
    queryKey: ["lookup", kind, todos ? "todos" : "ativos"],
    queryFn: () => lookupsService.list(kind, todos),
    enabled,
  })
  return { ...query, items: query.data ?? (NO_ITEMS as LookupItemMap[K][]) }
}

export function useLookupMutations<K extends LookupKind>(kind: K) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["lookup", kind] })

  const create = useMutation({
    mutationFn: (values: Record<string, string>) => lookupsService.create(kind, values),
    onSuccess: (item) => {
      // Já entra nas listas abertas, para o formulário do chamado achar o item na hora
      for (const scope of ["ativos", "todos"]) {
        queryClient.setQueryData<LookupItemMap[K][]>(["lookup", kind, scope], (old) => (old ? [...old, item] : old))
      }
      refresh()
    },
  })

  const update = useMutation({
    mutationFn: ({ id, values }: { id: string; values: Record<string, string | boolean> }) =>
      lookupsService.update(kind, id, values),
    onSuccess: () => {
      refresh()
      // Nome de solicitante, categoria ou equipamento aparece nos chamados
      queryClient.invalidateQueries({ queryKey: ["tickets"] })
    },
  })

  return { create, update }
}
