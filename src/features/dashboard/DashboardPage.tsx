import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { committee, exportar, metrics } from "../../api/endpoints";
import { indicators, type Variation } from "../../api/sprint4";
import { SEVERIDAD, SeveridadPill } from "../../components/Estados";
import { ErrorBox } from "../../components/Form";
import { formatHours, GraficoMttr, TarjetaIndicador, type EstadoIndicador } from "./Indicadores";

const INDICADORES: {
  clave: string;
  etiqueta: string;
  sufijo?: string;
  formato?: (v: number | null) => string;
}[] = [
  { clave: "reports", etiqueta: "Reportes registrados" },
  { clave: "critical_reports", etiqueta: "Reportes críticos" },
  { clave: "closure_rate_pct", etiqueta: "Tasa de cierre", sufijo: " %" },
  { clave: "mttr_hours", etiqueta: "MTTR", formato: (v) => formatHours(v) },
  {
    clave: "inspection_compliance_pct",
    etiqueta: "Cumplimiento de inspecciones",
    sufijo: " %",
  },
  { clave: "accidents", etiqueta: "Accidentes e incidentes" },
];

function Tendencia({ v }: { v: Variation }) {
  if (v.trend === "sin_datos" || v.delta === null)
    return <span className="muted">Sin datos previos</span>;
  const clase = { mejora: "pill-low", empeora: "pill-critical", igual: "" }[v.trend];
  const texto = { mejora: "mejora", empeora: "empeora", igual: "sin cambio" }[v.trend];
  return (
    <span className={`pill ${clase}`}>
      {v.delta > 0 ? "+" : ""}
      {v.delta} · {texto}
    </span>
  );
}

/** Estado de un porcentaje frente a su meta: la meta del plan anual es el 100 %. */
function estadoPorcentaje(valor: number | null | undefined): EstadoIndicador {
  if (valor === null || valor === undefined) return "neutral";
  if (valor >= 100) return "positivo";
  return valor >= 70 ? "pendiente" : "critico";
}

/** Un conteo de vencidos: cero está en orden; cualquier vencido requiere acción. */
function estadoVencidos(valor: number | null | undefined): EstadoIndicador {
  if (valor === null || valor === undefined) return "neutral";
  return valor > 0 ? "critico" : "positivo";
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
  const mttr = useQuery({
    queryKey: ["mttr"],
    queryFn: () => metrics.mttr(90),
  });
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

      <section className="indicadores indicadores-4" aria-label="Indicadores principales">
        <TarjetaIndicador
          icono="reloj"
          etiqueta="MTTR de hallazgos"
          valor={formatHours(mttr.data?.mttr_hours)}
          detalle="Tiempo promedio entre reporte y cierre"
        />
        <TarjetaIndicador
          icono="reportes"
          etiqueta="Hallazgos abiertos"
          valor={mttr.data?.open_reports ?? "—"}
          detalle="Pendientes de cierre"
          estado={mttr.data ? (mttr.data.open_reports > 0 ? "pendiente" : "positivo") : "neutral"}
          nota={mttr.data && mttr.data.open_reports > 0 ? "Por atender" : undefined}
        />
        <TarjetaIndicador
          icono="inspecciones"
          etiqueta="Cumplimiento de inspecciones"
          valor={
            compliance.data?.compliance_rate_pct != null
              ? `${compliance.data?.compliance_rate_pct}%`
              : "—"
          }
          detalle={
            compliance.data
              ? `${compliance.data.performed} de ${compliance.data.scheduled} programadas`
              : undefined
          }
          estado={estadoPorcentaje(compliance.data?.compliance_rate_pct)}
          nota={
            compliance.data?.compliance_rate_pct != null &&
            compliance.data?.compliance_rate_pct < 100
              ? "Meta del plan anual: 100 %"
              : undefined
          }
        />
        <TarjetaIndicador
          icono="accidentes"
          etiqueta="Inspecciones vencidas"
          valor={compliance.data?.overdue ?? "—"}
          detalle="Pasaron su fecha y no se hicieron"
          estado={estadoVencidos(compliance.data?.overdue)}
        />
      </section>

      <section
        className="indicadores indicadores-3"
        aria-label="Indicadores del comité y del monitoreo"
      >
        <TarjetaIndicador
          icono="agentes"
          etiqueta="Monitoreos de agentes vencidos"
          valor={compliance.data?.overdue_monitoring ?? "—"}
          detalle="Mediciones programadas que no se hicieron"
          estado={estadoVencidos(compliance.data?.overdue_monitoring)}
        />
        <TarjetaIndicador
          icono="check"
          etiqueta="Acuerdos del comité"
          valor={
            comite.data?.agreements_compliance_pct != null
              ? `${comite.data.agreements_compliance_pct}%`
              : "—"
          }
          detalle={
            comite.data?.has_committee
              ? `${comite.data.agreements_done ?? 0} de ${comite.data.agreements_total ?? 0} cumplidos`
              : "Sin comité registrado"
          }
          estado={estadoPorcentaje(comite.data?.agreements_compliance_pct)}
          nota={
            comite.data?.agreements_compliance_pct != null &&
            comite.data.agreements_compliance_pct < 100
              ? "Acuerdos pendientes de cumplir"
              : undefined
          }
        />
        <TarjetaIndicador
          icono="acta"
          etiqueta="Actas registradas"
          valor={comite.data?.meetings_total ?? 0}
          detalle={`${comite.data?.meetings_with_quorum ?? 0} con quórum válido`}
          estado={
            comite.data?.meetings_total
              ? comite.data.meetings_with_quorum === comite.data.meetings_total
                ? "positivo"
                : "pendiente"
              : "neutral"
          }
          nota={
            comite.data?.meetings_total &&
            comite.data.meetings_with_quorum === comite.data.meetings_total
              ? "Todas con quórum"
              : undefined
          }
        />
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Comparar con el periodo anterior</h2>
          <div className="actions">
            <label className="check">
              <input
                type="checkbox"
                checked={comparar}
                onChange={(e) => setComparar(e.target.checked)}
              />{" "}
              Comparar
            </label>
            <label className="sr-only" htmlFor="dias-comparacion">
              Duración del periodo
            </label>
            <select
              id="dias-comparacion"
              className="compacto"
              value={dias}
              onChange={(e) => setDias(Number(e.target.value))}
            >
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
                  const actual = comparacion.data.current[
                    clave as keyof typeof comparacion.data.current
                  ] as number | null;
                  const previo = comparacion.data.previous[
                    clave as keyof typeof comparacion.data.previous
                  ] as number | null;
                  const mostrar = (v: number | null) =>
                    formato
                      ? formato(v)
                      : v === null || v === undefined
                        ? "—"
                        : `${v}${sufijo ?? ""}`;
                  return (
                    <tr key={clave}>
                      <th scope="row">{etiqueta}</th>
                      <td>{mostrar(actual)}</td>
                      <td>{mostrar(previo)}</td>
                      <td>
                        <Tendencia v={comparacion.data.variation[clave]} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!comparar && (
          <p className="muted small">
            Activa la comparación para ver si los indicadores mejoraron.
          </p>
        )}
      </section>

      <section className="card">
        <h2>MTTR por severidad</h2>
        <div className="mttr-contenido">
          <GraficoMttr datos={mttr.data?.by_severity ?? {}} />
          <div className="mttr-tabla">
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
                      <td>
                        <SeveridadPill valor={severity} />
                      </td>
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
          </div>
        </div>
      </section>
    </>
  );
}
