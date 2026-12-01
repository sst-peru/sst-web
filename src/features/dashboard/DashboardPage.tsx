import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { committee, exportar, metrics } from "../../api/endpoints";
import { indicators, type Variation } from "../../api/sprint4";
import { SEVERIDAD, SeveridadPill } from "../../components/Estados";
import { ErrorBox } from "../../components/Form";

const INDICADORES: { clave: string; etiqueta: string; sufijo?: string; formato?: (v: number | null) => string }[] = [
  { clave: "reports", etiqueta: "Reportes registrados" },
  { clave: "critical_reports", etiqueta: "Reportes críticos" },
  { clave: "closure_rate_pct", etiqueta: "Tasa de cierre", sufijo: " %" },
  { clave: "mttr_hours", etiqueta: "MTTR", formato: (v) => formatHours(v) },
  { clave: "inspection_compliance_pct", etiqueta: "Cumplimiento de inspecciones", sufijo: " %" },
  { clave: "accidents", etiqueta: "Accidentes e incidentes" },
];

function Tendencia({ v }: { v: Variation }) {
  if (v.trend === "sin_datos" || v.delta === null) return <span className="muted">Sin datos previos</span>;
  const clase = { mejora: "pill-low", empeora: "pill-critical", igual: "" }[v.trend];
  const texto = { mejora: "mejora", empeora: "empeora", igual: "sin cambio" }[v.trend];
  return (
    <span className={`pill ${clase}`}>
      {v.delta > 0 ? "+" : ""}
      {v.delta} · {texto}
    </span>
  );
}

