import { useQuery } from "@tanstack/react-query";
import { Fragment, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";

import { notifications } from "../api/sprint4";
import { useAuth } from "../features/auth/AuthContext";
import { IDIOMAS, useI18n } from "../i18n";
import { aplicarContraste, contrasteGuardado } from "./contraste";

/**
 * Menú por rol. El operario ve lo que puede hacer él; el supervisor y el comité ven todo.
 * La app móvil muestra exactamente las mismas opciones para el mismo rol: eso es la paridad.
 */
type ItemMenu = { to: string; label: string; managerOnly?: boolean; end?: boolean };

/** Menú agrupado por propósito: con veinte opciones, una lista plana no se puede recorrer. */
const NAV: { grupo: string; items: ItemMenu[] }[] = [
  {
    grupo: "menu.grupo.dia",
    items: [
      { to: "/", label: "menu.tablero", managerOnly: true, end: true },
      { to: "/reportes/nuevo", label: "menu.reportar" },
      { to: "/reportes", label: "menu.reportes", end: true },
      { to: "/notificaciones", label: "menu.notificaciones" },
    ],
  },
  {
    grupo: "menu.grupo.registros",
    items: [
      { to: "/accidentes", label: "menu.accidentes" },
      { to: "/iperc", label: "menu.iperc" },
      { to: "/inspecciones", label: "menu.inspecciones" },
      { to: "/monitoreo-agentes", label: "menu.agentes" },
      { to: "/epp", label: "menu.epp" },
      { to: "/capacitacion", label: "menu.capacitacion" },
      { to: "/mapa-riesgos", label: "menu.mapa" },
      { to: "/documentos", label: "menu.documentos" },
    ],
  },
  {
    grupo: "menu.grupo.operacion",
    items: [
      { to: "/permisos", label: "menu.permisos" },
      { to: "/contratistas", label: "menu.contratistas", managerOnly: true },
      { to: "/comite", label: "menu.comite" },
    ],
  },
  {
    grupo: "menu.grupo.administracion",
    items: [
      { to: "/usuarios", label: "menu.usuarios", managerOnly: true },
      { to: "/empresa", label: "menu.empresa", managerOnly: true },
      { to: "/auditoria", label: "menu.auditoria", managerOnly: true },
      { to: "/experimento", label: "menu.experimento", managerOnly: true },
      { to: "/privacidad", label: "menu.privacidad" },
    ],
  },
];

function Campana() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

export default function Layout() {
  const { user, logout, canManage } = useAuth();
  const { t, idioma, setIdioma } = useI18n();
  const [contraste, setContraste] = useState(contrasteGuardado);
  const noLeidas = useQuery({
    queryKey: ["notifications-unread"],
    queryFn: notifications.unreadCount,
    refetchInterval: 60_000,
  });
  const grupos = NAV.map((g) => ({
    ...g,
    items: g.items.filter((item) => !item.managerOnly || canManage),
  })).filter((g) => g.items.length > 0);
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
          {grupos.map((g) => (
            <Fragment key={g.grupo}>
              <div className="nav-grupo" aria-hidden="true">
                {t(g.grupo)}
              </div>
              {g.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end}>
                  {t(item.label)}
                  {item.to === "/notificaciones" && avisos > 0 && (
                    <span className="nav-badge" aria-label={t("cabecera.avisos", { n: avisos })}>
                      {avisos}
                    </span>
                  )}
                </NavLink>
              ))}
            </Fragment>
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
              <Campana />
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
