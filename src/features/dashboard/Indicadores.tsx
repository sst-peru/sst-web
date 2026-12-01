/**
 * Tarjeta de indicador y gráfico de MTTR por severidad del tablero.
 *
 * El estado de cada tarjeta (positivo, pendiente, crítico) se deriva del valor real que
 * devuelve el API; nunca se muestra un valor que no venga del sistema.
 */
import type { ReactNode } from "react";

import { IconoMenu } from "../../components/IconosMenu";
import { SEVERIDAD } from "../../components/Estados";

export type EstadoIndicador = "positivo" | "pendiente" | "critico" | "neutral";

const TEXTO_ESTADO: Record<EstadoIndicador, string> = {
  positivo: "En orden",
  pendiente: "Requiere seguimiento",
  critico: "Requiere acción",
  neutral: "",
};

export function TarjetaIndicador({
  icono,
  etiqueta,
  valor,
  detalle,
  estado = "neutral",
  nota,
}: {
  icono: string;
  etiqueta: string;
  valor: ReactNode;
  detalle?: ReactNode;
  estado?: EstadoIndicador;
  nota?: string;
}) {
  return (
    <article className={`card indicador indicador-${estado}`}>
      <div className="indicador-cabecera">
        <span className="indicador-icono">
          <IconoMenu nombre={icono} tamano={18} />
        </span>
        <span className="indicador-etiqueta">{etiqueta}</span>
      </div>
      <strong className="indicador-valor">{valor}</strong>
      {detalle && <span className="indicador-detalle">{detalle}</span>}
      {estado !== "neutral" && (
        <span className="indicador-estado">
          <span className="punto" aria-hidden="true" />
          {nota ?? TEXTO_ESTADO[estado]}
        </span>
      )}
    </article>
  );
}

export function formatHours(hours: number | null | undefined) {
  if (hours === null || hours === undefined) return "—";
  if (hours < 24) return `${hours.toFixed(1)} h`;
  return `${(hours / 24).toFixed(1)} días`;
}

const COLOR_SEVERIDAD: Record<string, string> = {
  CRITICA: "var(--grafico-critica)",
  ALTA: "var(--grafico-alta)",
  MEDIA: "var(--grafico-media)",
  BAJA: "var(--grafico-baja)",
};

/** Barras horizontales del MTTR por severidad, a partir de los datos del endpoint /metrics/mttr/. */
export function GraficoMttr({
  datos,
}: {
  datos: Record<string, { mttr_hours: number; closed: number }>;
}) {
  const filas = Object.entries(datos).sort(
    ([a], [b]) => (SEVERIDAD[a]?.orden ?? 9) - (SEVERIDAD[b]?.orden ?? 9),
  );
  if (!filas.length) return null;
  const maximo = Math.max(...filas.map(([, f]) => f.mttr_hours), 1);
  const resumen = filas
    .map(([s, f]) => `${SEVERIDAD[s]?.etiqueta ?? s}: ${formatHours(f.mttr_hours)}`)
    .join("; ");

  return (
    <figure className="grafico-mttr" role="img" aria-label={`MTTR por severidad. ${resumen}.`}>
      {filas.map(([severidad, fila]) => (
        <div key={severidad} className="grafico-fila">
          <span className="grafico-etiqueta">{SEVERIDAD[severidad]?.etiqueta ?? severidad}</span>
          <span className="grafico-pista">
            <span
              className="grafico-barra"
              style={{
                width: `${Math.max((fila.mttr_hours / maximo) * 100, 2)}%`,
                background: COLOR_SEVERIDAD[severidad] ?? "var(--gray-500)",
              }}
            />
          </span>
          <span className="grafico-valor">
            {formatHours(fila.mttr_hours)}
            <span className="muted"> · {fila.closed} cerrados</span>
          </span>
        </div>
      ))}
      <figcaption className="muted small">
        Horas promedio entre el reporte y el cierre de los hallazgos cerrados en los últimos 90
        días. La barra más larga es la severidad que más tarda en atenderse.
      </figcaption>
    </figure>
  );
}
