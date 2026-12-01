import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type ChangeEvent } from "react";

import { contractors, type Contractor } from "../../api/sprint4";
import { ErrorBox, Field, Modal, Select } from "../../components/Form";
import { useAuth } from "../auth/AuthContext";

const DOCUMENTOS = [
  { value: "SCTR", label: "SCTR" },
  { value: "PLAN_SST", label: "Plan de SST de la contratista" },
  { value: "IPERC", label: "Matriz IPERC de la contratista" },
  { value: "EXAMENES", label: "Exámenes médicos ocupacionales" },
  { value: "CAPACITACION", label: "Constancia de inducción y capacitación" },
  { value: "OTRO", label: "Otro" },
];
const fecha = (iso: string | null) =>
  iso ? new Date(`${iso}T00:00:00`).toLocaleDateString("es-PE") : "—";

/** Contratistas y su documentación de seguridad (US96 y US97). */
export default function ContractorsPage() {
  const { canManage } = useAuth();
  const queryClient = useQueryClient();
  const [modal, setModal] = useState<"contratista" | Contractor | null>(null);
  const vacio = {
    name: "", ruc: "", activity: "", contract_start: "", contract_end: "",
    sst_contact_name: "", sst_contact_email: "", sst_contact_phone: "",
  };
  const [nueva, setNueva] = useState(vacio);
  const [documento, setDocumento] = useState({ kind: "SCTR", description: "", issued_on: "", expires_on: "" });

  const lista = useQuery({ queryKey: ["contractors"], queryFn: contractors.list });
  const invalidar = () => queryClient.invalidateQueries({ queryKey: ["contractors"] });

  const crear = useMutation({
    mutationFn: () => contractors.create(nueva),
    onSuccess: () => {
      invalidar();
      setModal(null);
      setNueva(vacio);
    },
  });
  const agregarDoc = useMutation({
    mutationFn: (contractor: number) =>
      contractors.addDocument({
        contractor,
        ...documento,
        issued_on: documento.issued_on || null,
        expires_on: documento.expires_on || null,
      }),
    onSuccess: () => {
      invalidar();
      setModal(null);
      setDocumento({ kind: "SCTR", description: "", issued_on: "", expires_on: "" });
    },
  });

  const observadas = (lista.data ?? []).filter((c) => c.is_observed).length;
  const setN = (campo: keyof typeof nueva) => (e: ChangeEvent<HTMLInputElement>) =>
    setNueva((n) => ({ ...n, [campo]: e.target.value }));

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Empresas contratistas</h1>
          <p className="muted">
            {lista.data?.length ?? 0} contratistas registradas
            {observadas > 0 && ` · ${observadas} observada${observadas > 1 ? "s" : ""}`} · art. 68
            de la Ley N° 29783
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={() => setModal("contratista")}>
            Registrar contratista
          </button>
        )}
      </header>

      {lista.data?.map((c) => (
        <section key={c.id} className={`card${c.is_observed ? " card-observada" : ""}`}>
          <div className="card-head">
            <div>
              <h2>{c.name}</h2>
              <p className="muted small">
                RUC {c.ruc} · {c.activity} · Contrato del {fecha(c.contract_start)} al{" "}
                {fecha(c.contract_end)} · Responsable de SST: {c.sst_contact_name}
                {c.sst_contact_email && ` (${c.sst_contact_email})`} · {c.worker_count} trabajador
                {c.worker_count === 1 ? "" : "es"} con cuenta
              </p>
            </div>
            {c.is_observed ? (
              <span className="pill pill-critical">Observada</span>
            ) : (
              <span className="pill pill-low">Habilitada</span>
            )}
          </div>
          {c.is_observed && (
            <ul className="alerta-bloque" role="alert">
              {c.observations.map((o) => (
                <li key={o}>{o}: no debe ingresar a las instalaciones hasta regularizarlo.</li>
              ))}
            </ul>
          )}
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Documento</th>
                  <th>Emitido</th>
                  <th>Vence</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {c.documents.map((d) => (
                  <tr key={d.id} className={d.is_expired ? "fila-alerta" : undefined}>
                    <td>
                      {d.kind_display}
                      {d.description && <div className="muted small">{d.description}</div>}
                    </td>
                    <td>{fecha(d.issued_on)}</td>
                    <td>{fecha(d.expires_on)}</td>
                    <td>
                      {d.is_expired ? (
                        <span className="pill pill-critical">Vencido</span>
                      ) : (
                        <span className="pill pill-low">Vigente</span>
                      )}
                    </td>
                  </tr>
                ))}
                {!c.documents.length && (
                  <tr>
                    <td colSpan={4} className="muted">
                      Sin documentos registrados.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {canManage && (
            <div className="actions" style={{ marginTop: 10 }}>
              <button type="button" className="secondary" onClick={() => setModal(c)}>
                Agregar documento
              </button>
            </div>
          )}
        </section>
      ))}
      {!lista.isLoading && !lista.data?.length && (
        <p className="card muted">Todavía no hay contratistas registradas.</p>
      )}

      {modal === "contratista" && (
        <Modal title="Registrar contratista" onClose={() => setModal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              crear.mutate();
            }}
          >
            <div className="form-grid">
              <Field label="Razón social" required>
                <input value={nueva.name} onChange={setN("name")} required />
              </Field>
              <Field label="RUC" required>
                <input value={nueva.ruc} onChange={setN("ruc")} inputMode="numeric" maxLength={11} required />
              </Field>
              <Field label="Actividad" required>
                <input value={nueva.activity} onChange={setN("activity")} required />
              </Field>
              <Field label="Inicio del contrato" required>
                <input type="date" value={nueva.contract_start} onChange={setN("contract_start")} required />
              </Field>
              <Field label="Fin del contrato" required>
                <input type="date" value={nueva.contract_end} onChange={setN("contract_end")} required />
              </Field>
              <Field label="Responsable de SST" required>
                <input value={nueva.sst_contact_name} onChange={setN("sst_contact_name")} required />
              </Field>
              <Field label="Correo del responsable">
                <input type="email" value={nueva.sst_contact_email} onChange={setN("sst_contact_email")} />
              </Field>
              <Field label="Teléfono del responsable">
                <input value={nueva.sst_contact_phone} onChange={setN("sst_contact_phone")} />
              </Field>
            </div>
            <ErrorBox error={crear.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={crear.isPending}>Guardar</button>
            </div>
          </form>
        </Modal>
      )}

      {modal && modal !== "contratista" && (
        <Modal title={`Documento de ${modal.name}`} onClose={() => setModal(null)}>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              agregarDoc.mutate(modal.id);
            }}
          >
            <div className="form-grid">
              <Field label="Tipo" required>
                <Select value={documento.kind} onChange={(v) => setDocumento((d) => ({ ...d, kind: v }))}
                  options={DOCUMENTOS} required />
              </Field>
              <Field label="Descripción">
                <input value={documento.description}
                  onChange={(e) => setDocumento((d) => ({ ...d, description: e.target.value }))} />
              </Field>
              <Field label="Emitido el">
                <input type="date" value={documento.issued_on}
                  onChange={(e) => setDocumento((d) => ({ ...d, issued_on: e.target.value }))} />
              </Field>
              <Field label="Vence el">
                <input type="date" value={documento.expires_on}
                  onChange={(e) => setDocumento((d) => ({ ...d, expires_on: e.target.value }))} />
              </Field>
            </div>
            <ErrorBox error={agregarDoc.error} />
            <div className="actions" style={{ marginTop: 16 }}>
              <button type="submit" disabled={agregarDoc.isPending}>Guardar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
