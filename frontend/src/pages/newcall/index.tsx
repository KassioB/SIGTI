import { useEffect, useState, type DragEvent, type ReactNode } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { Link, useNavigate } from "react-router"
import axios from "axios"
import { PiCloudArrowUpBold, PiFileBold, PiXBold } from "react-icons/pi"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { LookupCombobox } from "@/components/lookups/LookupCombobox"
import { PageBody, PageHeader } from "@/components/PageHeader"
import { useLookup } from "@/hooks/useLookups"
import { useTicketMutations } from "@/hooks/useTicketMutations"
import { useToast } from "@/hooks/useToast"
import { formatDayTime, formatDuration } from "@/lib/format"
import { CLASSIFICATIONS, PRIORITIES, PRIORITY_META, type Priority } from "@/lib/ticket-meta"
import { cn } from "@/lib/utils"

type FormValues = {
  titulo: string
  descricao: string
  classificacao: string
  prioridade: Priority
  requesterId: string
  categoryId: string
  equipmentId: string
}

/** Mesmo limite do upload no backend (lib/multer.ts) */
const MAX_FILE_MB = 5
const errorClass = "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/10"

function Field({ label, htmlFor, error, hint, children }: { label: string; htmlFor: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={htmlFor}>{label}</Label>
        {hint && <span className="text-xs text-slate-400">{hint}</span>}
      </div>
      {children}
      {error && <p className="text-xs font-medium text-destructive">{error}</p>}
    </div>
  )
}

