/**
 * Accesibilidad verificada en el pipeline (TS32): falla si aparecen violaciones de contraste
 * o controles sin nombre accesible en las pantallas principales.
 */
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

import { sesion } from "./ayuda";

const REGLAS = ["color-contrast", "button-name", "link-name", "label", "select-name",
  "image-alt", "input-button-name", "aria-required-attr", "document-title", "html-has-lang"];

async function revisar(page: import("@playwright/test").Page) {
  const resultado = await new AxeBuilder({ page }).withRules(REGLAS).analyze();
  const detalle = resultado.violations.map(
    (v) => `${v.id}: ${v.help} → ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(" | ")}`,
  );
  expect(detalle, detalle.join("\n")).toEqual([]);
}

test("la pantalla de acceso es accesible", async ({ page }) => {
  await page.goto("/login");
  await revisar(page);
});

test.describe("con sesión de supervisor", () => {
  test.use({ storageState: sesion("supervisor") });
  for (const ruta of ["/", "/reportes", "/reportes/nuevo", "/notificaciones", "/inspecciones",
  "/monitoreo-agentes", "/permisos", "/comite"]) {
  test(`la pantalla ${ruta} es accesible`, async ({ page }) => {
    await page.goto(ruta);
    await page.waitForLoadState("networkidle");
    await revisar(page);
  });
  }
});
