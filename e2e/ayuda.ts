import { expect, type Page } from "@playwright/test";

/** Usuarios del comando seed_demo del API (clave común de demostración). */
export const CLAVE_DEMO = "demo12345";

/** Inicia sesión y, si aparece la política de privacidad, la acepta. */
export async function ingresar(page: Page, usuario: string) {
  await page.goto("/login");
  await page.getByLabel("Usuario").fill(usuario);
  await page.getByLabel("Contraseña").fill(CLAVE_DEMO);
  await page.getByRole("button", { name: "Ingresar" }).click();
  const autorizo = page.getByRole("button", { name: "Autorizo", exact: true });
  const contenido = page.locator("#contenido");
  await expect(autorizo.or(contenido).first()).toBeVisible();
  if (await autorizo.isVisible()) {
    await page.getByRole("checkbox").check();
    await autorizo.click();
  }
  await expect(contenido).toBeVisible();
}

/** Sesión guardada por auth.setup.ts, para no repetir el inicio de sesión en cada prueba. */
export const sesion = (usuario: string) => `e2e/.auth/${usuario}.json`;
