/**
 * Endpoints y tipos del Sprint 4: notificaciones, auditoría, monitoreo de agentes, contratistas,
 * permisos de trabajo, elecciones del comité, indicadores comparados y suscripción.
 */
import { api } from "./client";
import type { Paginated } from "./types";

const results = <T,>(url: string, params?: object) =>
  api.get<Paginated<T>>(url, { params }).then((r) => r.data.results);

/** Descarga un archivo del API con el token de la sesión. */
export async function descargar(url: string, nombre: string, params?: object) {
  const response = await api.get(url, { params, responseType: "blob" });
  const enlace = document.createElement("a");
  const objeto = URL.createObjectURL(response.data as Blob);
  enlace.href = objeto;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(objeto);
}

const hoy = () => new Date().toISOString().slice(0, 10);

// ---------- Notificaciones (EP17) ----------
export type NotificationKind =
  | "HALLAZGO_CRITICO"
  | "CIERRE_REPORTANTE"
  | "ASIGNACION"
  | "RESUMEN_DIARIO"
  | "ACUERDO_POR_VENCER"
  | "MONITOREO_VENCIDO";

export interface AppNotification {
  id: number;
  kind: NotificationKind;
  kind_display: string;
  title: string;
  body: string;
  link: string;
  created_at: string;
  read_at: string | null;
  is_read: boolean;
  sent_email: boolean;
  sent_push: boolean;
}

export interface NotificationPreference {
  kind: NotificationKind;
  label: string;
  in_app: boolean;
  email: boolean;
  push: boolean;
}

export interface TaskRun {
  id: number;
  name: string;
  started_at: string;
  finished_at: string;
  status: "OK" | "FALLIDA";
  attempts: number;
  detail: string;
}

export const notifications = {
  list: (unread = false) =>
    results<AppNotification>("/notifications/", unread ? { unread: "true" } : undefined),
  unreadCount: () =>
    api.get<{ unread: number }>("/notifications/unread-count/").then((r) => r.data.unread),
  read: (id: number) => api.post(`/notifications/${id}/read/`).then((r) => r.data),
  readAll: () => api.post("/notifications/read-all/").then((r) => r.data),
  preferences: () =>
    api.get<NotificationPreference[]>("/notifications/preferences/").then((r) => r.data),
  savePreferences: (prefs: NotificationPreference[]) =>
    api.put<NotificationPreference[]>("/notifications/preferences/", prefs).then((r) => r.data),
  taskRuns: () => results<TaskRun>("/notifications/task-runs/"),
};

// ---------- Sesión y auditoría (US113, US114, TS20) ----------
export interface AuditEntry {
  id: number;
  created_at: string;
  user: number | null;
  user_label: string;
  action: "CREAR" | "MODIFICAR" | "ELIMINAR" | "EXPORTAR" | "CONSULTAR";
  action_display: string;
  resource: string;
  object_id: string;
  object_repr: string;
  changes: { antes?: Record<string, unknown>; despues?: Record<string, unknown>; ruta?: string };
  ip: string;
}

export const security = {
  logoutAll: () => api.post("/auth/logout-all/").then(() => undefined),
  auditLog: (params?: object) =>
    api.get<Paginated<AuditEntry>>("/audit-log/", { params }).then((r) => r.data),
};

// ---------- Monitoreo de agentes (EP15) ----------
export type AgentType = "FISICO" | "QUIMICO" | "BIOLOGICO" | "ERGONOMICO" | "PSICOSOCIAL";

export interface MonitoringProgram {
  id: number;
  area: number;
  area_name: string;
  agent_type: AgentType;
  agent_type_display: string;
  agent: string;
  frequency: "MENSUAL" | "TRIMESTRAL" | "SEMESTRAL" | "ANUAL";
  next_due: string;
  responsible: number | null;
  is_active: boolean;
  is_overdue: boolean;
}

export interface Measurement {
  id: number;
  program: number | null;
  area: number;
  area_name: string;
  agent_type: AgentType;
  agent_type_display: string;
  agent: string;
  measured_value: string;
  permissible_limit: string;
  unit: string;
  measured_on: string;
  method: string;
  notes: string;
  exceeds_limit: boolean;
  iperc_entry: number | null;
  suggestion: string | null;
}

export const agents = {
  programs: () => results<MonitoringProgram>("/agents/programs/"),
  createProgram: (payload: Record<string, unknown>) =>
    api.post<MonitoringProgram>("/agents/programs/", payload).then((r) => r.data),
  measurements: (params?: object) => results<Measurement>("/agents/measurements/", params),
  createMeasurement: (payload: Record<string, unknown>) =>
    api.post<Measurement>("/agents/measurements/", payload).then((r) => r.data),
  generateIperc: (id: number) =>
    api.post(`/agents/measurements/${id}/generate-iperc/`).then((r) => r.data),
};

// ---------- Contratistas y permisos (EP16) ----------
export interface ContractorDocument {
  id: number;
  contractor: number;
  kind: string;
  kind_display: string;
  description: string;
  file: string | null;
  issued_on: string | null;
  expires_on: string | null;
  is_expired: boolean;
}

