import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { areas } from "../../api/endpoints";
import { contractors, permits, type WorkPermit } from "../../api/sprint4";
import { ErrorBox, Field, Modal, Select } from "../../components/Form";
import { useAuth } from "../auth/AuthContext";

const TIPOS = [
  { value: "ALTURA", label: "Trabajo en altura" },
  { value: "CALIENTE", label: "Trabajo en caliente" },
  { value: "ESPACIO_CONFINADO", label: "Espacio confinado" },
  { value: "ELECTRICO", label: "Trabajo eléctrico" },
  { value: "EXCAVACION", label: "Excavación" },
  { value: "IZAJE", label: "Izaje de cargas" },
];
const ESTADO: Record<string, string> = {
  SOLICITADO: "pill-mid",
  AUTORIZADO: "pill-low",
  CERRADO: "",
  ANULADO: "pill-critical",
};
const FECHA = new Intl.DateTimeFormat("es-PE", { dateStyle: "short", timeStyle: "short" });

/** Permisos de trabajo de alto riesgo (US99). */
export default function PermitsPage() {
  const { canManage } = useAuth();
  const queryClient = useQueryClient();
  const [nuevo, setNuevo] = useState<boolean>(false);
  const [autorizar, setAutorizar] = useState<WorkPermit | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const vacio = {
    area: "", work_type: "ALTURA", description: "", valid_from: "", valid_until: "",
    executor_name: "", contractor: "",
  };
  const [form, setForm] = useState(vacio);

  const lista = useQuery({ queryKey: ["permits"], queryFn: permits.list });
  const listaAreas = useQuery({ queryKey: ["areas"], queryFn: areas.list });
  const listaContratistas = useQuery({ queryKey: ["contractors"], queryFn: contractors.list });
  const invalidar = () => queryClient.invalidateQueries({ queryKey: ["permits"] });

  const crear = useMutation({
    mutationFn: () =>
      permits.create({
        ...form,
        area: Number(form.area),
        contractor: form.contractor ? Number(form.contractor) : null,
        valid_from: new Date(form.valid_from).toISOString(),
        valid_until: new Date(form.valid_until).toISOString(),
      }),
    onSuccess: () => {
      invalidar();
      setNuevo(false);
      setForm(vacio);
    },
  });
  const autorizarPermiso = useMutation({
    mutationFn: () => permits.authorize(autorizar!.id, checks),
    onSuccess: () => {
      invalidar();
      setAutorizar(null);
    },
  });
  const cerrar = useMutation({ mutationFn: permits.close, onSuccess: invalidar });
  const anular = useMutation({ mutationFn: permits.cancel, onSuccess: invalidar });

  const set = (campo: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [campo]: v }));
  const vigentes = (lista.data ?? []).filter((p) => p.is_current).length;

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Permisos de trabajo de alto riesgo</h1>
          <p className="muted">
            {vigentes} vigente{vigentes === 1 ? "" : "s"} ahora. Solo se autorizan con todas las
            condiciones de seguridad verificadas.
          </p>
        </div>
        <button type="button" onClick={() => setNuevo(true)}>
          Solicitar permiso
        </button>
      </header>

      <section className="card">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>N°</th>
                <th>Trabajo</th>
                <th>Área / contratista</th>
                <th>Vigencia</th>
                <th>Estado</th>
                <th>
                  <span className="sr-only">Acciones</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {lista.data?.map((p) => (
                <tr key={p.id}>
                  <td>{p.number}</td>
                  <td>
                    <strong>{p.work_type_display}</strong>
                    <div className="small">{p.description}</div>
                    <div className="muted small">Ejecuta: {p.executor_name}</div>
                  </td>
                  <td>
                    {p.area_name}
                    {p.contractor_name && <div className="muted small">{p.contractor_name}</div>}
                  </td>
                  <td className="small">
                    {FECHA.format(new Date(p.valid_from))} –<br />
                    {FECHA.format(new Date(p.valid_until))}
                  </td>
                  <td>
                    <span className={`pill ${ESTADO[p.status]}`}>
                      {p.is_current ? "Vigente" : p.status.charAt(0) + p.status.slice(1).toLowerCase()}
                    </span>
                    {p.authorized_by_name && (
                      <div className="muted small">Autorizó: {p.authorized_by_name}</div>
                    )}
                  </td>
                  <td>
                    {canManage && p.status === "SOLICITADO" && (
                      <button
                        type="button"
                        className="link"
                        onClick={() => {
                          setChecks(p.checklist ?? {});
                          setAutorizar(p);
                        }}
                      >
                        Verificar y autorizar
                      </button>
                    )}
                    {canManage && p.status === "AUTORIZADO" && (
                      <button type="button" className="link" onClick={() => cerrar.mutate(p.id)}>
                        Cerrar
                      </button>
                    )}
                    {canManage && ["SOLICITADO", "AUTORIZADO"].includes(p.status) && (
                      <button type="button" className="link danger" onClick={() => anular.mutate(p.id)}>
                        Anular
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {!lista.data?.length && (
                <tr>
                  <td colSpan={6} className="muted">
                    No hay permisos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {nuevo && (
        <Modal title="Solicitar permiso de trabajo" onClose={() => setNuevo(false)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              crear.mutate();
            }}
          >
            <div className="form-grid">
              <Field label="Tipo de trabajo" required>
                <Select value={form.work_type} onChange={set("work_type")} options={TIPOS} required />
              </Field>
              <Field label="Área" required>
                <Select value={form.area} onChange={set("area")} required
                  options={(listaAreas.data ?? []).map((a) => ({ value: a.id, label: a.name }))} />
              </Field>
              <Field label="Contratista">
                <Select value={form.contractor} onChange={set("contractor")} placeholder="Personal propio"
                  options={(listaContratistas.data ?? []).map((c) => ({
                    value: c.id, label: c.is_observed ? `${c.name} (observada)` : c.name,
                  }))} />
              </Field>
              <Field label="Responsable de la ejecución" required>
                <input value={form.executor_name} onChange={(e) => set("executor_name")(e.target.value)} required />
              </Field>
              <Field label="Desde" required>
                <input type="datetime-local" value={form.valid_from}
                  onChange={(e) => set("valid_from")(e.target.value)} required />
              </Field>
              <Field label="Hasta" required>
                <input type="datetime-local" value={form.valid_until}
                  onChange={(e) => set("valid_until")(e.target.value)} required />
              </Field>
              <Field label="Descripción del trabajo" required>
                <textarea value={form.description} onChange={(e) => set("description")(e.target.value)} required />
              </Field>
            </div>
            <ErrorBox error={crear.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={crear.isPending}>Solicitar</button>
            </div>
          </form>
        </Modal>
      )}

      {autorizar && (
        <Modal title={`Permiso N° ${autorizar.number}: ${autorizar.work_type_display}`}
          onClose={() => setAutorizar(null)}>
          <p className="muted">Marca cada condición verificada en campo antes de autorizar.</p>
          <fieldset>
            <legend className="sr-only">Condiciones de seguridad</legend>
            <ul className="checklist">
              {autorizar.required_conditions.map((c) => (
                <li key={c}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!!checks[c]}
                      onChange={(e) => setChecks((x) => ({ ...x, [c]: e.target.checked }))}
                    />
                    {c}
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
          <ErrorBox error={autorizarPermiso.error} />
          <div className="actions" style={{ marginTop: 12 }}>
            <button
              type="button"
              onClick={() => autorizarPermiso.mutate()}
              disabled={
                autorizarPermiso.isPending ||
                !autorizar.required_conditions.every((c) => checks[c])
              }
            >
              Autorizar
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}
