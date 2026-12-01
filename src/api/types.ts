/** Tipos que reflejan el contrato del API (sst-api). Si cambia el API, cambia este archivo. */

export type Role = "OPERARIO" | "SUPERVISOR" | "COMITE" | "ADMIN";
export type ReportKind = "ACTO" | "CONDICION";
export type Severity = "BAJA" | "MEDIA" | "ALTA" | "CRITICA";
export type ReportStatus = "ABIERTO" | "EN_PROCESO" | "CERRADO" | "DESCARTADO";

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  dni: string;
  phone: string;
  company: number | null;
  company_name?: string;
  area: number | null;
  area_name?: string | null;
  location_sharing: boolean;
  /** Si es false, la web muestra la politica antes de dejar reportar. */
  has_accepted_privacy_policy: boolean;
  company_is_demo?: boolean;
  /** Contratista del trabajador (US98), si pertenece a una. */
  contractor?: number | null;
  contractor_name?: string | null;
}

export interface Company {
  id: number;
  name: string;
  ruc: string;
  address: string;
  worker_count: number;
  /** true cuando la empresa tiene 20 trabajadores o mas y la ley le exige comite. */
  requires_committee: boolean;
  /** Cuentas de trabajador ya registradas. No incluye al administrador. */
  worker_accounts: number;
  /** Plazas declaradas que siguen libres: cuantas cuentas mas admite el RUC. */
  worker_slots_available: number;
}

export interface CompanyRegistration {
  user: User;
  company: Company;
}

export interface Area {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
}

export interface Category {
  id: number;
  name: string;
  kind: ReportKind;
  icon: string;
  is_active: boolean;
}

export interface ReportAction {
  id: number;
  note: string;
  new_status: ReportStatus | "";
  author_name: string;
  created_at: string;
}

export interface Report {
  id: number;
  client_uuid: string;
  kind: ReportKind;
  category: number | null;
  category_name: string | null;
  area: number | null;
  area_name: string | null;
  description: string;
  severity: Severity;
  photo: string | null;
  latitude: string | null;
  longitude: string | null;
  status: ReportStatus;
  assigned_to: number | null;
  assigned_to_name: string | null;
  closure_note: string;
  /** null cuando el reporte es anonimo y quien consulta no es su autor. */
  reported_by: number | null;
  reported_by_name: string;
  is_anonymous: boolean;
  /** Inspección de la que salió el hallazgo, si se generó desde una observación. */
  source_inspection: number | null;
  source_inspection_label: string | null;
  occurred_at: string;
  created_at: string;
  closed_at: string | null;
  resolution_hours: number | null;
  form_variant: string;
  synced_offline: boolean;
  actions: ReportAction[];
  /** Contratista del autor (US98); null si es personal propio o el reporte es anónimo. */
  contractor_name?: string | null;
  /** Fecha en que la foto se eliminó por la política de retención (US115). */
  photo_purged_at?: string | null;
}

export type AccidentKind = "ACCIDENTE" | "INCIDENTE_PELIGROSO";
export type AccidentSeverity = "LEVE" | "INCAPACITANTE" | "MORTAL";
export type AccidentStatus = "REGISTRADO" | "EN_INVESTIGACION" | "CERRADO";
export type ControlKind =
  | "ELIMINACION"
  | "SUSTITUCION"
  | "INGENIERIA"
  | "ADMINISTRATIVO"
  | "EPP";
export type MeasureStatus = "PENDIENTE" | "EN_PROCESO" | "IMPLEMENTADA" | "VERIFICADA";
export type DiseaseStatus = "SOSPECHA" | "CONFIRMADA" | "DESCARTADA";

export interface Investigation {
  id: number;
  method: string;
  method_display: string;
  immediate_causes: string;
  basic_causes: string;
  management_causes: string;
  root_cause: string;
  conclusions: string;
  participants: string;
  performed_by: number;
  performed_by_name: string;
  performed_at: string;
}

export interface CorrectiveMeasure {
  id: number;
  accident: number;
  description: string;
  control_kind: ControlKind;
  control_kind_display: string;
  responsible: number;
  responsible_name: string;
  due_date: string;
  status: MeasureStatus;
  status_display: string;
  completed_at: string | null;
  verified_by: number | null;
  verified_at: string | null;
  overdue: boolean;
}

