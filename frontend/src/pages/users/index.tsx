import { useEffect, useMemo, useState, type ReactNode } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useSearchParams } from "react-router"
import { Controller, useForm } from "react-hook-form"
import axios from "axios"
import {
  PiDotsThreeBold,
  PiEyeBold,
  PiEyeSlashBold,
  PiLockSimpleBold,
  PiMagnifyingGlassBold,
  PiPencilSimpleBold,
  PiPlusBold,
  PiTrashBold,
  PiUsersBold,
  PiWarningCircleBold,
} from "react-icons/pi"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState } from "@/components/EmptyState"
import { FacetFilter } from "@/components/FacetFilter"
import { PageBody, PageHeader } from "@/components/PageHeader"
import { useAuth } from "@/hooks/useAuth"
import { useToast } from "@/hooks/useToast"
import { cn } from "@/lib/utils"
import { createUser, deleteUser, getUsers, updateUser, type NewUser } from "@/services/users"
import type { UserT } from "@/types"
import { getInitials } from "@/utils/initials"

const SETORES: Record<UserT["setor"], { label: string; hint: string; badge: string }> = {
  ADMIN: { label: "Administrador", hint: "Acesso completo: cadastros, usuários e arquivados", badge: "bg-primary/10 text-primary-dark" },
  GESTAO: { label: "Gestão", hint: "Abre e acompanha chamados", badge: "bg-slate-100 text-slate-600" },
}

const errorMessage = (error: unknown, fallback: string) =>
  (axios.isAxiosError(error) && error.response?.data?.error) || fallback

