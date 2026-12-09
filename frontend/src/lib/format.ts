const number1 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 })

/** Duração legível a partir de horas: "45 min", "6,5 h", "3,2 dias". */
export function formatDuration(hours: number | null): string {
  if (hours === null) return "—"
  const abs = Math.abs(hours)
  if (abs < 1) return `${Math.round(abs * 60)} min`
  if (abs < 48) return `${number1.format(abs)} h`
  return `${number1.format(abs / 24)} dias`
}

/** ISO → "07/03/2024 14:30" no horário do navegador */
export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

const time = (date: Date) => date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()

/** "hoje às 14:30", "amanhã às 09:00", "ontem às 18:10" ou "seg., 08/12 às 10:00" */
export function formatDayTime(input: Date | string, now = new Date()): string {
  const date = typeof input === "string" ? new Date(input) : input
  const days = Math.round((startOfDay(date) - startOfDay(now)) / 86_400_000)
  if (days === 0) return `hoje às ${time(date)}`
  if (days === 1) return `amanhã às ${time(date)}`
  if (days === -1) return `ontem às ${time(date)}`
  const day = date.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" })
  return `${day} às ${time(date)}`
}

const relative = new Intl.RelativeTimeFormat("pt-BR", { numeric: "auto" })

/** "há 5 minutos", "há 3 horas", "ontem", "há 4 dias" */
export function formatRelative(iso: string, now = Date.now()): string {
  const minutes = Math.round((new Date(iso).getTime() - now) / 60_000)
  if (Math.abs(minutes) < 1) return "agora"
  if (Math.abs(minutes) < 60) return relative.format(minutes, "minute")
  const hours = Math.round(minutes / 60)
  if (Math.abs(hours) < 24) return relative.format(hours, "hour")
  const days = Math.round(hours / 24)
  if (Math.abs(days) < 30) return relative.format(days, "day")
  return new Date(iso).toLocaleDateString("pt-BR")
}