export interface Accident {
  id: number;
  /** Correlativo del registro dentro de la empresa (US71). */
  number: number;
  kind: AccidentKind;
  kind_display: string;
  severity: AccidentSeverity;
  severity_display: string;
  status: AccidentStatus;
  status_display: string;
  area: number | null;
  area_name: string | null;
  place: string;
  description: string;
  injury_description: string;
  immediate_actions: string;
  injured_person: number | null;
  injured_name: string;
  injured_dni: string;
  injured_label: string;
  lost_days: number;
  origin_report: number | null;
  reported_by: number;
  reported_by_name: string;
  occurred_at: string;
  created_at: string;
  closed_at: string | null;
  mtpe_notified_at: string | null;
  mtpe_notice_code: string;
  /** Solo el accidente mortal y el incidente peligroso tienen el plazo de 24 horas. */
  requires_immediate_notice: boolean;
  notice_deadline: string | null;
  notice_hours_left: number | null;
  notice_overdue: boolean;
  notified_late: boolean;
  investigation: Investigation | null;
  measures: CorrectiveMeasure[];
}

export interface OccupationalDisease {
  id: number;
  worker: number | null;
  worker_name: string;
  worker_label: string;
  area: number | null;
  area_name: string | null;
  job_position: string;
  diagnosis: string;
  cie10_code: string;
  causal_agent: string;
  exposure_months: number | null;
  diagnosed_on: string;
  status: DiseaseStatus;
  status_display: string;
  rest_days: number;
  notes: string;
  reported_by: number;
}

/** Indices de la R.M. N° 050-2013-TR. */
export interface AccidentRates {
  window_days: number;
  accidents: number;
  minor: number;
  disabling: number;
  fatal: number;
  lost_days: number;
  hours_worked: number;
  hours_worked_estimated: boolean;
  frequency_index: number | null;
  severity_index: number | null;
  accident_rate_index: number | null;
  overdue_notices: number;
  diseases: number;
}

export interface Paginated<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface MttrMetrics {
  window_days: number;
  closed_reports: number;
  open_reports: number;
  mttr_hours: number | null;
  by_severity: Record<string, { mttr_hours: number; closed: number }>;
}

export interface ComplianceMetrics {
  window_days: number;
  scheduled: number;
  performed: number;
  pending: number;
  overdue: number;
  compliance_rate_pct: number | null;
  by_area: { area: string | null; scheduled: number; performed: number }[];
  /** Monitoreos de agentes vencidos (US95): se muestran junto a las inspecciones. */
  overdue_monitoring?: number;
}

export interface ExperimentResults {
  experiment: { key: string; name: string; description: string; variants: string[] };
  results: {
    variant: string;
    users: number;
    reports: number;
    reports_per_user: number | null;
    reports_with_photo: number;
    mttr_hours: number | null;
    reports_per_user_sd: number;
    daily: { day: string; total: number }[];
  }[];
  /** Diferencia entre las dos primeras variantes con su intervalo al 95 %. */
  comparison: {
    variants: string[];
    difference: number | null;
    standard_error?: number;
    /** Grados de libertad de Welch y valor crítico t usados en el intervalo. */
    degrees_of_freedom?: number;
    critical_value?: number;
    confidence_level_pct?: number;
    ci_low?: number;
    ci_high?: number;
    conclusive: boolean;
    lift_pct?: number | null;
    reading: string;
  } | null;
  /** true cuando la empresa es la que carga el comando seed_demo. */
  demo_data: boolean;
  sample_sufficient: boolean;
  min_users_per_variant: number;
}

// ---------------------------------------------------------------------------
// IPERC
// ---------------------------------------------------------------------------

export type MatrixStatus = "BORRADOR" | "VIGENTE" | "HISTORICA";
export type RiskLevel = "TRIVIAL" | "TOLERABLE" | "MODERADO" | "IMPORTANTE" | "INTOLERABLE";

export interface IpercEntry {
  id: number;
  matrix: number;
  area: number;
  area_name: string;
  job_position: string;
  hazard: string;
  risk: string;
  probability: number;
  consequence: number;
  risk_score: number;
  risk_level: RiskLevel;
  existing_controls: string;
  proposed_controls: string;
  responsible: number | null;
  source_report: number | null;
  updated_at: string;
}

export interface IpercMatrix {
  id: number;
  version: number;
  status: MatrixStatus;
  valid_from: string | null;
  approved_by: number | null;
  created_at: string;
  entry_count: number;
  entries: IpercEntry[];
}

// ---------------------------------------------------------------------------
// EPP
// ---------------------------------------------------------------------------

