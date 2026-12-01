/**
 * Etiquetas de estado y formatos compartidos, para que la severidad, el estado y las fechas se
 * vean igual en todas las pantallas (US65).
 */
export const SEVERIDAD: Record<string, { etiqueta: string; clase: string; orden: number }> = {
  CRITICA: { etiqueta: "Crítica", clase: "pill-critical", orden: 0 },
  ALTA: { etiqueta: "Alta", clase: "pill-high", orden: 1 },
  MEDIA: { etiqueta: "Media", clase: "pill-mid", orden: 2 },
  BAJA: { etiqueta: "Baja", clase: "pill-low", orden: 3 },
};

export const ESTADO_REPORTE: Record<string, { etiqueta: string; clase: string }> = {
  ABIERTO: { etiqueta: "Abierto", clase: "pill-critical" },
  EN_PROCESO: { etiqueta: "En proceso", clase: "pill-mid" },
  CERRADO: { etiqueta: "Cerrado", clase: "pill-low" },
  DESCARTADO: { etiqueta: "Descartado", clase: "pill-neutral" },
};

export function SeveridadPill({ valor }: { valor: string }) {
  const s = SEVERIDAD[valor];
  return <span className={`pill ${s?.clase ?? "pill-neutral"}`}>{s?.etiqueta ?? valor}</span>;
}

export function EstadoReportePill({ valor }: { valor: string }) {
  const e = ESTADO_REPORTE[valor];
  return <span className={`pill ${e?.clase ?? "pill-neutral"}`}>{e?.etiqueta ?? valor}</span>;
}

/** Fecha sin hora del API ("2026-10-24") en formato local, sin correrse un día por la zona. */
export function fechaCorta(iso: string | null | undefined): string {
  if (!iso) return "—";
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return fecha.toLocaleDateString("es-PE");
}
