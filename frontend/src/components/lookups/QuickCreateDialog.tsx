import axios from "axios"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useLookupMutations } from "@/hooks/useLookups"
import { useToast } from "@/hooks/useToast"
import { LOOKUPS, lookupName } from "@/lib/lookups"
import type { LookupItem, LookupKind } from "@/services/lookups"
import { LookupForm } from "./LookupForm"

interface QuickCreateDialogProps {
  kind: LookupKind
  open: boolean
  onOpenChange: (open: boolean) => void
  initialName?: string
  onCreated: (item: LookupItem) => void
}

/** Cadastro rápido sem sair do formulário do chamado */
export function QuickCreateDialog({ kind, open, onOpenChange, initialName, onCreated }: QuickCreateDialogProps) {
  const config = LOOKUPS[kind]
  const { create } = useLookupMutations(kind)
  const { showMessage } = useToast()
  const formId = `quick-${kind}`

  const handleSubmit = async (values: Record<string, string>) => {
    try {
      const item = await create.mutateAsync(values)
      showMessage(`Cadastro de "${lookupName(item)}" salvo.`, "success")
      onCreated(item)
      onOpenChange(false)
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : null
      showMessage(message || `Não foi possível cadastrar o ${config.singular}.`, "error")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{config.newLabel}</DialogTitle>
          <DialogDescription>Fica disponível para todos os chamados.</DialogDescription>
        </DialogHeader>
        {open && <LookupForm kind={kind} formId={formId} initialName={initialName} onSubmit={handleSubmit} />}
        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={create.isPending}>
            {create.isPending ? "Salvando..." : "Cadastrar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
