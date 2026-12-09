import { useEffect } from "react"
import { useNavigate } from "react-router"
import {
  PiArchiveBold,
  PiChartBarBold,
  PiDatabaseBold,
  PiPlusBold,
  PiTrayBold,
  PiUsersThreeBold,
} from "react-icons/pi"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { PriorityBadge } from "@/components/tickets/TicketBadges"
import { useAuth } from "@/hooks/useAuth"
import { useTickets } from "@/hooks/useTickets"

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Busca rápida (Ctrl/⌘ + K): telas e chamados abertos */
export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { hasPermission } = useAuth()
  const isAdmin = hasPermission("ADMIN")
  const { data: tickets = [] } = useTickets(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, onOpenChange])

  const go = (to: string) => {
    onOpenChange(false)
    navigate(to)
  }

  const pages = [
    { label: "Novo chamado", icon: <PiPlusBold />, to: "/chamados/novo" },
    { label: "Painel", icon: <PiChartBarBold />, to: "/dashboard" },
    { label: "Chamados abertos", icon: <PiTrayBold />, to: "/chamados" },
    ...(isAdmin
      ? [
          { label: "Chamados arquivados", icon: <PiArchiveBold />, to: "/chamados?aba=arquivados" },
          { label: "Cadastros", icon: <PiDatabaseBold />, to: "/cadastros" },
          { label: "Usuários", icon: <PiUsersThreeBold />, to: "/usuarios" },
        ]
      : []),
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[15%] max-w-xl translate-y-0 overflow-hidden p-0 data-[state=closed]:slide-out-to-top-[10%] data-[state=open]:slide-in-from-top-[10%] [&>button]:hidden">
        <DialogTitle className="sr-only">Buscar</DialogTitle>
        <DialogDescription className="sr-only">Vá para uma tela ou abra um chamado pelo título, protocolo ou solicitante.</DialogDescription>
        <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pb-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-slate-500 [&_[cmdk-input]]:h-12">
          <CommandInput placeholder="Buscar chamado ou tela..." />
          <CommandList className="max-h-[min(420px,60dvh)]">
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandGroup heading="Ir para">
              {pages.map((page) => (
                <CommandItem key={page.to} value={page.label} onSelect={() => go(page.to)}>
                  <span className="text-slate-500" aria-hidden="true">
                    {page.icon}
                  </span>
                  {page.label}
                </CommandItem>
              ))}
            </CommandGroup>
            {tickets.length > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup heading="Chamados abertos">
                  {tickets.map((t) => (
                    <CommandItem
                      key={t.id}
                      value={t.id}
                      keywords={[t.titulo, t.protocolo, t.solicitante, t.departamento]}
                      onSelect={() => go(`/chamados/${t.id}`)}
                    >
                      <PriorityBadge priority={t.prioridade} className="w-[72px] justify-center" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-slate-800">{t.titulo}</span>
                        <span className="block truncate text-xs text-slate-500">
                          <span className="font-mono">{t.protocolo}</span> · {t.solicitante}
                        </span>
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
