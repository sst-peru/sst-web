import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";

import { notifications } from "../api/sprint4";
import { useAuth } from "../features/auth/AuthContext";
import { IDIOMAS, useI18n } from "../i18n";
import { aplicarContraste, contrasteGuardado } from "./contraste";

/**
 * Menú por rol. El operario ve lo que puede hacer él; el supervisor y el comité ven todo.
 * La app móvil muestra exactamente las mismas opciones para el mismo rol: eso es la paridad.
 */
const NAV: { to: string; label: string; managerOnly?: boolean; adminOnly?: boolean; end?: boolean }[] = [
  { to: "/", label: "menu.tablero", managerOnly: true, end: true },
  { to: "/reportes/nuevo", label: "menu.reportar" },
  { to: "/reportes", label: "menu.reportes", end: true },
  { to: "/notificaciones", label: "menu.notificaciones" },
  { to: "/accidentes", label: "menu.accidentes" },
  { to: "/iperc", label: "menu.iperc" },
  { to: "/inspecciones", label: "menu.inspecciones" },
  { to: "/monitoreo-agentes", label: "menu.agentes" },
  { to: "/epp", label: "menu.epp" },
  { to: "/permisos", label: "menu.permisos" },
  { to: "/contratistas", label: "menu.contratistas", managerOnly: true },
  { to: "/comite", label: "menu.comite" },
  { to: "/capacitacion", label: "menu.capacitacion" },
  { to: "/mapa-riesgos", label: "menu.mapa" },
  { to: "/documentos", label: "menu.documentos" },
  { to: "/privacidad", label: "menu.privacidad" },
  { to: "/experimento", label: "menu.experimento", managerOnly: true },
  { to: "/usuarios", label: "menu.usuarios", managerOnly: true },
  { to: "/empresa", label: "menu.empresa", managerOnly: true },
  { to: "/auditoria", label: "menu.auditoria", managerOnly: true },
];

export default function Layout() {
  const { user, logout, canManage } = useAuth();
  const { t, idioma, setIdioma } = useI18n();
  const [contraste, setContraste] = useState(contrasteGuardado);
  const noLeidas = useQuery({
    queryKey: ["notifications-unread"],
    queryFn: notifications.unreadCount,
    refetchInterval: 60_000,
  });
  const visibles = NAV.filter((item) => !item.managerOnly || canManage);
  const hoy = new Intl.DateTimeFormat(idioma === "es" ? "es-PE" : idioma, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const avisos = noLeidas.data ?? 0;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        {t("accesibilidad.saltar")}
      </a>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-name">Resguardo</div>
          <div className="brand-tagline">{t("marca.lema")}</div>
        </div>

        <nav aria-label={t("menu.principal")}>
          {visibles.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {t(item.label)}
              {item.to === "/notificaciones" && avisos > 0 && (
                <span className="nav-badge" aria-label={t("cabecera.avisos", { n: avisos })}>
                  {avisos}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-name">{user?.first_name || user?.username}</div>
          <div className="muted">{user ? t(`rol.${user.role}`) : ""}</div>
          <button type="button" className="link" onClick={logout}>
            {t("sesion.cerrar")}
          </button>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <div className="company">
            {user?.company_name ?? "—"} <span>· {t("cabecera.unidad")}</span>
          </div>
          <div className="topbar-tools">
            <Link
              to="/notificaciones"
              className="topbar-bell"
              aria-label={t("cabecera.avisos", { n: avisos })}
              title={t("cabecera.avisos", { n: avisos })}
            >
              <span aria-hidden="true">🔔</span>
              {avisos > 0 && <span className="nav-badge">{avisos}</span>}
            </Link>
            <button
              type="button"
              className="secondary compacto"
              aria-pressed={contraste}
              onClick={() => {
                aplicarContraste(!contraste);
                setContraste(!contraste);
              }}
            >
              {t("accesibilidad.contraste")}
            </button>
            {Object.keys(IDIOMAS).length > 1 && (
              <label className="sr-only" htmlFor="selector-idioma">
                {t("accesibilidad.idioma")}
              </label>
            )}
            {Object.keys(IDIOMAS).length > 1 && (
              <select
                id="selector-idioma"
                className="compacto"
                value={idioma}
                onChange={(e) => setIdioma(e.target.value)}
              >
                {Object.entries(IDIOMAS).map(([codigo, textos]) => (
                  <option key={codigo} value={codigo}>
                    {textos["idioma.nombre"] ?? codigo}
                  </option>
                ))}
              </select>
            )}
            <span className="meta">{hoy.format(new Date())}</span>
          </div>
        </header>

        <div className="page" id="contenido" tabIndex={-1}>
          <Outlet />
        </div>

        <footer className="page-foot">
          <span>{t("pie.ley")}</span>
          <span>{user?.company_name ?? ""}</span>
        </footer>
      </main>
    </div>
  );
}