export interface Contractor {
  id: number;
  name: string;
  ruc: string;
  activity: string;
  contract_start: string;
  contract_end: string;
  sst_contact_name: string;
  sst_contact_email: string;
  sst_contact_phone: string;
  is_active: boolean;
  documents: ContractorDocument[];
  observations: string[];
  is_observed: boolean;
  worker_count: number;
}

export type PermitStatus = "SOLICITADO" | "AUTORIZADO" | "CERRADO" | "ANULADO";

export interface WorkPermit {
  id: number;
  number: number;
  contractor: number | null;
  contractor_name: string | null;
  area: number;
  area_name: string;
  work_type: string;
  work_type_display: string;
  description: string;
  valid_from: string;
  valid_until: string;
  workers: number[];
  executor_name: string;
  checklist: Record<string, boolean>;
  required_conditions: string[];
  pending_conditions: string[];
  status: PermitStatus;
  authorized_by_name: string | null;
  authorized_at: string | null;
  is_current: boolean;
}

export const contractors = {
  list: () => results<Contractor>("/contractors/"),
  create: (payload: Record<string, unknown>) =>
    api.post<Contractor>("/contractors/", payload).then((r) => r.data),
  addDocument: (payload: Record<string, unknown>) =>
    api.post<ContractorDocument>("/contractors/documents/", payload).then((r) => r.data),
};

export const permits = {
  list: () => results<WorkPermit>("/work-permits/"),
  create: (payload: Record<string, unknown>) =>
    api.post<WorkPermit>("/work-permits/", payload).then((r) => r.data),
  authorize: (id: number, checklist: Record<string, boolean>) =>
    api.post<WorkPermit>(`/work-permits/${id}/authorize/`, { checklist }).then((r) => r.data),
  close: (id: number) => api.post<WorkPermit>(`/work-permits/${id}/close/`).then((r) => r.data),
  cancel: (id: number) => api.post<WorkPermit>(`/work-permits/${id}/cancel/`).then((r) => r.data),
};

// ---------- Elección de representantes (US122) ----------
export interface ElectionCandidate {
  id: number;
  election: number;
  user: number | null;
  full_name: string;
  votes: number;
  is_elected: boolean;
  is_alternate: boolean;
}

export interface CommitteeElection {
  id: number;
  convened_on: string;
  held_on: string;
  period_start: string;
  period_end: string;
  minutes: string;
  candidates: ElectionCandidate[];
  elected: string[];
  total_votes: number;
}

export const elections = {
  list: () => results<CommitteeElection>("/committee/elections/"),
  create: (payload: Record<string, unknown>) =>
    api.post<CommitteeElection>("/committee/elections/", payload).then((r) => r.data),
  addCandidate: (payload: Record<string, unknown>) =>
    api.post<ElectionCandidate>("/committee/candidates/", payload).then((r) => r.data),
};

// ---------- Indicadores comparados y exportaciones (US109, US123, US124) ----------
export interface PeriodIndicators {
  from: string;
  to: string;
  reports: number;
  critical_reports: number;
  closed_reports: number;
  closure_rate_pct: number | null;
  mttr_hours: number | null;
  inspection_compliance_pct: number | null;
  accidents: number;
  agreements_due: number;
  agreements_done: number;
}

export interface Variation {
  delta: number | null;
  delta_pct: number | null;
  trend: "mejora" | "empeora" | "igual" | "sin_datos";
}

export interface Comparison {
  window_days: number;
  current: PeriodIndicators;
  previous: PeriodIndicators;
  variation: Record<string, Variation>;
}

export const indicators = {
  compare: (days = 30) =>
    api.get<Comparison>("/metrics/compare/", { params: { days } }).then((r) => r.data),
  dashboardPdf: (days = 30) =>
    descargar("/exports/dashboard.pdf", `tablero_sst_${hoy()}.pdf`, { days }),
  fullExport: () => descargar("/exports/full.zip", `resguardo_datos_${hoy()}.zip`),
};

// ---------- Empresa y suscripción (US107, US108) ----------
export interface PlanOption {
  plan: "BASICO" | "ESTANDAR" | "CORPORATIVO";
  label: string;
  max_workers: number;
  price: string | null;
  description: string;
  fits: boolean;
}

export interface Subscription {
  plan: PlanOption["plan"];
  plan_label: string;
  covered_workers: number;
  worker_count: number;
  renewal_date: string;
  plans: PlanOption[];
}

export interface CompanySettings {
  id: number;
  name: string;
  ruc: string;
  address: string;
  worker_count: number;
  requires_committee: boolean;
  worker_accounts: number;
  worker_slots_available: number;
  daily_summary_hour: number;
  evidence_retention_days: number;
  plan: string;
}

export const companySettings = {
  get: () => api.get<CompanySettings>("/auth/company/").then((r) => r.data),
  update: (payload: Partial<CompanySettings>) =>
    api.patch<CompanySettings>("/auth/company/", payload).then((r) => r.data),
  subscription: () => api.get<Subscription>("/auth/company/subscription/").then((r) => r.data),
  changePlan: (plan: string) =>
    api.put<Subscription>("/auth/company/subscription/", { plan }).then((r) => r.data),
};