export interface EppItem {
  id: number;
  name: string;
  description: string;
  lifespan_days: number;
  stock: number;
  is_active: boolean;
}

export interface EppDelivery {
  id: number;
  item: number;
  item_name: string;
  worker: number;
  worker_name: string;
  delivered_by: number | null;
  quantity: number;
  delivered_at: string;
  expires_at: string | null;
  acknowledged: boolean;
  notes: string;
  is_expired: boolean;
}

// ---------------------------------------------------------------------------
// Inspecciones
// ---------------------------------------------------------------------------

export type Frequency = "SEMANAL" | "QUINCENAL" | "MENSUAL" | "TRIMESTRAL";
export type InspectionStatus = "PENDIENTE" | "REALIZADA" | "VENCIDA";

export interface InspectionSchedule {
  id: number;
  title: string;
  area: number;
  area_name: string;
  checklist: string[];
  frequency: Frequency;
  responsible: number | null;
  is_active: boolean;
}

export interface Inspection {
  id: number;
  schedule: number;
  title: string;
  area_name: string;
  due_date: string;
  performed_at: string | null;
  performed_by: number | null;
  status: InspectionStatus;
  findings: string;
  results: Record<string, boolean>;
  is_overdue: boolean;
  /** Ids de los hallazgos generados desde esta inspección (US120). */
  generated_reports: number[];
}

// ---------------------------------------------------------------------------
// Comité de SST
// ---------------------------------------------------------------------------

export type MemberRole = "PRESIDENTE" | "SECRETARIO" | "TITULAR" | "SUPLENTE" | "SUPERVISOR";
export type Represents = "EMPLEADOR" | "TRABAJADORES";
export type AgreementStatus = "PENDIENTE" | "EN_PROCESO" | "CUMPLIDO" | "NO_CUMPLIDO";

export interface CommitteeMember {
  id: number;
  committee: number;
  user: number;
  user_name: string;
  role: MemberRole;
  represents: Represents;
  is_active: boolean;
}

export interface Agreement {
  id: number;
  meeting: number;
  description: string;
  responsible: number | null;
  responsible_name: string | null;
  due_date: string | null;
  status: AgreementStatus;
  related_report: number | null;
  related_iperc_entry: number | null;
}

export interface Meeting {
  id: number;
  committee: number;
  number: number;
  date: string;
  place: string;
  is_extraordinary: boolean;
  agenda: string;
  minutes: string;
  attendees: number[];
  attendee_count: number;
  quorum_reached: boolean;
  agreements: Agreement[];
  created_at: string;
}

export interface Committee {
  id: number;
  period_start: string;
  period_end: string;
  is_supervisor_mode: boolean;
  members: CommitteeMember[];
  member_count: number;
  quorum_required: number;
  is_paritario: boolean;
}

export interface CommitteeCompliance {
  has_committee: boolean;
  is_supervisor_mode?: boolean;
  is_paritario?: boolean;
  members?: number;
  quorum_required?: number;
  meetings_total?: number;
  meetings_with_quorum?: number;
  agreements_total?: number;
  agreements_done?: number;
  agreements_pending?: number;
  agreements_compliance_pct?: number | null;
}

// ---------------------------------------------------------------------------
// Experimento A/B
// ---------------------------------------------------------------------------

export interface PrivacyConsentRecord {
  id: number;
  policy_version: string;
  granted_at: string;
  revoked_at: string | null;
  source: "WEB" | "ANDROID";
}

export interface PrivacyState {
  policy_version: string;
  accepted: boolean;
  granted_at: string | null;
  location_sharing: boolean;
  history: PrivacyConsentRecord[];
}

export interface Assignment {
  id: number;
  experiment: number;
  experiment_key: string;
  variant: string;
  assigned_at: string;
}

/* ---------- Capacitación y simulacros ---------- */

export type TrainingStatus = "PROGRAMADA" | "REALIZADA" | "CANCELADA";

export interface TrainingSession {
  id: number;
  topic: string;
  planned_date: string;
  responsible: number | null;
  responsible_name: string | null;
  trainer: string;
  audience: string;
  area: number | null;
  area_name: string | null;
  duration_hours: string;
  validity_months: number;
  status: TrainingStatus;
  status_display: string;
  held_on: string | null;
  expires_on: string | null;
  attendance_count: number;
}

export interface TrainingAttendance {
  id: number;
  session: number;
  worker: number;
  worker_name: string;
  registered_at: string;
}

export interface TrainingSummary {
  year: number;
  planned: number;
  held: number;
  minimum_required: number;
  meets_minimum: boolean;
}

