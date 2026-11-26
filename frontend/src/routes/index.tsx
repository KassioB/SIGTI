import { lazy, Suspense } from "react";
import type { RouteObject } from "react-router";
import { Navigate } from "react-router";
import Layout from "../layout";
import { PrivateLayout } from "../layout/privateLayout";
import { SectorGuard } from "../components/SectorGuard";
import { PageLoader } from "../components/PageLoader";

const Boards = lazy(() => import("../pages/boards"));
const NewCall = lazy(() => import("../pages/newcall"));
const Dashboard = lazy(() => import("../pages/dashboard"));
const DashboardOverview = lazy(() => import("../pages/dashboard/sections/Overview"));
const DashboardQueue = lazy(() => import("../pages/dashboard/sections/Queue"));
const DashboardPerformance = lazy(() => import("../pages/dashboard/sections/Performance"));
const DashboardDemand = lazy(() => import("../pages/dashboard/sections/Demand"));
const DashboardTeam = lazy(() => import("../pages/dashboard/sections/Team"));
const Login = lazy(() => import("../pages/login"));
const Archive = lazy(() => import("../pages/archive"));
const RegisterUser = lazy(() => import("../pages/register"));
const Users = lazy(() => import("../pages/users"));

const routes: RouteObject[] = [
  {
    element: <Layout />,
    children: [
      {
        path: "login",
        element: <Suspense fallback={<PageLoader />}><Login /></Suspense>,
      },
      {
        element: <PrivateLayout />,
        children: [
          {
            index: true,
            element: <Navigate to="/dashboard" replace />,
          },
          {
            path: "chamados",
            element: <Suspense fallback={<PageLoader />}><Boards /></Suspense>,
          },
          {
            path: "novochamado",
            element: <Suspense fallback={<PageLoader />}><NewCall /></Suspense>,
          },
          {
            path: "dashboard",
            element: <Suspense fallback={<PageLoader />}><Dashboard /></Suspense>,
            children: [
              { index: true, element: <Suspense fallback={<PageLoader />}><DashboardOverview /></Suspense> },
              { path: "fila", element: <Suspense fallback={<PageLoader />}><DashboardQueue /></Suspense> },
              { path: "desempenho", element: <Suspense fallback={<PageLoader />}><DashboardPerformance /></Suspense> },
              { path: "demanda", element: <Suspense fallback={<PageLoader />}><DashboardDemand /></Suspense> },
              { path: "equipe", element: <Suspense fallback={<PageLoader />}><DashboardTeam /></Suspense> },
            ],
          },
          {
            path: "arquivados",
            element: (
              <Suspense fallback={<PageLoader />}>
                <SectorGuard allowed={["ADMIN"]}>
                  <Archive />
                </SectorGuard>
              </Suspense>
            ),
          },
          {
            path: "cadastro-usuario",
            element: (
              <Suspense fallback={<PageLoader />}>
                <SectorGuard allowed={["ADMIN"]}>
                  <RegisterUser />
                </SectorGuard>
              </Suspense>
            ),
          },
          {
            path: "usuarios",
            element: (
              <Suspense fallback={<PageLoader />}>
                <SectorGuard allowed={["ADMIN"]}>
                  <Users />
                </SectorGuard>
              </Suspense>
            ),
          },

        ],
      },
      {
        path: "*",
        element: <Navigate to='/login' replace />,
      },
    ],
  },
];

export default routes;