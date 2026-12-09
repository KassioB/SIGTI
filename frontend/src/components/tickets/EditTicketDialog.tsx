import axios from "axios"
import { Controller, useForm } from "react-hook-form"
import { LookupCombobox } from "@/components/lookups/LookupCombobox"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useTicketMutations } from "@/hooks/useTicketMutations"
import { useToast } from "@/hooks/useToast"
import { CLASSIFICATIONS } from "@/lib/ticket-meta"
import { cn } from "@/lib/utils"
import type { TaskT, TicketEdit } from "@/types"

type Values = {
  titulo: string
  descricao: string
  classificacao: string
  requesterId: string
  categoryId: string
  equipmentId: string
}

const fromTicket = (ticket: TaskT): Values => ({
  titulo: ticket.titulo,
  descricao: ticket.descricao,
  classificacao: ticket.classificacao ?? "",
  requesterId: ticket.requesterId ?? "",
  categoryId: ticket.categoryId ?? "",
  equipmentId: ticket.equipmentId ?? "",
})

interface EditTicketDialogProps {
  ticket: TaskT
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditTicketDialog({ ticket, open, onOpenChange }: EditTicketDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar chamado</DialogTitle>
          <DialogDescription>Status e prioridade mudam direto no painel do chamado.</DialogDescription>
        </DialogHeader>
        {open && <EditTicketForm ticket={ticket} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  )
}

const errorClass = "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/10"

function EditTicketForm({ ticket, onDone }: { ticket: TaskT; onDone: () => void }) {
  const { updateTicket } = useTicketMutations()
  const { showMessage } = useToast()
  const initial = fromTicket(ticket)
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({ defaultValues: initial })

  const onSubmit = async (values: Values) => {
    const changes: TicketEdit = {}
    const titulo = values.titulo.trim()
    const descricao = values.descricao.trim()
    if (titulo !== initial.titulo) changes.titulo = titulo
    if (descricao !== initial.descricao) changes.descricao = descricao
    if (values.classificacao && values.classificacao !== initial.classificacao) changes.classificacao = values.classificacao
    if (values.requesterId && values.requesterId !== initial.requesterId) changes.requesterId = values.requesterId
    if (values.categoryId !== initial.categoryId) changes.categoryId = values.categoryId || null
    if (values.equipmentId !== initial.equipmentId) changes.equipmentId = values.equipmentId || null

    if (Object.keys(changes).length === 0) return onDone()

    try {
      await updateTicket.mutateAsync({ id: ticket.id, changes })
      showMessage("Chamado atualizado.", "success")
      onDone()
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : null
      showMessage(message || "Não foi possível salvar as alterações.", "error")
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor="edit-titulo">Título</Label>
        <Input
          id="edit-titulo"
          aria-invalid={!!errors.titulo}
          className={cn(errors.titulo && errorClass)}
          {...register("titulo", { validate: (v) => v.trim().length > 0 || "Informe o título." })}
        />
        {errors.titulo && <p className="text-xs font-medium text-destructive">{errors.titulo.message}</p>}
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor="edit-descricao">Descrição</Label>
        <Textarea
          id="edit-descricao"
          rows={5}
          aria-invalid={!!errors.descricao}
          className={cn(errors.descricao && errorClass)}
          {...register("descricao", { validate: (v) => v.trim().length > 0 || "Descreva o problema." })}
        />
        {errors.descricao && <p className="text-xs font-medium text-destructive">{errors.descricao.message}</p>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="edit-classificacao">Classificação</Label>
          <Controller
            control={control}
            name="classificacao"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="edit-classificacao">
                  <SelectValue placeholder="Escolha" />
                </SelectTrigger>
                <SelectContent>
                  {CLASSIFICATIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="edit-solicitante">Solicitante</Label>
          <Controller
            control={control}
            name="requesterId"
            render={({ field }) => (
              <LookupCombobox
                kind="requesters"
                id="edit-solicitante"
                value={field.value}
                onChange={field.onChange}
                placeholder={ticket.solicitante}
                fallbackLabel={ticket.requester?.nome ?? ticket.solicitante}
              />
            )}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="edit-categoria">Categoria</Label>
          <Controller
            control={control}
            name="categoryId"
            render={({ field }) => (
              <LookupCombobox
                kind="categories"
                id="edit-categoria"
                value={field.value}
                onChange={field.onChange}
                placeholder="Sem categoria"
                clearable
                fallbackLabel={ticket.category?.descricao}
              />
            )}
          />
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <Label htmlFor="edit-equipamento">Equipamento</Label>
          <Controller
            control={control}
            name="equipmentId"
            render={({ field }) => (
              <LookupCombobox
                kind="equipments"
                id="edit-equipamento"
                value={field.value}
                onChange={field.onChange}
                placeholder="Nenhum"
                clearable
                fallbackLabel={ticket.equipment?.nome}
              />
            )}
          />
        </div>
      </div>

      <DialogFooter className="gap-2 pt-2 sm:gap-0">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" disabled={updateTicket.isPending}>
          {updateTicket.isPending ? "Salvando..." : "Salvar alterações"}
        </Button>
      </DialogFooter>
    </form>
  )
}
