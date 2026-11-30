import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";

import { areas } from "../../api/endpoints";
import { agents } from "../../api/sprint4";
import { ErrorBox, Field, Modal, Select } from "../../components/Form";
import { useAuth } from "../auth/AuthContext";

const TIPOS = [
  { value: "FISICO", label: "Físico" },
  { value: "QUIMICO", label: "Químico" },
  { value: "BIOLOGICO", label: "Biológico" },
  { value: "ERGONOMICO", label: "Disergonómico" },
  { value: "PSICOSOCIAL", label: "Psicosocial" },
];
const FRECUENCIAS = [
  { value: "MENSUAL", label: "Mensual" },
  { value: "TRIMESTRAL", label: "Trimestral" },
  { value: "SEMESTRAL", label: "Semestral" },
  { value: "ANUAL", label: "Anual" },
];
const fecha = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("es-PE");

/** Monitoreo de agentes ocupacionales (US93 a US95). */
export default function AgentsPage() {
  const { canManage } = useAuth();
  const queryClient = useQueryClient();
  const [modal, setModal] = useState<"medicion" | "programa" | null>(null);
  const [soloExcedidas, setSoloExcedidas] = useState(false);
  const vacioMedicion = {
    program: "", area: "", agent_type: "FISICO", agent: "", measured_value: "",
    permissible_limit: "", unit: "", measured_on: new Date().toISOString().slice(0, 10),
    method: "", notes: "",
  };
  const [medicion, setMedicion] = useState(vacioMedicion);
  const [programa, setPrograma] = useState({
    area: "", agent_type: "FISICO", agent: "", frequency: "TRIMESTRAL", next_due: "",
  });

  const listaAreas = useQuery({ queryKey: ["areas"], queryFn: areas.list });
  const programas = useQuery({ queryKey: ["agent-programs"], queryFn: agents.programs });
  const mediciones = useQuery({
    queryKey: ["agent-measurements", soloExcedidas],
    queryFn: () => agents.measurements(soloExcedidas ? { exceeds: "true" } : undefined),
  });
  const invalidar = () => {
    queryClient.invalidateQueries({ queryKey: ["agent-programs"] });
    queryClient.invalidateQueries({ queryKey: ["agent-measurements"] });
  };

  const crearMedicion = useMutation({
    mutationFn: () =>
      agents.createMeasurement({
        ...medicion,
        program: medicion.program ? Number(medicion.program) : null,
        area: Number(medicion.area),
      }),
    onSuccess: () => {
      invalidar();
      setModal(null);
      setMedicion(vacioMedicion);
    },
  });
  const crearPrograma = useMutation({
    mutationFn: () => agents.createProgram({ ...programa, area: Number(programa.area) }),
    onSuccess: () => {
      invalidar();
      setModal(null);
    },
  });
  const generarIperc = useMutation({ mutationFn: agents.generateIperc, onSuccess: invalidar });

  const opcionesAreas = (listaAreas.data ?? []).map((a) => ({ value: a.id, label: a.name }));
  const vencidos = (programas.data ?? []).filter((p) => p.is_overdue);
  const excedidas = (mediciones.data ?? []).filter((m) => m.exceeds_limit).length;
  const setM = (campo: keyof typeof medicion) => (v: string) =>
    setMedicion((m) => ({ ...m, [campo]: v }));

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Monitoreo de agentes ocupacionales</h1>
          <p className="muted">
            Agentes físicos, químicos, biológicos, disergonómicos y psicosociales con su límite
            permisible (art. 33 del D.S. N° 005-2012-TR).
          </p>
        </div>
        {canManage && (
          <div className="actions">
            <button type="button" className="secondary" onClick={() => setModal("programa")}>
              Programar monitoreo
            </button>
            <button type="button" onClick={() => setModal("medicion")}>
              Registrar medición
            </button>
          </div>
        )}
      </header>

      {vencidos.length > 0 && (
        <p className="card aviso" role="alert">
          {vencidos.length} monitoreo{vencidos.length > 1 ? "s" : ""} vencido
          {vencidos.length > 1 ? "s" : ""}:{" "}
          {vencidos.map((p) => `${p.agent} en ${p.area_name}`).join(", ")}.
        </p>
      )}

      <section className="card">
        <h2>Programa de monitoreos</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Agente</th>
                <th>Tipo</th>
                <th>Área</th>
                <th>Frecuencia</th>
                <th>Próximo monitoreo</th>
              </tr>
            </thead>
            <tbody>
              {programas.data?.map((p) => (
                <tr key={p.id} className={p.is_overdue ? "fila-alerta" : undefined}>
                  <td>{p.agent}</td>
                  <td>{p.agent_type_display}</td>
                  <td>{p.area_name}</td>
                  <td>{FRECUENCIAS.find((f) => f.value === p.frequency)?.label}</td>
                  <td>
                    {fecha(p.next_due)}{" "}
                    {p.is_overdue && <span className="pill pill-critical">Vencido</span>}
                  </td>
                </tr>
              ))}
              {!programas.data?.length && (
                <tr>
                  <td colSpan={5} className="muted">
                    Sin monitoreos programados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="card-head">
          <h2>Mediciones</h2>
          <label className="check">
            <input
              type="checkbox"
              checked={soloExcedidas}
              onChange={(e) => setSoloExcedidas(e.target.checked)}
            />{" "}
            Solo las que superan el límite
          </label>
        </div>
        {!soloExcedidas && excedidas > 0 && (
          <p className="muted small">{excedidas} medición(es) fuera del límite permisible.</p>
        )}
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Agente</th>
                <th>Área</th>
                <th>Medido</th>
                <th>Límite</th>
                <th>Estado</th>
                <th>Matriz IPERC</th>
              </tr>
            </thead>
            <tbody>
              {mediciones.data?.map((m) => (
                <tr key={m.id} className={m.exceeds_limit ? "fila-alerta" : undefined}>
                  <td>{fecha(m.measured_on)}</td>
                  <td>
                    {m.agent}
                    <div className="muted small">{m.agent_type_display}</div>
                  </td>
                  <td>{m.area_name}</td>
                  <td>
                    {Number(m.measured_value)} {m.unit}
                  </td>
                  <td>
                    {Number(m.permissible_limit)} {m.unit}
                  </td>
                  <td>
                    {m.exceeds_limit ? (
                      <span className="pill pill-critical">Excede el límite</span>
                    ) : (
                      <span className="pill pill-low">Dentro del límite</span>
                    )}
                  </td>
                  <td>
                    {m.iperc_entry ? (
                      <Link to="/iperc">Registrado en la matriz</Link>
                    ) : m.exceeds_limit && canManage ? (
                      <button
                        type="button"
                        className="link"
                        onClick={() => generarIperc.mutate(m.id)}
                        disabled={generarIperc.isPending}
                      >
                        Registrar riesgo en IPERC
                      </button>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {!mediciones.data?.length && (
                <tr>
                  <td colSpan={7} className="muted">
                    Sin mediciones registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <ErrorBox error={generarIperc.error} />
      </section>

      {modal === "medicion" && (
        <Modal title="Registrar medición" onClose={() => setModal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              crearMedicion.mutate();
            }}
          >
            <div className="form-grid">
              <Field label="Programa (opcional)">
                <Select
                  value={medicion.program}
                  onChange={(v) => {
                    const p = programas.data?.find((x) => String(x.id) === v);
                    setMedicion((m) => ({
                      ...m,
                      program: v,
                      ...(p ? { area: String(p.area), agent: p.agent, agent_type: p.agent_type } : {}),
                    }));
                  }}
                  options={(programas.data ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.agent} · ${p.area_name}`,
                  }))}
                  placeholder="Medición puntual"
                />
              </Field>
              <Field label="Área" required>
                <Select value={medicion.area} onChange={setM("area")} options={opcionesAreas} required />
              </Field>
              <Field label="Tipo de agente" required>
                <Select value={medicion.agent_type} onChange={setM("agent_type")} options={TIPOS} required />
              </Field>
              <Field label="Agente" required hint="Ej.: ruido, sílice, iluminación">
                <input value={medicion.agent} onChange={(e) => setM("agent")(e.target.value)} required />
              </Field>
              <Field label="Valor medido" required>
                <input type="number" step="any" value={medicion.measured_value}
                  onChange={(e) => setM("measured_value")(e.target.value)} required />
              </Field>
              <Field label="Límite permisible" required>
                <input type="number" step="any" min="0" value={medicion.permissible_limit}
                  onChange={(e) => setM("permissible_limit")(e.target.value)} required />
              </Field>
              <Field label="Unidad" required hint="Ej.: dB(A), mg/m³, lux">
                <input value={medicion.unit} onChange={(e) => setM("unit")(e.target.value)} required />
              </Field>
              <Field label="Fecha de medición" required>
                <input type="date" value={medicion.measured_on}
                  onChange={(e) => setM("measured_on")(e.target.value)} required />
              </Field>
              <Field label="Método o equipo">
                <input value={medicion.method} onChange={(e) => setM("method")(e.target.value)} />
              </Field>
            </div>
            <ErrorBox error={crearMedicion.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={crearMedicion.isPending}>Guardar</button>
            </div>
          </form>
        </Modal>
      )}

      {modal === "programa" && (
        <Modal title="Programar monitoreo" onClose={() => setModal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              crearPrograma.mutate();
            }}
          >
            <div className="form-grid">
              <Field label="Área" required>
                <Select value={programa.area} onChange={(v) => setPrograma((p) => ({ ...p, area: v }))}
                  options={opcionesAreas} required />
              </Field>
              <Field label="Tipo de agente" required>
                <Select value={programa.agent_type}
                  onChange={(v) => setPrograma((p) => ({ ...p, agent_type: v }))} options={TIPOS} required />
              </Field>
              <Field label="Agente" required>
                <input value={programa.agent}
                  onChange={(e) => setPrograma((p) => ({ ...p, agent: e.target.value }))} required />
              </Field>
              <Field label="Frecuencia" required>
                <Select value={programa.frequency}
                  onChange={(v) => setPrograma((p) => ({ ...p, frequency: v }))} options={FRECUENCIAS} required />
              </Field>
              <Field label="Primer monitoreo" required>
                <input type="date" value={programa.next_due}
                  onChange={(e) => setPrograma((p) => ({ ...p, next_due: e.target.value }))} required />
              </Field>
            </div>
            <ErrorBox error={crearPrograma.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={crearPrograma.isPending}>Guardar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
