import { Navigate } from "react-router";
import { useAuth } from "../../hooks/useAuth";
import type { Setor } from "../../services/auth";
import type { ReactNode } from "react";

type SectorGuardProps = {
  /** Setores que têm permissão para acessar esta rota */
  allowed: Setor[];
  children: ReactNode;
};

/**
 * Componente de guarda de rota por setor.
 * Renderiza os children apenas se o setor do usuário estiver na lista `allowed`.
 * Caso contrário, redireciona para /chamados.
 */
export function SectorGuard({ allowed, children }: SectorGuardProps) {
  const { hasPermission } = useAuth();

  if (!hasPermission(...allowed)) {
    return <Navigate to="/chamados" replace />;
  }

  return <>{children}</>;
}
