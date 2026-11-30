/**
 * Modo de alto contraste (US128): para leer la pantalla bajo el sol en obra.
 *
 * Agrega la clase "alto-contraste" al elemento html; global.css redefine con ella los colores
 * aumentando el contraste sin cambiar el significado de los estados (verde, ámbar, rojo).
 */
const CLAVE = "sst.alto-contraste";

export function contrasteGuardado(): boolean {
  try {
    return localStorage.getItem(CLAVE) === "1";
  } catch {
    return false;
  }
}

export function aplicarContraste(activo: boolean) {
  document.documentElement.classList.toggle("alto-contraste", activo);
  try {
    localStorage.setItem(CLAVE, activo ? "1" : "0");
  } catch {
    /* sin persistencia: el modo vale solo para esta sesión */
  }
}