const NewCall = () => {
  const navigate = useNavigate()
  const { showMessage } = useToast()
  const { createTicket } = useTicketMutations()
  const { items: requesters } = useLookup("requesters")
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  // Relógio do prazo estimado, atualizado a cada 30 s
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: { titulo: "", descricao: "", classificacao: "", prioridade: "Média", requesterId: "", categoryId: "", equipmentId: "" },
  })

  const prioridade = useWatch({ control, name: "prioridade" })
  const requesterId = useWatch({ control, name: "requesterId" })
  const requester = requesters.find((r) => r.id === requesterId)
  const slaHours = PRIORITY_META[prioridade].slaHours
  const dueAt = new Date(now + slaHours * 3_600_000)

  const pickFile = (picked: File | undefined) => {
    if (!picked) return
    if (picked.size > MAX_FILE_MB * 1024 * 1024) {
      showMessage(`O anexo pode ter até ${MAX_FILE_MB} MB.`, "error")
      return
    }
    setFile(picked)
  }

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault()
    setDragging(false)
    pickFile(event.dataTransfer.files[0])
  }

  const onSubmit = async (values: FormValues) => {
    if (!requester) {
      showMessage("Não encontrei o solicitante escolhido. Escolha de novo.", "error")
      return
    }
    const formData = new FormData()
    formData.append("protocolo", new Date().toISOString().replace(/\D/g, "").slice(0, 17))
    formData.append("titulo", values.titulo.trim())
    formData.append("descricao", values.descricao.trim())
    formData.append("classificacao", values.classificacao)
    formData.append("prioridade", values.prioridade)
    formData.append("requesterId", values.requesterId)
    formData.append("solicitante", requester.nome)
    formData.append("departamento", requester.setor)
    // Opcionais só vão quando escolhidos
    if (values.categoryId) formData.append("categoryId", values.categoryId)
    if (values.equipmentId) formData.append("equipmentId", values.equipmentId)
    if (file) formData.append("anexo", file)

    try {
      const created = await createTicket.mutateAsync(formData)
      showMessage(`Chamado ${created.protocolo} aberto.`, "success")
      navigate(`/chamados/${created.id}`)
    } catch (error) {
      const message = axios.isAxiosError(error) ? error.response?.data?.error : null
      showMessage(message || "Não foi possível abrir o chamado. Tente de novo.", "error")
    }
  }

  return (
    <div className="min-h-full">
      <PageHeader title="Novo chamado" description="Descreva o problema e quem precisa de ajuda. O prazo começa a contar quando o chamado é aberto." />

      <PageBody>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">O que aconteceu</CardTitle>
                <CardDescription>Um título curto ajuda a achar o chamado depois.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5">
                <Field label="Título" htmlFor="titulo" error={errors.titulo?.message}>
                  <Input
                    id="titulo"
                    placeholder="Ex.: Impressora da recepção não imprime"
                    aria-invalid={!!errors.titulo}
                    className={cn(errors.titulo && errorClass)}
                    {...register("titulo", { validate: (v) => v.trim().length > 0 || "Informe um título." })}
                  />
                </Field>

                <Field label="Descrição" htmlFor="descricao" error={errors.descricao?.message}>
                  <Textarea
                    id="descricao"
                    rows={5}
                    placeholder="O que a pessoa estava fazendo, o que apareceu na tela e desde quando acontece."
                    aria-invalid={!!errors.descricao}
                    className={cn(errors.descricao && errorClass)}
                    {...register("descricao", { validate: (v) => v.trim().length > 0 || "Descreva o problema." })}
                  />
                </Field>

                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Classificação" htmlFor="classificacao" error={errors.classificacao?.message}>
                    <Controller
                      control={control}
                      name="classificacao"
                      rules={{ required: "Escolha a classificação." }}
                      render={({ field }) => (
                        <Select value={field.value} onValueChange={field.onChange}>
                          <SelectTrigger id="classificacao" aria-invalid={!!errors.classificacao} className={cn(errors.classificacao && "border-destructive")}>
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
                  </Field>

                  <Field label="Anexo" htmlFor="anexo" hint={`Imagem ou PDF, até ${MAX_FILE_MB} MB`}>
                    {file ? (
                      <div className="flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-1 text-sm">
                        <PiFileBold className="shrink-0 text-slate-500" aria-hidden="true" />
                        <span className="min-w-0 flex-1 truncate font-medium text-slate-700" title={file.name}>
                          {file.name}
                        </span>
                        <span className="shrink-0 text-xs tabular-nums text-slate-400">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
                        <Button type="button" variant="ghost" size="sm" className="w-8 px-0" onClick={() => setFile(null)} aria-label="Remover anexo">
                          <PiXBold aria-hidden="true" />
                        </Button>
                      </div>
                    ) : (
                      <label
                        htmlFor="anexo"
                        onDragOver={(e) => {
                          e.preventDefault()
                          setDragging(true)
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={onDrop}
                        className={cn(
                          "flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-dashed px-3 text-sm transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/10",
                          dragging ? "border-primary bg-primary/5 text-primary" : "border-slate-300 bg-white text-slate-500 hover:border-slate-400",
                        )}
                      >
                        <PiCloudArrowUpBold className="shrink-0" aria-hidden="true" />
                        <span className="truncate">
                          Arraste ou <span className="font-semibold text-primary">escolha um arquivo</span>
                        </span>
                        <input id="anexo" type="file" accept="image/*,.pdf" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
                      </label>
                    )}
                  </Field>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-4">
                <CardTitle className="text-base">Quem pediu e onde</CardTitle>
                <CardDescription>Não achou na lista? Cadastre pela própria busca.</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Field label="Solicitante" htmlFor="solicitante" error={errors.requesterId?.message}>
                    <Controller
                      control={control}
                      name="requesterId"
                      rules={{ required: "Escolha quem pediu ajuda." }}
                      render={({ field }) => (
                        <LookupCombobox
                          kind="requesters"
                          id="solicitante"
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Buscar pelo nome ou setor"
                          invalid={!!errors.requesterId}
                        />
                      )}
                    />
                  </Field>
                </div>
                <Field label="Categoria" htmlFor="categoria" hint="Opcional">
                  <Controller
                    control={control}
                    name="categoryId"
                    render={({ field }) => (
                      <LookupCombobox kind="categories" id="categoria" value={field.value} onChange={field.onChange} placeholder="Escolha a categoria" clearable />
                    )}
                  />
                </Field>
                <Field label="Equipamento" htmlFor="equipamento" hint="Opcional">
                  <Controller
                    control={control}
                    name="equipmentId"
                    render={({ field }) => (
                      <LookupCombobox kind="equipments" id="equipamento" value={field.value} onChange={field.onChange} placeholder="Escolha o equipamento" clearable />
                    )}
                  />
                </Field>
              </CardContent>
            </Card>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Prioridade</CardTitle>
                <CardDescription>Define o prazo de atendimento.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Controller
                  control={control}
                  name="prioridade"
                  render={({ field }) => (
                    <div role="radiogroup" aria-label="Prioridade" className="grid gap-1.5">
                      {PRIORITIES.map((p) => {
                        const meta = PRIORITY_META[p]
                        const checked = field.value === p
                        return (
                          <button
                            key={p}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            onClick={() => field.onChange(p)}
                            className={cn(
                              "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20",
                              checked ? "border-primary bg-primary/5" : "border-slate-200 hover:border-slate-300 hover:bg-slate-50",
                            )}
                          >
                            <span className={cn("size-2.5 shrink-0 rounded-full", meta.dot)} aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="block text-sm font-semibold text-slate-900">{p}</span>
                              <span className="block truncate text-xs text-slate-500">{meta.hint}</span>
                            </span>
                            <span className={cn("text-xs font-semibold tabular-nums", checked ? "text-primary" : "text-slate-400")}>
                              {formatDuration(meta.slaHours)}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                />
                <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-sm">
                  <span className="text-slate-500">Prazo de atendimento: </span>
                  <span className="font-semibold text-slate-900">{formatDayTime(dueAt)}</span>
                </div>
              </CardContent>
            </Card>

            <div className="flex flex-col-reverse gap-2 sm:flex-row lg:flex-col">
              <Button type="button" variant="outline" className="sm:flex-1 lg:flex-none" asChild>
                <Link to="/chamados">Cancelar</Link>
              </Button>
              <Button type="submit" className="sm:flex-1 lg:order-first lg:flex-none" disabled={isSubmitting}>
                {isSubmitting ? "Abrindo..." : "Abrir chamado"}
              </Button>
            </div>
          </aside>
        </form>
      </PageBody>
    </div>
  )
}

export default NewCall