export default function Users() {
  const queryClient = useQueryClient()
  const { showMessage } = useToast()
  const { user: me } = useAuth()
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState("")
  const [debounced, setDebounced] = useState("")
  const [setores, setSetores] = useState<string[]>([])
  const [editing, setEditing] = useState<UserT | "novo" | null>(() => (params.get("novo") ? "novo" : null))
  const [removing, setRemoving] = useState<UserT | null>(null)

  // Atalho antigo (/cadastro-usuario) chega com ?novo=1: abre o painel e limpa a URL
  useEffect(() => {
    if (params.has("novo")) setParams({}, { replace: true })
  }, [params, setParams])

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(search.trim()), 300)
    return () => clearTimeout(timer)
  }, [search])

  const { data: users = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["users", debounced],
    queryFn: () => getUsers({ nome: debounced }),
    placeholderData: (previous) => previous,
  })

  const visible = useMemo(() => users.filter((u) => setores.length === 0 || setores.includes(u.setor)), [users, setores])
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["users"] })

  const remove = useMutation({
    mutationFn: (id: string) => deleteUser(id),
    onSuccess: () => {
      showMessage("Usuário removido.", "success")
      setRemoving(null)
      refresh()
    },
    onError: (error) => showMessage(errorMessage(error, "Não foi possível remover o usuário."), "error"),
  })

  return (
    <div className="min-h-full">
      <PageHeader
        title="Usuários"
        description="Quem acessa o Atendo e o que cada pessoa pode fazer."
        actions={
          <Button onClick={() => setEditing("novo")}>
            <PiPlusBold aria-hidden="true" />
            Novo usuário
          </Button>
        }
      />

      <PageBody className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <PiMagnifyingGlassBold className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar pelo nome" aria-label="Buscar usuários" className="pl-9" />
          </div>
          <FacetFilter
            title="Perfil"
            selected={setores}
            onChange={setSetores}
            options={(Object.keys(SETORES) as UserT["setor"][]).map((s) => ({
              value: s,
              label: SETORES[s].label,
              count: users.filter((u) => u.setor === s).length,
            }))}
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {isError ? (
            <EmptyState
              tone="error"
              icon={<PiWarningCircleBold />}
              title="Não foi possível carregar os usuários"
              description="Verifique a conexão e tente de novo."
              action={<Button variant="outline" onClick={() => refetch()}>Tentar de novo</Button>}
            />
          ) : isLoading ? (
            <ListSkeleton />
          ) : visible.length === 0 ? (
            <EmptyState
              icon={<PiUsersBold />}
              title={debounced || setores.length ? "Ninguém encontrado" : "Nenhum usuário"}
              description={debounced || setores.length ? "Tente outro nome ou outro perfil." : "Crie a primeira conta de acesso."}
            />
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="pl-5">Usuário</TableHead>
                      <TableHead className="hidden lg:table-cell">Contato</TableHead>
                      <TableHead className="w-[150px]">Perfil</TableHead>
                      <TableHead className="w-[110px]">Situação</TableHead>
                      <TableHead className="w-[60px] pr-5">
                        <span className="sr-only">Ações</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((u) => (
                      <TableRow key={u.id}>
                        <TableCell className="pl-5">
                          <UserName user={u} isMe={u.id === me?.id} />
                        </TableCell>
                        <TableCell className="hidden max-w-[260px] lg:table-cell">
                          <span className="block truncate text-slate-700">{u.email || <span className="text-slate-400">Sem e-mail</span>}</span>
                          {(u.departamento || u.cargo) && (
                            <span className="block truncate text-xs text-slate-500">{[u.cargo, u.departamento].filter(Boolean).join(" · ")}</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <SetorBadge setor={u.setor} />
                        </TableCell>
                        <TableCell>
                          {u.ativo ? (
                            <span className="text-sm text-slate-600">Ativo</span>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Inativo</span>
                          )}
                        </TableCell>
                        <TableCell className="pr-5 text-right">
                          <RowActions user={u} isMe={u.id === me?.id} onEdit={() => setEditing(u)} onRemove={() => setRemoving(u)} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <ul className="divide-y divide-slate-100 md:hidden">
                {visible.map((u) => (
                  <li key={u.id} className="flex items-center gap-3 px-4 py-3">
                    <div className="min-w-0 flex-1">
                      <UserName user={u} isMe={u.id === me?.id} />
                      <p className="mt-1.5 flex items-center gap-2 pl-11">
                        <SetorBadge setor={u.setor} />
                        {!u.ativo && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500">Inativo</span>}
                      </p>
                    </div>
                    <RowActions user={u} isMe={u.id === me?.id} onEdit={() => setEditing(u)} onRemove={() => setRemoving(u)} />
                  </li>
                ))}
              </ul>

              <footer className="border-t border-slate-100 px-5 py-3 text-sm tabular-nums text-slate-500">
                {visible.length} {visible.length === 1 ? "usuário" : "usuários"}
              </footer>
            </>
          )}
        </div>
      </PageBody>

      <Sheet open={editing !== null} onOpenChange={(open) => !open && setEditing(null)}>
        <SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-md">
          <SheetHeader className="border-b border-slate-200 px-6 pb-4 pt-6 text-left">
            <SheetTitle>{editing === "novo" ? "Novo usuário" : "Editar usuário"}</SheetTitle>
            <SheetDescription>
              {editing === "novo" ? "A pessoa entra com o usuário e a senha definidos aqui." : "Deixe a senha em branco para manter a atual."}
            </SheetDescription>
          </SheetHeader>
          {editing && (
            <UserForm
              key={editing === "novo" ? "novo" : editing.id}
              user={editing === "novo" ? null : editing}
              onCancel={() => setEditing(null)}
              onSaved={() => {
                setEditing(null)
                refresh()
              }}
            />
          )}
        </SheetContent>
      </Sheet>

      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover {removing?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>
              A conta deixa de existir e a pessoa perde o acesso. Para só bloquear o acesso, edite e marque como inativa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault()
                if (removing) remove.mutate(removing.id)
              }}
              disabled={remove.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {remove.isPending ? "Removendo..." : "Remover usuário"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

function UserName({ user, isMe }: { user: UserT; isMe: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar className="size-8">
        <AvatarFallback>{getInitials(user.nome)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 truncate font-medium text-slate-900">
          <span className="truncate">{user.nome}</span>
          {isMe && <span className="shrink-0 text-xs font-normal text-slate-400">(você)</span>}
          {user.protegido && !isMe && (
            <PiLockSimpleBold className="shrink-0 text-slate-400" aria-label="Conta protegida" title="Conta protegida: não pode ser alterada" />
          )}
        </p>
        <p className="truncate text-xs text-slate-500">@{user.username}</p>
      </div>
    </div>
  )
}

function SetorBadge({ setor }: { setor: UserT["setor"] }) {
  return <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold", SETORES[setor].badge)}>{SETORES[setor].label}</span>
}

function RowActions({ user, isMe, onEdit, onRemove }: { user: UserT; isMe: boolean; onEdit: () => void; onRemove: () => void }) {
  const locked = !!user.protegido
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="w-9 px-0" aria-label={`Ações de ${user.nome}`}>
          <PiDotsThreeBold className="!size-5" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {locked && <p className="px-2 py-1.5 text-xs text-slate-500">Conta protegida: não pode ser alterada.</p>}
        <DropdownMenuItem onSelect={onEdit} disabled={locked}>
          <PiPencilSimpleBold aria-hidden="true" />
          Editar
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={onRemove}
          disabled={locked || isMe}
          className="text-destructive focus:bg-critical-soft focus:text-destructive"
        >
          <PiTrashBold aria-hidden="true" />
          Remover
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type FormValues = {
  nome: string
  username: string
  email: string
  departamento: string
  cargo: string
  setor: UserT["setor"] | ""
  password: string
  confirmar: string
  ativo: boolean
}

const errorClass = "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/10"

function UserForm({ user, onCancel, onSaved }: { user: UserT | null; onCancel: () => void; onSaved: () => void }) {
  const { showMessage } = useToast()
  const isNew = user === null
  const [showPassword, setShowPassword] = useState(false)
  const {
    register,
    control,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    defaultValues: {
      nome: user?.nome ?? "",
      username: user?.username ?? "",
      email: user?.email ?? "",
      departamento: user?.departamento ?? "",
      cargo: user?.cargo ?? "",
      setor: user?.setor ?? "",
      password: "",
      confirmar: "",
      ativo: user?.ativo ?? true,
    },
  })

  const onSubmit = async (values: FormValues) => {
    const common = {
      nome: values.nome.trim(),
      email: values.email.trim() || undefined,
      departamento: values.departamento.trim() || undefined,
      cargo: values.cargo.trim() || undefined,
      setor: values.setor as UserT["setor"],
    }
    try {
      if (isNew) {
        const payload: NewUser = { ...common, username: values.username.trim(), password: values.password }
        await createUser(payload)
        showMessage(`Conta de ${common.nome} criada.`, "success")
      } else {
        await updateUser(user.id, { ...common, ativo: values.ativo, ...(values.password && { password: values.password }) })
        showMessage("Alterações salvas.", "success")
      }
      onSaved()
    } catch (error) {
      showMessage(errorMessage(error, "Não foi possível salvar o usuário."), "error")
    }
  }

  const field = (name: keyof FormValues, label: string, input: ReactNode, hint?: string) => (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={`usuario-${name}`}>{label}</Label>
        {hint && <span className="text-xs text-slate-400">{hint}</span>}
      </div>
      {input}
      {errors[name] && <p className="text-xs font-medium text-destructive">{errors[name]?.message}</p>}
    </div>
  )

  return (
    <>
      <form id="usuario-form" onSubmit={handleSubmit(onSubmit)} noValidate className="grid flex-1 content-start gap-4 overflow-y-auto px-6 py-5">
        {field(
          "nome",
          "Nome",
          <Input
            id="usuario-nome"
            autoFocus
            placeholder="Nome completo"
            className={cn(errors.nome && errorClass)}
            {...register("nome", { validate: (v) => v.trim().length > 0 || "Informe o nome." })}
          />,
        )}

        {isNew ? (
          field(
            "username",
            "Usuário",
            <Input
              id="usuario-username"
              placeholder="nome.sobrenome"
              autoComplete="off"
              className={cn(errors.username && errorClass)}
              {...register("username", {
                required: "Informe o usuário.",
                minLength: { value: 3, message: "Use pelo menos 3 caracteres." },
                pattern: { value: /^[a-zA-Z0-9._-]+$/, message: "Só letras, números, ponto, hífen e sublinhado." },
              })}
            />,
            "Usado para entrar",
          )
        ) : (
          <div className="grid gap-1.5">
            <span className="text-sm font-medium">Usuário</span>
            <p className="flex h-10 items-center rounded-xl bg-slate-50 px-3 text-sm text-slate-600">@{user.username}</p>
          </div>
        )}

        {field(
          "setor",
          "Perfil",
          <Controller
            control={control}
            name="setor"
            rules={{ required: "Escolha o perfil." }}
            render={({ field: f }) => (
              <Select value={f.value} onValueChange={f.onChange}>
                <SelectTrigger id="usuario-setor" className={cn(errors.setor && "border-destructive")}>
                  <SelectValue placeholder="Escolha" />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SETORES) as UserT["setor"][]).map((s) => (
                    <SelectItem key={s} value={s}>
                      <span className="block font-medium">{SETORES[s].label}</span>
                      <span className="block text-xs text-slate-500">{SETORES[s].hint}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />,
        )}

        {field(
          "email",
          "E-mail",
          <Input
            id="usuario-email"
            type="email"
            placeholder="nome@empresa.com.br"
            className={cn(errors.email && errorClass)}
            {...register("email", { pattern: { value: /^\S+@\S+\.\S+$/, message: "E-mail inválido." } })}
          />,
          "Opcional",
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {field("cargo", "Cargo", <Input id="usuario-cargo" placeholder="Ex.: Analista" {...register("cargo")} />, "Opcional")}
          {field("departamento", "Departamento", <Input id="usuario-departamento" placeholder="Ex.: TI" {...register("departamento")} />, "Opcional")}
        </div>

        {field(
          "password",
          isNew ? "Senha" : "Nova senha",
          <div className="relative">
            <Input
              id="usuario-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder={isNew ? "Pelo menos 8 caracteres" : "Em branco mantém a atual"}
              className={cn("pr-11", errors.password && errorClass)}
              {...register("password", {
                required: isNew ? "Defina uma senha." : false,
                minLength: { value: 8, message: "Use pelo menos 8 caracteres." },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            >
              {showPassword ? <PiEyeSlashBold aria-hidden="true" /> : <PiEyeBold aria-hidden="true" />}
            </button>
          </div>,
        )}

        {isNew &&
          field(
            "confirmar",
            "Confirmar senha",
            <Input
              id="usuario-confirmar"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className={cn(errors.confirmar && errorClass)}
              {...register("confirmar", { validate: (v) => v === getValues("password") || "As senhas não conferem." })}
            />,
          )}

        {!isNew && (
          <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 px-4 py-3">
            <div>
              <Label htmlFor="usuario-ativo">Acesso ativo</Label>
              <p className="text-xs text-slate-500">Desligado, a pessoa não consegue entrar.</p>
            </div>
            <Controller
              control={control}
              name="ativo"
              render={({ field: f }) => <Switch id="usuario-ativo" checked={f.value} onCheckedChange={f.onChange} />}
            />
          </div>
        )}
      </form>
      <SheetFooter className="gap-2 border-t border-slate-200 px-6 py-4 sm:gap-0">
        <Button variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" form="usuario-form" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : isNew ? "Criar usuário" : "Salvar"}
        </Button>
      </SheetFooter>
    </>
  )
}

function ListSkeleton() {
  return (
    <div className="divide-y divide-slate-100" aria-label="Carregando usuários">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-5 py-3.5">
          <Skeleton className="size-8 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/4" />
            <Skeleton className="h-3 w-1/6" />
          </div>
          <Skeleton className="h-5 w-24 rounded-full" />
        </div>
      ))}
    </div>
  )
}