export interface TrainingPending {
  worker: number;
  worker_name: string;
  last_training_on: string | null;
  expired_on: string | null;
  reason: "VENCIDA" | "SIN_CAPACITACION";
}

export interface MyTraining {
  induction_on: string | null;
  trainings: {
    session: number;
    topic: string;
    held_on: string | null;
    expires_on: string | null;
    is_valid: boolean;
  }[];
}

export interface Induction {
  id: number;
  worker: number;
  worker_name: string;
  completed_on: string;
  given_by: number | null;
  given_by_name: string | null;
  topics: string;
}

export interface InductionPending {
  worker: number;
  worker_name: string;
  joined_on: string;
}

export type DrillKind =
  | "SISMO"
  | "INCENDIO"
  | "DERRAME"
  | "PRIMEROS_AUXILIOS"
  | "EVACUACION"
  | "OTRO";

export interface Drill {
  id: number;
  kind: DrillKind;
  kind_display: string;
  held_on: string;
  area: number | null;
  area_name: string | null;
  participants: number;
  evacuation_seconds: number | null;
  observations: string;
}

/* ---------- Mapa de riesgos y señalización ---------- */

export type RiskKind =
  | "MECANICO"
  | "ELECTRICO"
  | "CAIDA"
  | "QUIMICO"
  | "FISICO"
  | "BIOLOGICO"
  | "ERGONOMICO"
  | "INCENDIO"
  | "LOCATIVO";

export interface RiskMarker {
  id: number;
  kind: RiskKind;
  kind_display: string;
  label: string;
  /** Posición en porcentaje del ancho y alto del plano. */
  x: string;
  y: string;
}

export interface RiskMap {
  id: number;
  area: number;
  area_name: string;
  title: string;
  plan: string;
  published_at: string;
  published_by: number | null;
  published_by_name: string | null;
  is_current: boolean;
  markers: RiskMarker[];
}

export type SignKind =
  | "PROHIBICION"
  | "OBLIGACION"
  | "ADVERTENCIA"
  | "EVACUACION"
  | "CONTRA_INCENDIO";
export type SignStatus = "BUENO" | "DETERIORADA" | "FALTANTE";

export interface SafetySign {
  id: number;
  area: number;
  area_name: string;
  kind: SignKind;
  kind_display: string;
  description: string;
  location: string;
  status: SignStatus;
  status_display: string;
  is_observed: boolean;
  last_checked_on: string | null;
  notes: string;
}

export interface SignageSummary {
  area: number;
  area_name: string;
  expected: number;
  installed: number;
  observed: number;
}

/* ---------- Documentos y plan anual del SGSST ---------- */

export type DocumentKind = "POLITICA" | "RISST" | "PROCEDIMIENTO" | "PROGRAMA" | "OTRO";
export type VersionStatus = "BORRADOR" | "VIGENTE" | "HISTORICA";

export interface DocumentVersion {
  id: number;
  document: number;
  number: number;
  content: string;
  file: string | null;
  approved_by: string;
  approved_on: string | null;
  change_summary: string;
  status: VersionStatus;
  status_display: string;
  valid_from: string | null;
  valid_until: string | null;
  created_by_name: string | null;
  created_at: string;
  receipt_count: number;
}

export interface SgsstDocument {
  id: number;
  kind: DocumentKind;
  kind_display: string;
  title: string;
  code: string;
  requires_receipt: boolean;
  current_version: DocumentVersion | null;
  /** null si el documento no exige constancia o no tiene versión vigente. */
  received_by_me: boolean | null;
}

export interface DocumentReceipts {
  version: number | null;
  received: { worker: number; worker_name: string; received_at: string }[];
  pending: { worker: number; worker_name: string }[];
}

export type ActivityStatus = "PENDIENTE" | "EJECUTADA" | "REPROGRAMADA";

export interface PlanActivity {
  id: number;
  plan: number;
  objective: string;
  description: string;
  responsible: number | null;
  responsible_name: string | null;
  planned_month: number;
  status: ActivityStatus;
  status_display: string;
  executed_on: string | null;
  evidence: string;
}

export interface AnnualPlan {
  id: number;
  year: number;
  objectives: string;
  approved_on: string | null;
  activities: PlanActivity[];
}

export interface PlanProgress {
  year: number;
  cutoff_month: number;
  total: number;
  programmed_to_date: number;
  executed: number;
  progress_pct: number | null;
  annual_progress_pct: number | null;
}
