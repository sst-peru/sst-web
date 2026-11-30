/**
 * Textos externalizados (TS33).
 *
 * Cada idioma es un archivo JSON en esta carpeta con las mismas claves que es.json. Para agregar
 * uno (por ejemplo quechua, qu.json) basta crear el archivo: se detecta solo y aparece en el
 * selector, sin tocar la lógica. Una clave que falte en un idioma cae en el texto en español.
 */
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ReactNode } from "react";

import es from "./es.json";

type Diccionario = Record<string, string>;

const archivos = import.meta.glob<{ default: Diccionario }>("./*.json", { eager: true });
export const IDIOMAS: Record<string, Diccionario> = Object.fromEntries(
  Object.entries(archivos).map(([ruta, modulo]) => [
    ruta.replace("./", "").replace(".json", ""),
    modulo.default,
  ]),
);

const CLAVE = "sst.idioma";

function idiomaInicial(): string {
  try {
    const guardado = localStorage.getItem(CLAVE);
    if (guardado && IDIOMAS[guardado]) return guardado;
  } catch {
    /* almacenamiento bloqueado: se usa el español */
  }
  return "es";
}

interface I18n {
  idioma: string;
  setIdioma: (idioma: string) => void;
  t: (clave: string, valores?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [idioma, setIdiomaEstado] = useState(idiomaInicial);

  const setIdioma = useCallback((nuevo: string) => {
    if (!IDIOMAS[nuevo]) return;
    setIdiomaEstado(nuevo);
    document.documentElement.lang = nuevo;
    try {
      localStorage.setItem(CLAVE, nuevo);
    } catch {
      /* sin persistencia, el cambio vale para la sesión */
    }
  }, []);

  const t = useCallback(
    (clave: string, valores?: Record<string, string | number>) => {
      let texto = IDIOMAS[idioma]?.[clave] ?? (es as Diccionario)[clave] ?? clave;
      for (const [nombre, valor] of Object.entries(valores ?? {})) {
        texto = texto.replace(`{${nombre}}`, String(valor));
      }
      return texto;
    },
    [idioma],
  );

  const value = useMemo(() => ({ idioma, setIdioma, t }), [idioma, setIdioma, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const contexto = useContext(I18nContext);
  if (!contexto) throw new Error("useI18n debe usarse dentro de I18nProvider");
  return contexto;
}
