import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  tone?: "neutral" | "error"
  className?: string
}

/** Estado vazio ou de erro de uma lista: ícone, frase curta e, se fizer sentido, uma ação. */
export function EmptyState({ icon, title, description, action, tone = "neutral", className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
      <span
        className={cn(
          "flex size-11 items-center justify-center rounded-xl text-xl",
          tone === "error" ? "bg-critical-soft text-critical-foreground" : "bg-slate-100 text-slate-500",
        )}
        aria-hidden="true"
      >
        {icon}
      </span>
      <p className="mt-4 font-display text-base font-bold text-slate-900">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}