function formatHours(hours: number | null | undefined) {
  if (hours === null || hours === undefined) return "—";
  if (hours < 24) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} días`;
}

export default function DashboardPage() {
  const [comparar, setComparar] = useState(false);
  const [dias, setDias] = useState(30);
  const comparacion = useQuery({
    queryKey: ["compare", dias],
    queryFn: () => indicators.compare(dias),
    enabled: comparar,
  });
  const pdf = useMutation({ mutationFn: () => indicators.dashboardPdf(dias) });
  const mttr = useQuery({ queryKey: ["mttr"], queryFn: () => metrics.mttr(90) });
  const compliance = useQuery({
    queryKey: ["compliance"],
    queryFn: () => metrics.compliance(90),
  });
  const comite = useQuery({
    queryKey: ["committee-compliance"],
    queryFn: committee.compliance,
  });

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Tablero de SST</h1>
          <p className="muted">Últimos 90 días</p>
        </div>
        <div className="actions">
          <button type="button" className="secondary" onClick={() => exportar("reports")}>
            Exportar reportes
          </button>
          <button type="button" className="secondary" onClick={() => exportar("inspections")}>
            Exportar inspecciones
          </button>
          <button type="button" onClick={() => pdf.mutate()} disabled={pdf.isPending}>
            {pdf.isPending ? "Generando…" : "Exportar tablero a PDF"}
          </button>
        </div>
      </header>
      <ErrorBox error={pdf.error} />

      <section className="kpi-grid">
        <article className="card kpi">
          <span className="kpi-label">MTTR de hallazgos</span>
          <strong className="kpi-value">{formatHours(mttr.data?.mttr_hours)}</strong>
          <span className="muted small">Tiempo promedio entre reporte y cierre</span>
        </article>

        <article className="card kpi">
          <span className="kpi-label">Hallazgos abiertos</span>
          <strong className="kpi-value">{mttr.data?.open_reports ?? "—"}</strong>
          <span className="muted small">Pendientes de cierre</span>
        </article>

        <article className="card kpi">
          <span className="kpi-label">Cumplimiento de inspecciones</span>
          <strong className="kpi-value">
            {compliance.data?.compliance_rate_pct !== null &&
            compliance.data?.compliance_rate_pct !== undefined
              ? `${compliance.data.compliance_rate_pct}%`
              : "—"}
          </strong>
          <span className="muted small">
            {compliance.data
              ? `${compliance.data.performed} de ${compliance.data.scheduled} programadas`
              : ""}
          </span>
        </article>

        <article className="card kpi">
          <span className="kpi-label">Inspecciones vencidas</span>
          <strong className="kpi-value alert">{compliance.data?.overdue ?? "—"}</strong>
          <span className="muted small">Pasaron su fecha y no se hicieron</span>
        </article>

        <article className="card kpi">
          <span className="kpi-label">Monitoreos de agentes vencidos</span>
          <strong className="kpi-value alert">
            {compliance.data?.overdue_monitoring ?? "—"}
          </strong>
          <span className="muted small">Mediciones programadas que no se hicieron</span>
        </article>

        <article className="card kpi">
          <span className="kpi-label">Acuerdos del comité</span>
          <strong className="kpi-value">
            {comite.data?.agreements_compliance_pct != null
              ? `${comite.data.agreements_compliance_pct}%`
              : "—"}
          </strong>
          <span className="muted small">
            {comite.data?.has_committee
              ? `${comite.data.agreements_done ?? 0} de ${comite.data.agreements_total ?? 0} cumplidos`
              : "Sin comité registrado"}
          </span>
        </article>

        <article className="card kpi">
          <span className="kpi-label">Actas registradas</span>
          <strong className="kpi-value">{comite.data?.meetings_total ?? 0}</strong>
          <span className="muted small">
            {comite.data?.meetings_with_quorum ?? 0} con quórum válido
          </span>
        </article>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Comparar con el periodo anterior</h2>
          <div className="actions">
            <label className="check">
              <input type="checkbox" checked={comparar} onChange={(e) => setComparar(e.target.checked)} />{" "}
              Comparar
            </label>
            <label className="sr-only" htmlFor="dias-comparacion">Duración del periodo</label>
            <select id="dias-comparacion" className="compacto" value={dias}
              onChange={(e) => setDias(Number(e.target.value))}>
              <option value={7}>7 días</option>
              <option value={30}>30 días</option>
              <option value={90}>90 días</option>
            </select>
          </div>
        </div>
        {comparar && comparacion.data && (
          <div className="table-scroll">
            <table>
              <caption className="muted small">
                {comparacion.data.current.from} al {comparacion.data.current.to} frente a{" "}
                {comparacion.data.previous.from} al {comparacion.data.previous.to}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Indicador</th>
                  <th scope="col">Periodo actual</th>
                  <th scope="col">Periodo anterior</th>
                  <th scope="col">Variación</th>
                </tr>
              </thead>
              <tbody>
                {INDICADORES.map(({ clave, etiqueta, sufijo, formato }) => {
                  const actual = comparacion.data.current[clave as keyof typeof comparacion.data.current] as number | null;
                  const previo = comparacion.data.previous[clave as keyof typeof comparacion.data.previous] as number | null;
                  const mostrar = (v: number | null) =>
                    formato ? formato(v) : v === null || v === undefined ? "—" : `${v}${sufijo ?? ""}`;
                  return (
                    <tr key={clave}>
                      <th scope="row">{etiqueta}</th>
                      <td>{mostrar(actual)}</td>
                      <td>{mostrar(previo)}</td>
                      <td><Tendencia v={comparacion.data.variation[clave]} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!comparar && <p className="muted small">Activa la comparación para ver si los indicadores mejoraron.</p>}
      </section>

      <section className="card">
        <h2>MTTR por severidad</h2>
        <table>
          <thead>
            <tr>
              <th>Severidad</th>
              <th>Hallazgos cerrados</th>
              <th>MTTR</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(mttr.data?.by_severity ?? {})
              .sort(([a], [b]) => (SEVERIDAD[a]?.orden ?? 9) - (SEVERIDAD[b]?.orden ?? 9))
              .map(([severity, row]) => (
              <tr key={severity}>
                <td><SeveridadPill valor={severity} /></td>
                <td>{row.closed}</td>
                <td>{formatHours(row.mttr_hours)}</td>
              </tr>
            ))}
            {!Object.keys(mttr.data?.by_severity ?? {}).length && (
              <tr>
                <td colSpan={3} className="muted">
                  Todavía no hay hallazgos cerrados en la ventana.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </>
  );
}
