import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  description?: ReactNode
  /** Botões à direita do título */
  actions?: ReactNode
  /** Abas ou filtros logo abaixo do título */
  children?: ReactNode
  className?: string
}

/** Cabeçalho das telas: título em Manrope, descrição e ações. */
export function PageHeader({ title, description, actions, children, className }: PageHeaderProps) {
  return (
    <header className={cn("border-b border-slate-200 bg-white", className)}>
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
            {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
        {children}
      </div>
    </header>
  )
}

/** Área de conteúdo com a mesma largura do cabeçalho */
export function PageBody({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn("mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8", className)}>{children}</main>
}
