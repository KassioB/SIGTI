import { useEffect, useState } from "react"
import { PiArrowSquareOutBold, PiDownloadSimpleBold, PiFileBold, PiFilePdfBold } from "react-icons/pi"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/hooks/useToast"
import { ticketsService } from "@/services/tickets"

/** Anexo do chamado: prévia de imagem, PDF para abrir em outra aba e download */
export function TicketAttachment({ file }: { file: string }) {
  const { showMessage } = useToast()
  const isImage = /\.(png|jpe?g|webp|gif)$/i.test(file)
  const isPdf = /\.pdf$/i.test(file)
  const name = file.split("/").pop() ?? file
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!isImage && !isPdf) return
    let objectUrl = ""
    let active = true
    ticketsService
      .getAttachmentUrl(file)
      .then((created) => {
        objectUrl = created
        if (active) setUrl(created)
        else window.URL.revokeObjectURL(created)
      })
      .catch(() => active && setFailed(true))
    return () => {
      active = false
      if (objectUrl) window.URL.revokeObjectURL(objectUrl)
    }
  }, [file, isImage, isPdf])

  const download = () =>
    ticketsService.downloadAttachment(file).catch(() => showMessage("Não foi possível baixar o anexo.", "error"))

  return (
    <div className="space-y-3">
      {isImage && !failed && (
        url ? (
          <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
            <img src={url} alt={`Anexo: ${name}`} className="max-h-64 w-full object-contain" />
          </a>
        ) : (
          <Skeleton className="h-40 w-full rounded-xl" />
        )
      )}
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-lg text-slate-500" aria-hidden="true">
          {isPdf ? <PiFilePdfBold /> : <PiFileBold />}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-700" title={name}>
          {name}
        </span>
        {isPdf && url && (
          <Button variant="ghost" size="sm" asChild>
            <a href={url} target="_blank" rel="noreferrer">
              <PiArrowSquareOutBold aria-hidden="true" />
              Abrir
            </a>
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={download}>
          <PiDownloadSimpleBold aria-hidden="true" />
          Baixar
        </Button>
      </div>
    </div>
  )
}
