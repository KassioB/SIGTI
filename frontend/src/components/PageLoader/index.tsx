/** Indicador exibido enquanto o código de uma página carregada sob demanda chega */
export function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[200px]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-slate-600 rounded-full animate-spin" />
        <p className="text-sm text-slate-500">Carregando...</p>
      </div>
    </div>
  );
}
