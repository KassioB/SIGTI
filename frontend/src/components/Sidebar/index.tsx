import { useLocation, Link, useNavigate } from "react-router";
import { MdOutlineViewKanban, MdOutlineDashboard, MdOutlineArchive, MdLogout, MdClose } from "react-icons/md";
import { IoMdAddCircleOutline } from "react-icons/io";
import { FaUserPlus, FaUsers } from "react-icons/fa";
import { useAuth } from "../../hooks/useAuth";
import type { Setor } from "../../services/auth";
import { Brand } from "../Brand";
import { getInitials } from "../../utils/initials";

export const SIDEBAR_WIDTH = 240;

type NavLink = {
  title: string;
  icon: React.ReactNode;
  to: string;
  allowedSetores?: Setor[];
  ariaLabel?: string;
};

type NavSection = {
  label: string;
  links: NavLink[];
};

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const sections: NavSection[] = [
  {
    label: "Atendimento",
    links: [
      { title: "Novo chamado", icon: <IoMdAddCircleOutline />, to: "/novochamado", ariaLabel: "Criar novo chamado" },
      { title: "Painel", icon: <MdOutlineDashboard />, to: "/dashboard", ariaLabel: "Ir para Dashboard" },
      { title: "Quadro", icon: <MdOutlineViewKanban />, to: "/chamados", ariaLabel: "Ir para Kanban" },
    ],
  },
  {
    label: "Administração",
    links: [
      {
        title: "Arquivados",
        icon: <MdOutlineArchive />,
        to: "/arquivados",
        allowedSetores: ["ADMIN"],
        ariaLabel: "Ver chamados arquivados",
      },
      {
        title: "Cadastrar usuário",
        icon: <FaUserPlus />,
        to: "/cadastro-usuario",
        allowedSetores: ["ADMIN"],
        ariaLabel: "Cadastrar novo usuário",
      },
      {
        title: "Gerenciar usuários",
        icon: <FaUsers />,
        to: "/usuarios",
        allowedSetores: ["ADMIN"],
        ariaLabel: "Gerenciar usuários",
      },
    ],
  },
];

const Sidebar = ({ isOpen = true, onClose }: SidebarProps) => {
  const { user, hasPermission, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const visibleSections = sections
    .map((section) => ({
      ...section,
      links: section.links.filter((link) => !link.allowedSetores || hasPermission(...link.allowedSetores)),
    }))
    .filter((section) => section.links.length > 0);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path: string) => {
    // O painel tem abas próprias (/dashboard/fila, /dashboard/equipe...)
    if (path === "/dashboard") return location.pathname === "/" || location.pathname.startsWith("/dashboard");
    return location.pathname === path;
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  return (
    <>
      {/* Mobile Overlay */}
      {onClose && isOpen && (
        <div
          className="fixed inset-0 bg-ink/60 backdrop-blur-sm z-40 md:hidden animate-fadeIn"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <nav
        className={`fixed left-0 top-0 h-full flex flex-col z-50 bg-ink text-white transition-transform duration-300 ease-in-out
          ${onClose ? (isOpen ? "translate-x-0" : "-translate-x-full") : "translate-x-0"}
        `}
        style={{ width: SIDEBAR_WIDTH }}
        aria-label="Navegação principal"
      >
        {/* Ambient glow */}
        <div className="pointer-events-none absolute -top-24 -left-16 h-64 w-64 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute bottom-10 -right-20 h-48 w-48 rounded-full bg-accent/10 blur-3xl" />

        {/* Brand */}
        <div className="relative flex items-center justify-between px-5 h-[72px]">
          <Brand size={34} tone="light" />
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Fechar menu"
            >
              <MdClose size={20} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <div className="relative flex-1 overflow-y-auto px-3 py-4 space-y-6" role="navigation" aria-label="Menu de navegação">
          {visibleSections.map((section) => (
            <div key={section.label}>
              <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                {section.label}
              </p>
              <ul className="space-y-1">
                {section.links.map((link) => {
                  const active = isActive(link.to);
                  return (
                    <li key={link.to}>
                      <Link
                        to={link.to}
                        aria-label={link.ariaLabel}
                        aria-current={active ? "page" : undefined}
                        onClick={handleNavClick}
                        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                          active
                            ? "bg-white/10 text-white shadow-inner shadow-white/5"
                            : "text-white/60 hover:text-white hover:bg-white/5"
                        }`}
                      >
                        {active && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-1 rounded-r-full bg-accent" />
                        )}
                        <span
                          className={`flex h-8 w-8 items-center justify-center rounded-lg text-lg transition-colors ${
                            active
                              ? "bg-gradient-to-br from-primary-light to-primary text-white shadow-md shadow-primary/40"
                              : "bg-white/5 text-white/70 group-hover:text-white"
                          }`}
                          aria-hidden="true"
                        >
                          {link.icon}
                        </span>
                        <span className="font-display">{link.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>

        {/* User */}
        <div className="relative p-3 border-t border-white/10">
          {user && (
            <div
              className="flex items-center gap-3 rounded-xl px-2 py-2"
              aria-label={`Usuário: ${user.nome}, Setor: ${user.setor}`}
            >
              <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-accent-dark text-xs font-bold text-white">
                {getInitials(user.nome)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">{user.nome}</p>
                <p className="text-[11px] font-medium uppercase tracking-wider text-white/40">{user.setor}</p>
              </div>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg text-white/50 hover:text-rose-300 hover:bg-rose-500/15 transition-colors"
                aria-label="Sair do sistema"
                title="Sair"
              >
                <MdLogout size={18} />
              </button>
            </div>
          )}
        </div>
      </nav>
    </>
  );
};

export default Sidebar;
