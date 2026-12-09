import type { ReactNode } from "react"
import { Link, useLocation, useNavigate } from "react-router"
import {
  PiChartBarBold,
  PiDatabaseBold,
  PiMagnifyingGlassBold,
  PiPlusBold,
  PiSignOutBold,
  PiTrayBold,
  PiUsersThreeBold,
} from "react-icons/pi"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"
import { useTickets } from "@/hooks/useTickets"
import { isMac } from "@/lib/platform"
import { cn } from "@/lib/utils"
import type { Setor } from "@/services/auth"
import { getInitials } from "@/utils/initials"
import { Brand } from "../Brand"

export const SIDEBAR_WIDTH = 248

type NavItem = {
  title: string
  icon: ReactNode
  to: string
  allowed?: Setor[]
  /** Mostra a quantidade de chamados abertos */
  count?: boolean
}

const SECTIONS: { label: string; items: NavItem[] }[] = [
  {
    label: "Atendimento",
    items: [
      { title: "Painel", icon: <PiChartBarBold />, to: "/dashboard" },
      { title: "Chamados", icon: <PiTrayBold />, to: "/chamados", count: true },
    ],
  },
  {
    label: "Administração",
    items: [
      { title: "Cadastros", icon: <PiDatabaseBold />, to: "/cadastros", allowed: ["ADMIN"] },
      { title: "Usuários", icon: <PiUsersThreeBold />, to: "/usuarios", allowed: ["ADMIN"] },
    ],
  },
]

const SETOR_LABEL: Record<Setor, string> = { ADMIN: "Administrador", GESTAO: "Gestão" }

interface SidebarProps {
  onOpenSearch: () => void
  /** Chamado ao navegar (fecha a gaveta no celular) */
  onNavigate?: () => void
}

/** Conteúdo da barra lateral escura; a mesma no desktop e na gaveta do celular */
const Sidebar = ({ onOpenSearch, onNavigate }: SidebarProps) => {
  const { user, hasPermission, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { data: openTickets } = useTickets(false)

  const sections = SECTIONS.map((section) => ({
    ...section,
    items: section.items.filter((item) => !item.allowed || hasPermission(...item.allowed)),
  })).filter((section) => section.items.length > 0)

  const isActive = (to: string) => {
    if (to === "/chamados") return pathname.startsWith("/chamados") && !pathname.startsWith("/chamados/novo")
    return pathname.startsWith(to)
  }

  const handleLogout = async () => {
    await logout()
    navigate("/login")
  }

  return (
    <nav className="flex h-full flex-col bg-ink text-white" aria-label="Navegação principal">
      <div className="flex h-16 shrink-0 items-center px-5">
        <Link to="/dashboard" onClick={onNavigate} className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30">
          <Brand size={30} tone="light" />
        </Link>
      </div>

      <div className="space-y-2 px-3">
        <Button asChild className="w-full justify-start shadow-sm shadow-black/20">
          <Link to="/chamados/novo" onClick={onNavigate}>
            <PiPlusBold aria-hidden="true" />
            Novo chamado
          </Link>
        </Button>
        <button
          type="button"
          onClick={onOpenSearch}
          className="flex h-10 w-full items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white/55 transition-colors hover:bg-white/10 hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
        >
          <PiMagnifyingGlassBold aria-hidden="true" />
          <span className="flex-1 text-left">Buscar</span>
          <kbd className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-sans text-[11px] text-white/50">
            {isMac ? "⌘" : "Ctrl"} K
          </kbd>
        </button>
      </div>

      <div className="mt-5 flex-1 space-y-6 overflow-y-auto px-3 pb-4">
        {sections.map((section) => (
          <div key={section.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/35">{section.label}</p>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = isActive(item.to)
                return (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      onClick={onNavigate}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex h-9 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30",
                        active ? "bg-white/[0.08] text-white" : "text-white/60 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {active && <span className="absolute -left-3 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-accent" aria-hidden="true" />}
                      <span className={cn("text-[18px]", active ? "text-white" : "text-white/50")} aria-hidden="true">
                        {item.icon}
                      </span>
                      <span className="flex-1">{item.title}</span>
                      {item.count && openTickets && (
                        <span className="rounded-full bg-white/10 px-2 py-px text-xs tabular-nums text-white/70">{openTickets.length}</span>
                      )}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </div>

      {user && (
        <div className="flex shrink-0 items-center gap-3 border-t border-white/10 px-4 py-3">
          <Avatar className="size-8">
            <AvatarFallback className="bg-white/10 text-white">{getInitials(user.nome)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-white">{user.nome}</p>
            <p className="truncate text-xs text-white/45">{SETOR_LABEL[user.setor]}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-white/50 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            aria-label="Sair"
            title="Sair"
          >
            <PiSignOutBold aria-hidden="true" />
          </button>
        </div>
      )}
    </nav>
  )
}

export default Sidebar
