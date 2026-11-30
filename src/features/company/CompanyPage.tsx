import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { companySettings, indicators } from "../../api/sprint4";
import { ErrorBox, Field } from "../../components/Form";
import { useAuth } from "../auth/AuthContext";

const fecha = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("es-PE");

/** Datos de la empresa (US107), suscripción (US108) y exportación completa (US109). */
export default function CompanyPage() {
  const { user } = useAuth();
  const esAdmin = user?.role === "ADMIN";
  const queryClient = useQueryClient();
  const empresa = useQuery({ queryKey: ["company-settings"], queryFn: companySettings.get });
  const suscripcion = useQuery({ queryKey: ["subscription"], queryFn: companySettings.subscription });
  const [form, setForm] = useState({
    name: "", address: "", worker_count: "", daily_summary_hour: "7", evidence_retention_days: "1825",
  });
  useEffect(() => {
    if (empresa.data) {
      setForm({
        name: empresa.data.name,
        address: empresa.data.address,
        worker_count: String(empresa.data.worker_count),
        daily_summary_hour: String(empresa.data.daily_summary_hour),
        evidence_retention_days: String(empresa.data.evidence_retention_days),
      });
    }
  }, [empresa.data]);

  const guardar = useMutation({
    mutationFn: () =>
      companySettings.update({
        name: form.name,
        address: form.address,
        worker_count: Number(form.worker_count),
        daily_summary_hour: Number(form.daily_summary_hour),
        evidence_retention_days: Number(form.evidence_retention_days),
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(["company-settings"], data);
      queryClient.invalidateQueries({ queryKey: ["subscription"] });
    },
  });
  const cambiarPlan = useMutation({
    mutationFn: companySettings.changePlan,
    onSuccess: (data) => queryClient.setQueryData(["subscription"], data),
  });
  const exportar = useMutation({ mutationFn: indicators.fullExport });

  const set = (campo: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));
  const s = suscripcion.data;

  return (
    <>
      <header className="page-head">
        <h1>Empresa y suscripción</h1>
        <p className="muted">
          {empresa.data ? `${empresa.data.name} · RUC ${empresa.data.ruc}` : "Cargando…"}
        </p>
      </header>

      <section className="card">
        <h2>Datos y configuración</h2>
        {empresa.data && (
          <p className={`small ${empresa.data.requires_committee ? "muted" : "aviso-texto"}`}>
            {empresa.data.requires_committee
              ? "Con 20 o más trabajadores la ley exige comité paritario de SST."
              : "Con menos de 20 trabajadores la ley admite un supervisor de SST en lugar de comité."}
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            guardar.mutate();
          }}
        >
          <div className="form-grid">
            <Field label="Razón social" required>
              <input value={form.name} onChange={set("name")} required />
            </Field>
            <Field label="RUC" hint="No se puede cambiar: identifica a la empresa ante SUNAFIL.">
              <input value={empresa.data?.ruc ?? ""} disabled />
            </Field>
            <Field label="Dirección">
              <input value={form.address} onChange={set("address")} />
            </Field>
            <Field label="Número de trabajadores" required>
              <input type="number" min={1} value={form.worker_count} onChange={set("worker_count")} required />
            </Field>
            <Field label="Hora del resumen diario al comité" hint="Hora local (0 a 23).">
              <input type="number" min={0} max={23} value={form.daily_summary_hour}
                onChange={set("daily_summary_hour")} />
            </Field>
            <Field label="Conservación de fotos (días)"
              hint="Pasado el plazo, se elimina la foto de un hallazgo cerrado y se conserva el registro.">
              <input type="number" min={30} value={form.evidence_retention_days}
                onChange={set("evidence_retention_days")} />
            </Field>
          </div>
          <ErrorBox error={guardar.error} />
          <div className="actions" style={{ marginTop: 12 }}>
            <button type="submit" disabled={guardar.isPending}>Guardar cambios</button>
            {guardar.isSuccess && <span className="muted small">Cambios guardados.</span>}
          </div>
        </form>
      </section>

      <section className="card">
        <h2>Suscripción</h2>
        {s && (
          <>
            <p>
              Plan vigente: <strong>{s.plan_label}</strong> · cubre hasta {s.covered_workers}{" "}
              trabajadores (declarados: {s.worker_count}) · renovación el {fecha(s.renewal_date)}.
            </p>
            <div className="kpi-grid">
              {s.plans.map((p) => (
                <article key={p.plan} className={`card kpi${p.plan === s.plan ? " plan-actual" : ""}`}>
                  <span className="kpi-label">{p.label}</span>
                  <strong className="kpi-value">{p.price ?? "A coordinar"}</strong>
                  <span className="small">Hasta {p.max_workers} trabajadores</span>
                  <span className="muted small">{p.description}</span>
                  {p.plan === s.plan ? (
                    <span className="pill pill-low">Plan actual</span>
                  ) : esAdmin ? (
                    <button type="button" className="secondary" disabled={!p.fits || cambiarPlan.isPending}
                      onClick={() => cambiarPlan.mutate(p.plan)}
                      title={p.fits ? undefined : "No cubre a los trabajadores declarados"}>
                      Cambiar a {p.label}
                    </button>
                  ) : null}
                </article>
              ))}
            </div>
            {!esAdmin && <p className="muted small">Solo el administrador cambia el plan.</p>}
            <ErrorBox error={cambiarPlan.error} />
          </>
        )}
      </section>

      {esAdmin && (
        <section className="card">
          <h2>Llevarme todos mis datos</h2>
          <p className="muted small">
            Descarga un .zip con todos los registros de la empresa en JSON y CSV, más las fotos y
            documentos. La descarga queda registrada en la auditoría.
          </p>
          <button type="button" className="secondary" onClick={() => exportar.mutate()}
            disabled={exportar.isPending}>
            {exportar.isPending ? "Preparando…" : "Exportar todos los datos"}
          </button>
          <ErrorBox error={exportar.error} />
        </section>
      )}
    </>
  );
}
