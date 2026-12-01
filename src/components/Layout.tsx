import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { notifications } from "../api/sprint4";
import { useAuth } from "../features/auth/AuthContext";
import { IDIOMAS, useI18n } from "../i18n";
import { aplicarContraste, contrasteGuardado } from "./contraste";
import { IconoMenu } from "./IconosMenu";

/**
 * Menú por rol. El operario ve lo que puede hacer él; el supervisor y el comité ven todo.
 * La app móvil muestra exactamente las mismas opciones para el mismo rol: eso es la paridad.
 */
type ItemMenu = {
  to: string;
  icon: string;
  label: string;
  managerOnly?: boolean;
  end?: boolean;
};

/** Menú agrupado por propósito: con veinte opciones, una lista plana no se puede recorrer. */
const NAV: { grupo: string; items: ItemMenu[] }[] = [
  {
    grupo: "menu.grupo.dia",
    items: [
      {
        to: "/",
        icon: "tablero",
        label: "menu.tablero",
        managerOnly: true,
        end: true,
      },
      { to: "/reportes/nuevo", icon: "reportar", label: "menu.reportar" },
      { to: "/reportes", icon: "reportes", label: "menu.reportes", end: true },
      {
        to: "/notificaciones",
        icon: "notificaciones",
        label: "menu.notificaciones",
      },
    ],
  },
  {
    grupo: "menu.grupo.registros",
    items: [
      { to: "/accidentes", icon: "accidentes", label: "menu.accidentes" },
      { to: "/iperc", icon: "iperc", label: "menu.iperc" },
      { to: "/inspecciones", icon: "inspecciones", label: "menu.inspecciones" },
      { to: "/monitoreo-agentes", icon: "agentes", label: "menu.agentes" },
      { to: "/epp", icon: "epp", label: "menu.epp" },
      { to: "/capacitacion", icon: "capacitacion", label: "menu.capacitacion" },
      { to: "/mapa-riesgos", icon: "mapa", label: "menu.mapa" },
      { to: "/documentos", icon: "documentos", label: "menu.documentos" },
    ],
  },
  {
    grupo: "menu.grupo.operacion",
    items: [
      { to: "/permisos", icon: "permisos", label: "menu.permisos" },
      {
        to: "/contratistas",
        icon: "contratistas",
        label: "menu.contratistas",
        managerOnly: true,
      },
      { to: "/comite", icon: "comite", label: "menu.comite" },
    ],
  },
  {
    grupo: "menu.grupo.administracion",
    items: [
      {
        to: "/usuarios",
        icon: "usuarios",
        label: "menu.usuarios",
        managerOnly: true,
      },
      {
        to: "/empresa",
        icon: "empresa",
        label: "menu.empresa",
        managerOnly: true,
      },
      {
        to: "/auditoria",
        icon: "auditoria",
        label: "menu.auditoria",
        managerOnly: true,
      },
      {
        to: "/experimento",
        icon: "experimento",
        label: "menu.experimento",
        managerOnly: true,
      },
      { to: "/privacidad", icon: "privacidad", label: "menu.privacidad" },
    ],
  },
];

