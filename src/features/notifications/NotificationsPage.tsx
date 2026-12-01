import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { notifications, type NotificationPreference, type TaskRun } from "../../api/sprint4";
import { ErrorBox } from "../../components/Form";
import { useAuth } from "../auth/AuthContext";

const FECHA = new Intl.DateTimeFormat("es-PE", { dateStyle: "medium", timeStyle: "short" });

const TAREAS: Record<string, string> = {
  avisar_criticos_sin_asignar: "Hallazgos críticos sin asignar",
  avisar_acuerdos_por_vencer: "Acuerdos del comité por vencer",
  resumen_diario: "Resumen diario al comité",
  purgar_fotos_vencidas: "Retención de fotografías",
  avisar_monitoreos_vencidos: "Monitoreos de agentes vencidos",
};

/** La última ejecución de cada tarea: el historial completo repetiría las mismas filas. */
function ultimaPorTarea(lista: TaskRun[]): TaskRun[] {
  const vistas = new Set<string>();
  return lista.filter((t) => !vistas.has(t.name) && vistas.add(t.name));
}

/** Avisos del usuario (EP17) y sus preferencias por canal (US105). */
export default function NotificationsPage() {
  const { canManage } = useAuth();
  const queryClient = useQueryClient();
  const [soloNoLeidos, setSoloNoLeidos] = useState(false);
  const lista = useQuery({
    queryKey: ["notifications", soloNoLeidos],
    queryFn: () => notifications.list(soloNoLeidos),
  });
  const preferencias = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: notifications.preferences,
  });
  const tareas = useQuery({
    queryKey: ["task-runs"],
    queryFn: notifications.taskRuns,
    enabled: canManage,
  });
  const [prefs, setPrefs] = useState<NotificationPreference[]>([]);
  useEffect(() => {
    if (preferencias.data) setPrefs(preferencias.data);
  }, [preferencias.data]);

  const refrescar = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["notifications-unread"] });
  };
  const leer = useMutation({ mutationFn: notifications.read, onSuccess: refrescar });
  const leerTodas = useMutation({ mutationFn: notifications.readAll, onSuccess: refrescar });
  const guardar = useMutation({
    mutationFn: () => notifications.savePreferences(prefs),
    onSuccess: (data) => {
      setPrefs(data);
      queryClient.setQueryData(["notification-preferences"], data);
    },
  });

  const cambiar = (kind: string, canal: "in_app" | "email" | "push") =>
    setPrefs((actual) =>
      actual.map((p) => (p.kind === kind ? { ...p, [canal]: !p[canal] } : p)),
    );

  return (
    <>
      <header className="page-head row">
        <div>
          <h1>Notificaciones</h1>
          <p className="muted">
            Avisos de asignación, cierre, hallazgos críticos, acuerdos por vencer y resumen diario.
          </p>
        </div>
        <div className="actions">
          <label className="check">
            <input
              type="checkbox"
              checked={soloNoLeidos}
              onChange={(e) => setSoloNoLeidos(e.target.checked)}
            />{" "}
            Solo no leídas
          </label>
          <button
            type="button"
            className="secondary"
            onClick={() => leerTodas.mutate()}
            disabled={leerTodas.isPending}
          >
            Marcar todas como leídas
          </button>
        </div>
      </header>

      <section className="card" aria-live="polite">
        <h2>Bandeja</h2>
        {lista.isLoading && <p className="muted">Cargando…</p>}
        {!lista.isLoading && !lista.data?.length && (
          <p className="vacio">No tienes notificaciones{soloNoLeidos ? " sin leer" : ""}.</p>
        )}
        <ul className="lista-avisos">
          {lista.data?.map((n) => (
            <li key={n.id} className={n.is_read ? "aviso-leido" : "aviso-nuevo"}>
              <div>
                <span className="pill">{n.kind_display}</span>{" "}
                <strong>{n.title}</strong>
                <p className="small">{n.body}</p>
                <span className="muted small">
                  {FECHA.format(new Date(n.created_at))}
                  {n.sent_email && " · también por correo"}
                  {n.sent_push && " · también al celular"}
                </span>
              </div>
              <div className="actions">
                {n.link && (
                  <Link to={n.link} onClick={() => !n.is_read && leer.mutate(n.id)}>
                    Ver
                  </Link>
                )}
                {!n.is_read && (
                  <button type="button" className="link" onClick={() => leer.mutate(n.id)}>
                    Marcar como leída
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card">
        <h2>Qué avisos recibir y por dónde</h2>
        <div className="table-scroll">
          <table>
            <caption className="sr-only">Preferencias de notificación por tipo y canal</caption>
            <thead>
              <tr>
                <th scope="col">Aviso</th>
                <th scope="col">En la aplicación</th>
                <th scope="col">Por correo</th>
                <th scope="col">En el celular</th>
              </tr>
            </thead>
            <tbody>
              {prefs.map((p) => (
                <tr key={p.kind}>
                  <th scope="row">{p.label}</th>
                  {(["in_app", "email", "push"] as const).map((canal) => (
                    <td key={canal}>
                      <input
                        type="checkbox"
                        checked={p[canal]}
                        onChange={() => cambiar(p.kind, canal)}
                        aria-label={`${p.label}: ${
                          { in_app: "en la aplicación", email: "por correo", push: "en el celular" }[
                            canal
                          ]
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="actions" style={{ marginTop: 12 }}>
          <button type="button" onClick={() => guardar.mutate()} disabled={guardar.isPending}>
            Guardar preferencias
          </button>
          {guardar.isSuccess && <span className="muted small">Preferencias guardadas.</span>}
        </div>
        <ErrorBox error={guardar.error} />
      </section>

      {canManage && (
        <section className="card">
          <h2>Tareas programadas del servidor</h2>
          <p className="muted small">
            Última ejecución de cada proceso que revisa vencimientos y envía los avisos.
          </p>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Tarea</th>
                  <th>Inicio</th>
                  <th>Estado</th>
                  <th>Resultado</th>
                </tr>
              </thead>
              <tbody>
                {ultimaPorTarea(tareas.data ?? []).map((t) => (
                  <tr key={t.id}>
                    <td>{TAREAS[t.name] ?? t.name.replace(/_/g, " ")}</td>
                    <td>{FECHA.format(new Date(t.started_at))}</td>
                    <td>
                      <span className={`pill ${t.status === "OK" ? "pill-low" : "pill-critical"}`}>
                        {t.status === "OK" ? "Completada" : "Fallida"}
                      </span>
                      {t.attempts > 1 && <span className="muted small"> · {t.attempts} intentos</span>}
                    </td>
                    <td className="small">{t.detail}</td>
                  </tr>
                ))}
                {!tareas.data?.length && (
                  <tr>
                    <td colSpan={4} className="muted">
                      Todavía no se ha ejecutado ninguna tarea programada.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
