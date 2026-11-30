/** Inicia sesión una vez por usuario y guarda la sesión para el resto de las pruebas. */
import { test as setup } from "@playwright/test";

import { ingresar } from "./ayuda";

for (const usuario of ["supervisor", "operario5"]) {
  setup(`sesión de ${usuario}`, async ({ page }) => {
    await ingresar(page, usuario);
    await page.context().storageState({ path: `e2e/.auth/${usuario}.json` });
  });
}
