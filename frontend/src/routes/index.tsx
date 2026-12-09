import { lazy, Suspense, type ReactNode } from "react";
import type { RouteObject } from "react-router";
import { Navigate } from "react-router";
import Layout from "../layout";
import { PrivateLayout } from "../layout/privateLayout";
import { SectorGuard } from "../components/SectorGuard";
import { PageLoader } from "../components/PageLoader";

const Tickets = lazy(() => import("../pages/tickets"));
const NewCall = lazy(() => import("../pages/newcall"));
const Dashboard = lazy(() => import("../pages/dashboard"));
const DashboardOverview = lazy(() => import("../pages/dashboard/sections/Overview"));
const DashboardQueue = lazy(() => import("../pages/dashboard/sections/Queue"));
const DashboardPerformance = lazy(() => import("../pages/dashboard/sections/Performance"));
const DashboardDemand = lazy(() => import("../pages/dashboard/sections/Demand"));
const DashboardTeam = lazy(() => import("../pages/dashboard/sections/Team"));
const Login = lazy(() => import("../pages/login"));
const Cadastros = lazy(() => import("../pages/cadastros"));
const Users = lazy(() => import("../pages/users"));

const page = (element: ReactNode) => <Suspense fallback={<PageLoader />}>{element}</Suspense>;
const adminPage = (element: ReactNode) => page(<SectorGuard allowed={["ADMIN"]}>{element}</SectorGuard>);

const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      { path: "login", element: page(<Login />) },
      {
        element: <PrivateLayout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          // Uma rota só para a lista e o chamado aberto: o painel lateral abre sem recarregar a lista
          { path: "chamados/:ticketId?", element: page(<Tickets />) },
          { path: "chamados/novo", element: page(<NewCall />) },
          {
            path: "dashboard",
            element: page(<Dashboard />),
            children: [
              { index: true, element: page(<DashboardOverview />) },
              { path: "fila", element: page(<DashboardQueue />) },
              { path: "desempenho", element: page(<DashboardPerformance />) },
              { path: "demanda", element: page(<DashboardDemand />) },
              { path: "equipe", element: page(<DashboardTeam />) },
            ],
          },
          { path: "cadastros", element: adminPage(<Cadastros />) },
          { path: "usuarios", element: adminPage(<Users />) },

          // Endereços antigos, para favoritos e links salvos continuarem funcionando
          { path: "novochamado", element: <Navigate to="/chamados/novo" replace /> },
          { path: "arquivados", element: <Navigate to="/chamados?aba=arquivados" replace /> },
          { path: "cadastro-usuario", element: <Navigate to="/usuarios?novo=1" replace /> },
        ],
      },
      { path: "*", element: <Navigate to="/login" replace /> },
    ],
  },
];

export default routes;
