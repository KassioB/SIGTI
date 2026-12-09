import { useState } from "react"
import { Navigate, Outlet } from "react-router"
import { PiListBold, PiMagnifyingGlassBold } from "react-icons/pi"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useAuth } from "../hooks/useAuth"
import Sidebar, { SIDEBAR_WIDTH } from "../components/Sidebar"
import { Brand, BrandMark } from "../components/Brand"
import { CommandPalette } from "../components/CommandPalette"

export function PrivateLayout() {
  const { isAuthenticated, loading } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <BrandMark size={44} className="animate-pulse" />
          <p className="text-sm font-medium text-slate-500">Carregando...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />
  }

  const openSearch = () => {
    setDrawerOpen(false)
    setSearchOpen(true)
  }

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      <aside className="hidden shrink-0 md:block" style={{ width: SIDEBAR_WIDTH }}>
        <Sidebar onOpenSearch={openSearch} />
      </aside>

      <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
        <SheetContent side="left" className="w-[272px] border-0 bg-ink p-0 text-white sm:max-w-[272px] [&>button]:text-white">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Navegação principal do Atendo</SheetDescription>
          <Sidebar onOpenSearch={openSearch} onNavigate={() => setDrawerOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="z-30 flex h-14 shrink-0 items-center gap-2 border-b border-slate-200 bg-white px-2 md:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="rounded-xl p-2.5 text-slate-700 transition-colors hover:bg-slate-100"
            aria-label="Abrir menu"
          >
            <PiListBold size={20} aria-hidden="true" />
          </button>
          <Brand size={26} />
          <button
            type="button"
            onClick={openSearch}
            className="ml-auto rounded-xl p-2.5 text-slate-700 transition-colors hover:bg-slate-100"
            aria-label="Buscar"
          >
            <PiMagnifyingGlassBold size={20} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </div>

      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </div>
  )
}
