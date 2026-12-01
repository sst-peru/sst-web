import { useQuery } from "@tanstack/react-query";
import { Fragment, useState } from "react";

import { security } from "../../api/sprint4";
import { Field, Select } from "../../components/Form";

const FECHA = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "medium" });

/** Nombre legible de cada tipo de registro auditado. */
const RECURSOS: Record<string, string> = {
  "reports.report": "Reporte", "reports.reportaction": "Bitácora de reporte",
  "reports.category": "Categoría", "accounts.user": "Usuario", "accounts.area": "Área",
  "accounts.company": "Empresa", "accounts.privacyconsent": "Consentimiento de privacidad",
  "accidents.accident": "Accidente", "accidents.investigation": "Investigación",
  "accidents.correctivemeasure": "Medida correctiva",
  "accidents.occupationaldisease": "Enfermedad ocupacional",
  "iperc.ipercmatrix": "Matriz IPERC", "iperc.ipercentry": "Peligro IPERC",
  "epp.eppitem": "EPP", "epp.eppdelivery": "Entrega de EPP",
  "inspections.inspectionschedule": "Programa de inspección", "inspections.inspection": "Inspección",
  "committee.committee": "Comité", "committee.committeemember": "Miembro del comité",
  "committee.meeting": "Acta", "committee.agreement": "Acuerdo",
  "committee.committeeelection": "Elección", "committee.electioncandidate": "Candidato",
  "training.trainingsession": "Capacitación", "training.trainingattendance": "Asistencia",
  "training.induction": "Inducción", "training.drill": "Simulacro",
  "riskmap.riskmap": "Mapa de riesgos", "riskmap.riskmarker": "Riesgo en el mapa",
  "riskmap.safetysign": "Señalización", "documents.document": "Documento",
  "documents.documentversion": "Versión de documento", "documents.documentreceipt": "Entrega de documento",
  "documents.annualplan": "Plan anual", "documents.planactivity": "Actividad del plan",
  "agents.monitoringprogram": "Programa de monitoreo", "agents.measurement": "Medición de agente",
  "contractors.contractor": "Contratista", "contractors.contractordocument": "Documento de contratista",
  "contractors.workpermit": "Permiso de trabajo", "experiments.assignment": "Asignación del experimento",
  "experiments.experiment": "Experimento", "notifications.notificationpreference": "Preferencia de aviso",
  "exports.ReportsExportView": "Exportación de reportes", "exports.IpercExportView": "Exportación IPERC",
  "exports.EppExportView": "Exportación de EPP", "exports.InspectionsExportView": "Exportación de inspecciones",
  "exports.CommitteeExportView": "Exportación de actas", "exports.DashboardPdfView": "Tablero en PDF",
  "exports.FullExportView": "Exportación completa",
};
const ACCIONES = [
  { value: "CREAR", label: "Creó" },
  { value: "MODIFICAR", label: "Modificó" },
  { value: "ELIMINAR", label: "Eliminó" },
  { value: "EXPORTAR", label: "Exportó" },
  { value: "CONSULTAR", label: "Consultó datos sensibles" },
];

/** Registro de auditoría (TS20) con exportaciones y consultas de datos personales (US113). */
export default function AuditPage() {
  const [accion, setAccion] = useState("");
  const [desde, setDesde] = useState("");
  const [pagina, setPagina] = useState(1);
  const [abierto, setAbierto] = useState<number | null>(null);
  const datos = useQuery({
    queryKey: ["audit-log", accion, desde, pagina],
    queryFn: () =>
      security.auditLog({
        action: accion || undefined,
        desde: desde || undefined,
        page: pagina,
      }),
  });

  return (
    <>
      <header className="page-head">
        <h1>Registro de auditoría</h1>
        <p className="muted">
          Quién creó, modificó, eliminó, exportó o consultó información, y cuándo. Las entradas no
          se pueden editar ni borrar.
        </p>
      </header>

      <section className="card">
        <div className="form-grid">
          <Field label="Acción">
            <Select
              value={accion}
              onChange={(v) => {
                setAccion(v);
                setPagina(1);
              }}
              options={ACCIONES}
              placeholder="Todas"
            />
          </Field>
          <Field label="Desde">
            <input
              type="date"
              value={desde}
              onChange={(e) => {
                setDesde(e.target.value);
                setPagina(1);
              }}
            />
          </Field>
        </div>
      </section>

      <section className="card">
        <p className="muted small">{datos.data?.count ?? 0} entradas</p>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Usuario</th>
                <th>Acción</th>
                <th>Registro</th>
                <th>IP</th>
                <th>
                  <span className="sr-only">Detalle</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {datos.data?.results.map((e) => (
                <Fragment key={e.id}>
                  <tr>
                    <td>{FECHA.format(new Date(e.created_at))}</td>
                    <td>{e.user_label}</td>
                    <td>{e.action_display}</td>
                    <td>
                      <span className="muted small">{RECURSOS[e.resource] ?? e.resource}</span>
                      <div>{e.object_repr}</div>
                    </td>
                    <td className="small">{e.ip}</td>
                    <td>
                      {Object.keys(e.changes).length > 0 && (
                        <button
                          type="button"
                          className="link"
                          aria-expanded={abierto === e.id}
                          onClick={() => setAbierto(abierto === e.id ? null : e.id)}
                        >
                          {abierto === e.id ? "Ocultar" : "Ver cambios"}
                        </button>
                      )}
                    </td>
                  </tr>
                  {abierto === e.id && (
                    <tr>
                      <td colSpan={6}>
                        <pre className="detalle-auditoria">
                          {JSON.stringify(e.changes, null, 2)}
                        </pre>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
        <div className="actions" style={{ marginTop: 12 }}>
          <button
            type="button"
            className="secondary"
            disabled={!datos.data?.previous}
            onClick={() => setPagina((p) => p - 1)}
          >
            Anterior
          </button>
          <span className="muted small">Página {pagina}</span>
          <button
            type="button"
            className="secondary"
            disabled={!datos.data?.next}
            onClick={() => setPagina((p) => p + 1)}
          >
            Siguiente
          </button>
        </div>
      </section>
    </>
  );
}
