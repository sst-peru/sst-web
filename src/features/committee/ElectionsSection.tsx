import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { elections, type CommitteeElection } from "../../api/sprint4";
import { ErrorBox, Field, Modal } from "../../components/Form";

const fecha = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("es-PE");

/** Elección de los representantes de los trabajadores (US122). */
export default function ElectionsSection({ canManage }: { canManage: boolean }) {
  const queryClient = useQueryClient();
  const lista = useQuery({ queryKey: ["elections"], queryFn: elections.list });
  const [nueva, setNueva] = useState(false);
  const [candidatoDe, setCandidatoDe] = useState<CommitteeElection | null>(null);
  const [form, setForm] = useState({
    convened_on: "", held_on: "", period_start: "", period_end: "", minutes: "",
  });
  const [candidato, setCandidato] = useState({ full_name: "", votes: "0", is_elected: false, is_alternate: false });
  const invalidar = () => queryClient.invalidateQueries({ queryKey: ["elections"] });

  const crear = useMutation({
    mutationFn: () => elections.create(form),
    onSuccess: () => {
      invalidar();
      setNueva(false);
    },
  });
  const agregar = useMutation({
    mutationFn: () =>
      elections.addCandidate({ ...candidato, votes: Number(candidato.votes), election: candidatoDe!.id }),
    onSuccess: () => {
      invalidar();
      setCandidato({ full_name: "", votes: "0", is_elected: false, is_alternate: false });
    },
  });
  const set = (campo: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [campo]: e.target.value }));

  return (
    <section className="card">
      <div className="card-head">
        <h2>Elección de representantes de los trabajadores</h2>
        {canManage && (
          <button type="button" className="secondary" onClick={() => setNueva(true)}>
            Registrar elección
          </button>
        )}
      </div>
      {lista.data?.map((e) => (
        <article key={e.id} className="eleccion">
          <p>
            <strong>Elección del {fecha(e.held_on)}</strong> · convocada el {fecha(e.convened_on)} ·
            mandato del {fecha(e.period_start)} al {fecha(e.period_end)} · {e.total_votes} votos
          </p>
          {e.minutes && <p className="small">{e.minutes}</p>}
          <table>
            <thead>
              <tr>
                <th>Candidato</th>
                <th>Votos</th>
                <th>Resultado</th>
              </tr>
            </thead>
            <tbody>
              {e.candidates.map((c) => (
                <tr key={c.id}>
                  <td>{c.full_name}</td>
                  <td>{c.votes}</td>
                  <td>
                    {c.is_elected ? (
                      <span className="pill pill-low">{c.is_alternate ? "Suplente" : "Elegido"}</span>
                    ) : (
                      <span className="muted">No elegido</span>
                    )}
                  </td>
                </tr>
              ))}
              {!e.candidates.length && (
                <tr>
                  <td colSpan={3} className="muted">Sin candidatos registrados.</td>
                </tr>
              )}
            </tbody>
          </table>
          {canManage && (
            <button type="button" className="link" onClick={() => setCandidatoDe(e)}>
              Agregar candidato
            </button>
          )}
        </article>
      ))}
      {!lista.data?.length && (
        <p className="muted">Todavía no se registró ningún proceso de elección.</p>
      )}

      {nueva && (
        <Modal title="Registrar elección" onClose={() => setNueva(false)}>
          <form onSubmit={(e) => { e.preventDefault(); crear.mutate(); }}>
            <div className="form-grid">
              <Field label="Convocatoria" required>
                <input type="date" value={form.convened_on} onChange={set("convened_on")} required />
              </Field>
              <Field label="Fecha de la elección" required>
                <input type="date" value={form.held_on} onChange={set("held_on")} required />
              </Field>
              <Field label="Inicio del mandato" required>
                <input type="date" value={form.period_start} onChange={set("period_start")} required />
              </Field>
              <Field label="Fin del mandato" required>
                <input type="date" value={form.period_end} onChange={set("period_end")} required />
              </Field>
              <Field label="Acta de la elección">
                <textarea value={form.minutes} onChange={set("minutes")} />
              </Field>
            </div>
            <ErrorBox error={crear.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={crear.isPending}>Guardar</button>
            </div>
          </form>
        </Modal>
      )}

      {candidatoDe && (
        <Modal title={`Candidato · elección del ${fecha(candidatoDe.held_on)}`} onClose={() => setCandidatoDe(null)}>
          <form onSubmit={(e) => { e.preventDefault(); agregar.mutate(); }}>
            <div className="form-grid">
              <Field label="Nombre completo" required>
                <input value={candidato.full_name}
                  onChange={(e) => setCandidato((c) => ({ ...c, full_name: e.target.value }))} required />
              </Field>
              <Field label="Votos" required>
                <input type="number" min={0} value={candidato.votes}
                  onChange={(e) => setCandidato((c) => ({ ...c, votes: e.target.value }))} required />
              </Field>
              <label className="check">
                <input type="checkbox" checked={candidato.is_elected}
                  onChange={(e) => setCandidato((c) => ({ ...c, is_elected: e.target.checked }))} /> Elegido
              </label>
              <label className="check">
                <input type="checkbox" checked={candidato.is_alternate}
                  onChange={(e) => setCandidato((c) => ({ ...c, is_alternate: e.target.checked }))} /> Suplente
              </label>
            </div>
            <ErrorBox error={agregar.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={agregar.isPending}>Agregar</button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}
