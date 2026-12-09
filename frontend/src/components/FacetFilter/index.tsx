import { PiCheckBold, PiPlusCircleBold } from "react-icons/pi"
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
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"

export type FacetOption = {
  value: string
  label: string
  count?: number
  /** Classe da bolinha de cor (ex.: bg-critical) */
  dot?: string
}

interface FacetFilterProps {
  title: string
  options: FacetOption[]
  selected: string[]
  onChange: (values: string[]) => void
  /** Mostra a busca quando há muitas opções */
  searchable?: boolean
}

/** Filtro de várias escolhas: tracejado quando vazio, com as escolhas à vista quando ativo */
export function FacetFilter({ title, options, selected, onChange, searchable = false }: FacetFilterProps) {
  const chosen = new Set(selected)
  const toggle = (value: string) => {
    const next = new Set(chosen)
    if (next.has(value)) next.delete(value)
    else next.add(value)
    onChange(options.map((o) => o.value).filter((v) => next.has(v)))
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn("bg-white", chosen.size === 0 ? "border-dashed text-slate-600" : "border-primary/40 text-slate-800")}
        >
          <PiPlusCircleBold className={chosen.size ? "text-primary" : "text-slate-400"} aria-hidden="true" />
          {title}
          {chosen.size > 0 && (
            <>
              <Separator orientation="vertical" className="mx-0.5 h-4" />
              {chosen.size > 2 ? (
                <span className="rounded-md bg-primary/10 px-1.5 py-px text-xs font-semibold text-primary">{chosen.size} escolhidos</span>
              ) : (
                options
                  .filter((o) => chosen.has(o.value))
                  .map((o) => (
                    <span key={o.value} className="max-w-[120px] truncate rounded-md bg-primary/10 px-1.5 py-px text-xs font-semibold text-primary">
                      {o.label}
                    </span>
                  ))
              )}
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-0" align="start">
        <Command>
          {searchable && <CommandInput placeholder={`Buscar ${title.toLowerCase()}...`} />}
          <CommandList>
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isChosen = chosen.has(option.value)
                return (
                  <CommandItem key={option.value} value={option.value} keywords={[option.label]} onSelect={() => toggle(option.value)}>
                    <span
                      className={cn(
                        "flex size-4 items-center justify-center rounded-[5px] border",
                        isChosen ? "border-primary bg-primary text-white" : "border-slate-300 bg-white",
                      )}
                      aria-hidden="true"
                    >
                      {isChosen && <PiCheckBold className="!size-3" />}
                    </span>
                    {option.dot && <span className={cn("size-2 rounded-full", option.dot)} aria-hidden="true" />}
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {option.count !== undefined && <span className="text-xs tabular-nums text-slate-400">{option.count}</span>}
                  </CommandItem>
                )
              })}
            </CommandGroup>
            {chosen.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => onChange([])} className="justify-center text-slate-600">
                    Limpar filtro
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
