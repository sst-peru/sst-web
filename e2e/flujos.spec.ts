/**
 * Flujos críticos en un navegador real (TS26): inicio de sesión, reporte, asignación y cierre.
 * Si cualquiera falla, el pipeline bloquea la integración.
 */
import { expect, test } from "@playwright/test";

import { ingresar, sesion } from "./ayuda";

test("el supervisor inicia sesión y ve el tablero", async ({ page }) => {
  await ingresar(page, "supervisor");
  await expect(page.getByRole("heading", { name: "Tablero de SST" })).toBeVisible();
});

test("una clave incorrecta no deja entrar", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Usuario").fill("supervisor");
  await page.getByLabel("Contraseña").fill("clave-equivocada");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.locator(".error")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("reporte, asignación y cierre de un hallazgo", async ({ browser }) => {
  // 1. El operario reporta con el formulario rápido.
  const operario = await (await browser.newContext({ storageState: sesion("operario5") })).newPage();
  await operario.goto("/reportes/nuevo");
  // El formulario depende de la variante del experimento: se espera a que llegue y se usa
  // el camino que corresponda (rápido o largo).
  // La variante no se muestra al usuario (sesgaría el experimento): se lee del formulario.
  const formulario = operario.locator("form[data-variante]:not([data-variante=''])");
  await expect(formulario).toBeVisible();
  const esLargo = (await formulario.getAttribute("data-variante")) === "largo";
  if (esLargo) {
    await operario.getByLabel("Tipo de reporte").selectOption("CONDICION");
    await operario.getByLabel("Área").selectOption({ label: "Obra Civil" });
    await operario.getByLabel("Categoría del peligro").selectOption({ index: 1 });
    await operario.getByLabel("Severidad").selectOption({ index: 1 });
    await operario
      .getByLabel("Descripción detallada del hallazgo")
      .fill("Prueba E2E: cable pelado junto al tablero");
  } else {
    await operario.getByRole("button", { name: /Una condición insegura/ }).click();
    await operario.getByRole("button", { name: "No estoy seguro, continuar" }).click();
    await operario.getByLabel("Área").selectOption({ label: "Obra Civil" });
    await operario.getByLabel("Comentario").fill("Prueba E2E: cable pelado junto al tablero");
  }
  const creado = operario.waitForResponse(
    (r) => r.url().endsWith("/reports/") && r.request().method() === "POST",
  );
  await operario.getByRole("button", { name: "Enviar reporte" }).click();
  const respuesta = await creado;
  expect(respuesta.status()).toBe(201);
  const { id } = (await respuesta.json()) as { id: number };

  // 2. El supervisor lo asigna.
  const supervisor = await (await browser.newContext({ storageState: sesion("supervisor") }))
    .newPage();
  await supervisor.goto(`/reportes/${id}`);
  await expect(supervisor.getByText("Prueba E2E: cable pelado junto al tablero")).toBeVisible();
  const responsable = supervisor.getByLabel("Asignar responsable");
  await responsable.selectOption({ index: 1 });
  await supervisor.getByRole("button", { name: "Asignar" }).click();
  await expect(supervisor.getByText(/En proceso/).first()).toBeVisible();

  // 3. Y lo cierra con la acción correctiva.
  await supervisor.getByLabel("Acción correctiva aplicada").fill("Se reemplazó el cable (E2E)");
  await supervisor.getByRole("button", { name: "Cerrar hallazgo" }).click();
  await expect(supervisor.getByText("Se reemplazó el cable (E2E)").first()).toBeVisible();

  // 4. El operario recibe el aviso de cierre.
  await operario.goto("/notificaciones");
  await expect(operario.getByText(`Se cerró tu reporte #${id}`)).toBeVisible();
});
