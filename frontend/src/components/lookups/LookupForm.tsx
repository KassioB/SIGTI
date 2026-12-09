import { useForm } from "react-hook-form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LOOKUPS, lookupDefaults } from "@/lib/lookups"
import { cn } from "@/lib/utils"
import type { LookupItem, LookupKind } from "@/services/lookups"

interface LookupFormProps {
  kind: LookupKind
  /** Id do <form>, para o botão de salvar ficar no rodapé do diálogo */
  formId: string
  item?: LookupItem | null
  /** Valor inicial do primeiro campo (ex.: o que foi digitado na busca) */
  initialName?: string
  onSubmit: (values: Record<string, string>) => void | Promise<void>
  className?: string
}

/** Campos de um cadastro (solicitante, categoria ou equipamento), todos obrigatórios. */
export function LookupForm({ kind, formId, item, initialName, onSubmit, className }: LookupFormProps) {
  const { fields } = LOOKUPS[kind]
  const defaults = lookupDefaults(kind, item)
  if (initialName && !item) defaults[fields[0].name] = initialName

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Record<string, string>>({ defaultValues: defaults })

  const submit = handleSubmit((values) =>
    onSubmit(Object.fromEntries(Object.entries(values).map(([key, value]) => [key, value.trim()]))),
  )

  return (
    <form id={formId} onSubmit={submit} className={cn("grid gap-4", className)} noValidate>
      {fields.map((field, index) => {
        const error = errors[field.name]
        const inputId = `${formId}-${field.name}`
        return (
          <div key={field.name} className="grid gap-1.5">
            <Label htmlFor={inputId}>{field.label}</Label>
            <Input
              id={inputId}
              placeholder={field.placeholder}
              autoFocus={index === 0}
              aria-invalid={!!error}
              aria-describedby={error ? `${inputId}-erro` : undefined}
              className={cn(error && "border-destructive focus-visible:border-destructive focus-visible:ring-destructive/10")}
              {...register(field.name, {
                validate: (value) => value.trim().length > 0 || `Informe ${field.label.toLowerCase()}.`,
              })}
            />
            {error && (
              <p id={`${inputId}-erro`} className="text-xs font-medium text-destructive">
                {error.message}
              </p>
            )}
          </div>
        )
      })}
    </form>
  )
}
