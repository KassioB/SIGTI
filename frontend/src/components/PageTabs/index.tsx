import { cn } from "@/lib/utils"

type TabItem = { value: string; label: string; count?: number }

interface PageTabsProps {
  items: TabItem[]
  value: string
  onChange: (value: string) => void
  label: string
}

/** Abas sublinhadas do cabeçalho da página (as abas em pílula do shadcn ficam para dentro de cartões) */
export function PageTabs({ items, value, onChange, label }: PageTabsProps) {
  return (
    <div role="tablist" aria-label={label} className="-mb-px flex gap-1 overflow-x-auto">
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 pb-3 pt-1 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:text-primary",
              active ? "border-primary text-primary" : "border-transparent text-slate-500 hover:text-slate-800",
            )}
          >
            {item.label}
            {item.count !== undefined && (
              <span
                className={cn(
                  "rounded-full px-1.5 py-px text-xs tabular-nums",
                  active ? "bg-primary/10 text-primary" : "bg-slate-100 text-slate-500",
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
