/** Controles de formulario reutilizables, para no repetir label + input en cada pantalla. */
import type { ReactNode } from "react";

interface FieldProps {
  label: string;
  children: ReactNode;
  hint?: string;
  required?: boolean;
}

export function Field({ label, children, hint, required }: FieldProps) {
  return (
    <label className="field">
      <span className="field-label">
        {label}
        {required && <span className="required"> *</span>}
      </span>
      {children}
      {hint && <span className="muted small">{hint}</span>}
    </label>
  );
}

interface SelectProps {
  value: string | number | "";
  onChange: (value: string) => void;
  options: { value: string | number; label: string }[];
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}

export function Select({
  value,
  onChange,
  options,
  placeholder = "Seleccionar…",
  required,
  disabled,
}: SelectProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      disabled={disabled}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

export function ErrorBox({ error }: { error: unknown }) {
  if (!error) return null;
  const detalle = extraerMensaje(error);
  return <p className="error">{detalle}</p>;
}

/** Convierte el cuerpo de error de DRF en algo legible para el usuario. */
export function extraerMensaje(error: unknown): string {
  const data = (error as { response?: { data?: unknown } })?.response?.data;
  if (!data) return "Ocurrió un error. Revisa la conexión con el servidor.";
  if (typeof data === "string") return data;
  if (Array.isArray(data)) return data.join(" ");
  return Object.entries(data as Record<string, unknown>)
    .map(([campo, mensajes]) => {
      const texto = Array.isArray(mensajes) ? mensajes.join(" ") : String(mensajes);
      if (campo === "detail" || campo === "non_field_errors") return texto;
      return `${CAMPOS[campo] ?? campo.replace(/_/g, " ")}: ${texto}`;
    })
    .join(" · ");
}

/**
 * Nombre legible de los campos que devuelve el API (US68): el usuario debe saber qué corregir
 * sin conocer el nombre interno del campo.
 */
const CAMPOS: Record<string, string> = {
  username: "Usuario", password: "Contraseña", password_confirm: "Confirmación de contraseña",
  first_name: "Nombres", last_name: "Apellidos", email: "Correo", dni: "DNI", phone: "Teléfono",
  role: "Rol", area: "Área", ruc: "RUC", name: "Nombre", address: "Dirección",
  worker_count: "Número de trabajadores", description: "Descripción", severity: "Severidad",
  kind: "Tipo", category: "Categoría", photo: "Foto", closure_note: "Acción correctiva",
  assigned_to: "Responsable", due_date: "Plazo", date: "Fecha", agent: "Agente",
  measured_value: "Valor medido", permissible_limit: "Límite permisible", unit: "Unidad",
  contract_start: "Inicio del contrato", contract_end: "Fin del contrato",
  contractor: "Contratista", valid_from: "Vigente desde", valid_until: "Vigente hasta",
  checklist: "Condiciones", plan: "Plan", held_on: "Fecha de la elección",
  period_end: "Fin del mandato", expires_on: "Vencimiento", workers: "Trabajadores",
  daily_summary_hour: "Hora del resumen diario",
  evidence_retention_days: "Conservación de fotos",
};

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button type="button" className="link" onClick={onClose}>
            Cerrar
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
