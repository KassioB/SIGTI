import { useState } from "react";
import { Navigate, Outlet } from "react-router";
import { useAuth } from "../hooks/useAuth";
import Sidebar, { SIDEBAR_WIDTH } from "../components/Sidebar";
import { Brand, BrandMark } from "../components/Brand";
import { MdMenu } from "react-icons/md";

export function PrivateLayout() {
  const { isAuthenticated, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="w-screen h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <BrandMark size={44} className="animate-pulse" />
          <p className="text-sm text-slate-500 font-medium">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" />;
  }

  return (
    <div className="w-screen h-screen flex overflow-hidden">
      {/* Desktop Static Sidebar */}
      <div className="hidden md:block flex-shrink-0" style={{ width: SIDEBAR_WIDTH }}>
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      <div className="md:hidden">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0">
        {/* Mobile Top Bar */}
        <div className="md:hidden flex items-center justify-between px-4 h-14 bg-white/90 backdrop-blur-xl border-b border-slate-200 flex-shrink-0 z-30">
          <Brand size={28} />
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
            aria-label="Abrir menu"
          >
            <MdMenu size={24} />
          </button>
        </div>

        {/* Page Content */}
        <div className="flex-1 overflow-y-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
