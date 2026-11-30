import { Navigate, Route, Routes } from "react-router-dom";

import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth } from "./features/auth/AuthContext";
import LoginPage from "./features/auth/LoginPage";
import { ForgotPasswordPage, ResetPasswordPage } from "./features/auth/PasswordResetPage";
import RegisterChoicePage from "./features/auth/RegisterChoicePage";
import RegisterCompanyPage from "./features/auth/RegisterCompanyPage";
import RegisterPage from "./features/auth/RegisterPage";
import AccidentsPage from "./features/accidents/AccidentsPage";
import CommitteePage from "./features/committee/CommitteePage";
import DashboardPage from "./features/dashboard/DashboardPage";
import ExperimentPage from "./features/dashboard/ExperimentPage";
import EppPage from "./features/epp/EppPage";
import InspectionsPage from "./features/inspections/InspectionsPage";
import IpercPage from "./features/iperc/IpercPage";
import PrivacyGate from "./features/privacy/PrivacyGate";
import PrivacyPage from "./features/privacy/PrivacyPage";
import NewReportPage from "./features/reports/NewReportPage";
import ReportDetailPage from "./features/reports/ReportDetailPage";
import ReportsPage from "./features/reports/ReportsPage";
import UsersPage from "./features/users/UsersPage";
import DocumentsPage from "./features/documents/DocumentsPage";
import RiskMapPage from "./features/riskmap/RiskMapPage";
import TrainingPage from "./features/training/TrainingPage";
import AgentsPage from "./features/agents/AgentsPage";
import AuditPage from "./features/audit/AuditPage";
import CompanyPage from "./features/company/CompanyPage";
import ContractorsPage from "./features/contractors/ContractorsPage";
import PermitsPage from "./features/contractors/PermitsPage";
import NotificationsPage from "./features/notifications/NotificationsPage";
import type { ReactNode } from "react";

/** Solo managers. Un operario que llegue por URL va a sus reportes, no a un 403. */
function ManagerRoute({ children }: { children: ReactNode }) {
  const { canManage } = useAuth();
  return canManage ? <>{children}</> : <Navigate to="/reportes" replace />;
}

/** El tablero es para managers; el operario arranca en sus reportes. */
function Inicio() {
  const { canManage } = useAuth();
  return canManage ? <DashboardPage /> : <Navigate to="/reportes" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/recuperar" element={<ForgotPasswordPage />} />
      <Route path="/restablecer" element={<ResetPasswordPage />} />
      <Route path="/registro" element={<RegisterChoicePage />} />
      <Route path="/registro/empresa" element={<RegisterCompanyPage />} />
      <Route path="/registro/trabajador" element={<RegisterPage />} />
      <Route
        element={
          <ProtectedRoute>
            <PrivacyGate>
              <Layout />
            </PrivacyGate>
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Inicio />} />
        <Route path="/reportes" element={<ReportsPage />} />
        <Route path="/reportes/nuevo" element={<NewReportPage />} />
        <Route path="/reportes/:id" element={<ReportDetailPage />} />
        <Route path="/accidentes" element={<AccidentsPage />} />
        <Route path="/iperc" element={<IpercPage />} />
        <Route path="/inspecciones" element={<InspectionsPage />} />
        <Route path="/epp" element={<EppPage />} />
        <Route path="/comite" element={<CommitteePage />} />
        <Route path="/capacitacion" element={<TrainingPage />} />
        <Route path="/mapa-riesgos" element={<RiskMapPage />} />
        <Route path="/documentos" element={<DocumentsPage />} />
        <Route path="/privacidad" element={<PrivacyPage />} />
        <Route path="/notificaciones" element={<NotificationsPage />} />
        <Route path="/monitoreo-agentes" element={<AgentsPage />} />
        <Route path="/permisos" element={<PermitsPage />} />
        <Route
          path="/contratistas"
          element={
            <ManagerRoute>
              <ContractorsPage />
            </ManagerRoute>
          }
        />
        <Route
          path="/empresa"
          element={
            <ManagerRoute>
              <CompanyPage />
            </ManagerRoute>
          }
        />
        <Route
          path="/auditoria"
          element={
            <ManagerRoute>
              <AuditPage />
            </ManagerRoute>
          }
        />
        <Route
          path="/experimento"
          element={
            <ManagerRoute>
              <ExperimentPage />
            </ManagerRoute>
          }
        />
        <Route
          path="/usuarios"
          element={
            <ManagerRoute>
              <UsersPage />
            </ManagerRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
