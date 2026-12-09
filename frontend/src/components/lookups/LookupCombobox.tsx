import { useState } from "react"
import { PiCaretUpDownBold, PiCheckBold, PiPlusBold, PiXBold } from "react-icons/pi"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useLookup } from "@/hooks/useLookups"
import { LOOKUPS, lookupDetail, lookupName } from "@/lib/lookups"
import { cn } from "@/lib/utils"
import type { LookupKind } from "@/services/lookups"
import { QuickCreateDialog } from "./QuickCreateDialog"

interface LookupComboboxProps {
  kind: LookupKind
  id?: string
  value: string
  onChange: (id: string) => void
  placeholder: string
  /** Mostra "Remover seleção" quando o campo é opcional */
  clearable?: boolean
  invalid?: boolean
  /** Nome a exibir se o item escolhido não estiver na lista (ex.: inativado depois) */
  fallbackLabel?: string
}

/** Campo de escolha com busca e cadastro rápido (Popover + Command) */
export function LookupCombobox({
  kind,
  id,
  value,
  onChange,
  placeholder,
  clearable = false,
  invalid = false,
  fallbackLabel,
}: LookupComboboxProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const [creating, setCreating] = useState(false)
  const { items, isLoading } = useLookup(kind)
  const config = LOOKUPS[kind]

  const selected = items.find((item) => item.id === value)
  const label = selected ? lookupName(selected) : value ? fallbackLabel : undefined

  const choose = (next: string) => {
    onChange(next)
    setOpen(false)
    setSearch("")
  }

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            aria-invalid={invalid}
            className={cn(
              "w-full justify-between bg-white px-3 font-normal shadow-sm hover:bg-white",
              !label && "text-muted-foreground",
              invalid && "border-destructive",
            )}
          >
            <span className="flex min-w-0 items-baseline gap-2">
              {/* O nome tem prioridade: o detalhe encolhe primeiro */}
              <span className="max-w-full shrink-0 truncate">{label ?? placeholder}</span>
              {selected && lookupDetail(selected) && (
                <span className="hidden truncate text-xs text-muted-foreground sm:inline">{lookupDetail(selected)}</span>
              )}
            </span>
            <PiCaretUpDownBold className="text-slate-400" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[260px] p-0" align="start">
          <Command>
            <CommandInput placeholder={`Buscar ${config.singular}...`} value={search} onValueChange={setSearch} />
            <CommandList>
              <CommandEmpty>{isLoading ? "Carregando..." : "Nada encontrado."}</CommandEmpty>
              <CommandGroup>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.id}
                    keywords={[lookupName(item), lookupDetail(item)]}
                    onSelect={() => choose(item.id)}
                  >
                    <PiCheckBold className={cn("text-primary", item.id === value ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{lookupName(item)}</span>
                      {lookupDetail(item) && <span className="block truncate text-xs text-muted-foreground">{lookupDetail(item)}</span>}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  value="__novo__"
                  keywords={[search]}
                  onSelect={() => {
                    setOpen(false)
                    setCreating(true)
                  }}
                  className="text-primary data-[selected=true]:text-primary"
                >
                  <PiPlusBold aria-hidden="true" />
                  {search.trim() ? `Cadastrar "${search.trim()}"` : config.newLabel}
                </CommandItem>
                {clearable && value && (
                  <CommandItem value="__limpar__" keywords={[search]} onSelect={() => choose("")}>
                    <PiXBold aria-hidden="true" />
                    Remover seleção
                  </CommandItem>
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <QuickCreateDialog
        kind={kind}
        open={creating}
        onOpenChange={setCreating}
        initialName={search.trim()}
        onCreated={(item) => {
          onChange(item.id)
          setSearch("")
        }}
      />
    </>
  )
}