/** Iniciales del usuario para el avatar del pie del menú. */
function iniciales(nombre: string, apellido: string, usuario: string) {
  const texto = `${nombre} ${apellido}`.trim() || usuario;
  return texto
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");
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
  const hoyCorto = new Intl.DateTimeFormat(idioma === "es" ? "es-PE" : idioma, {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  // El contenido tiene su propio desplazamiento: al cambiar de página vuelve al inicio.
  const zonaContenido = useRef<HTMLDivElement>(null);

  // En pantallas pequeñas el menú es un panel que se abre con el botón de la barra superior.
  const [menuAbierto, setMenuAbierto] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setMenuAbierto(false);
    zonaContenido.current?.scrollTo({ top: 0 });
  }, [pathname]);
  // La opción activa queda siempre a la vista, aunque esté al final del menú.
  useEffect(() => {
    document.querySelector(".sidebar-link.active")?.scrollIntoView({ block: "nearest" });
  }, [pathname]);
  useEffect(() => {
    if (!menuAbierto) return;
    const cerrar = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuAbierto(false);
    };
    window.addEventListener("keydown", cerrar);
    return () => window.removeEventListener("keydown", cerrar);
  }, [menuAbierto]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#contenido">
        {t("accesibilidad.saltar")}
      </a>
      {menuAbierto && (
        <div className="sidebar-fondo" onClick={() => setMenuAbierto(false)} aria-hidden="true" />
      )}
      <aside id="menu-lateral" className={`sidebar${menuAbierto ? " abierta" : ""}`}>
        <div className="sidebar-header">
          <span className="sidebar-logo">
            <IconoMenu nombre="escudo" tamano={22} />
          </span>
          <div className="sidebar-marca">
            <div className="sidebar-nombre">RESGUARDO</div>
            <div className="sidebar-lema">{t("marca.lema")}</div>
          </div>
        </div>

        <nav className="sidebar-menu" aria-label={t("menu.principal")}>
          {grupos.map((g) => (
            <div key={g.grupo} className="sidebar-grupo" role="group" aria-labelledby={g.grupo}>
              <div className="sidebar-grupo-titulo" id={g.grupo}>
                {t(g.grupo)}
              </div>
              {g.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className="sidebar-link">
                  <IconoMenu nombre={item.icon} />
                  <span>{t(item.label)}</span>
                  {item.to === "/notificaciones" && avisos > 0 && (
                    <span className="nav-badge" aria-label={t("cabecera.avisos", { n: avisos })}>
                      {avisos}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="sidebar-avatar" aria-hidden="true">
            {iniciales(user?.first_name ?? "", user?.last_name ?? "", user?.username ?? "")}
          </span>
          <div className="sidebar-usuario">
            <div className="sidebar-usuario-nombre">
              {[user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.username}
            </div>
            <div className="sidebar-usuario-rol">{user ? t(`rol.${user.role}`) : ""}</div>
          </div>
          <button
            type="button"
            className="sidebar-salir"
            onClick={logout}
            aria-label={t("sesion.cerrar")}
            title={t("sesion.cerrar")}
          >
            <IconoMenu nombre="salir" />
          </button>
        </div>
      </aside>

      <main className="content">
        <header className="topbar">
          <button
            type="button"
            className="boton-menu"
            aria-controls="menu-lateral"
            aria-expanded={menuAbierto}
            aria-label={t("menu.principal")}
            onClick={() => setMenuAbierto((v) => !v)}
          >
            <IconoMenu nombre="menu" tamano={20} />
          </button>
          <div className="topbar-empresa">
            <strong>{user?.company_name ?? "—"}</strong>
            <span>{t("cabecera.unidad")}</span>
          </div>
          <div className="topbar-herramientas">
            <span className="topbar-fecha">
              <IconoMenu nombre="calendario" tamano={16} />
              <span className="fecha-larga">{hoy.format(new Date())}</span>
              <span className="fecha-corta" aria-hidden="true">
                {hoyCorto.format(new Date())}
              </span>
            </span>
            <span className="topbar-separador" aria-hidden="true" />
            <button
              type="button"
              className="topbar-boton"
              aria-pressed={contraste}
              title={t("accesibilidad.contraste")}
              aria-label={t("accesibilidad.contraste")}
              onClick={() => {
                aplicarContraste(!contraste);
                setContraste(!contraste);
              }}
            >
              <IconoMenu nombre="contraste" tamano={16} />
              <span className="texto-opcional">{t("accesibilidad.contraste")}</span>
            </button>
            {Object.keys(IDIOMAS).length > 1 && (
              <>
                <label className="sr-only" htmlFor="selector-idioma">
                  {t("accesibilidad.idioma")}
                </label>
                <select
                  id="selector-idioma"
                  className="topbar-idioma"
                  value={idioma}
                  onChange={(e) => setIdioma(e.target.value)}
                >
                  {Object.entries(IDIOMAS).map(([codigo, textos]) => (
                    <option key={codigo} value={codigo}>
                      {textos["idioma.nombre"] ?? codigo}
                    </option>
                  ))}
                </select>
              </>
            )}
            <Link
              to="/notificaciones"
              className="topbar-campana"
              aria-label={t("cabecera.avisos", { n: avisos })}
              title={t("cabecera.avisos", { n: avisos })}
            >
              <IconoMenu nombre="notificaciones" tamano={20} />
              {avisos > 0 && (
                <span className="nav-badge" aria-hidden="true">
                  {avisos > 99 ? "99+" : avisos}
                </span>
              )}
            </Link>
          </div>
        </header>

        <div className="content-scroll" ref={zonaContenido}>
          <div className="page" id="contenido" tabIndex={-1}>
            <Outlet />
          </div>

          <footer className="page-foot">
            <span>{t("pie.ley")}</span>
            <span>{user?.company_name ?? ""}</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
