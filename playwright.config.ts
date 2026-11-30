/**
 * Pruebas de extremo a extremo (TS26) y de accesibilidad (TS32).
 *
 * Necesitan el API corriendo con los datos de seed_demo. En el pipeline, el workflow levanta el
 * API desde sst-api; en local, basta tenerlo en marcha y definir E2E_API_URL si no está en el
 * puerto 8000.
 */
import { defineConfig, devices } from "@playwright/test";

const PUERTO = Number(process.env.E2E_WEB_PORT ?? 5180);
const API = process.env.E2E_API_URL ?? "http://127.0.0.1:8000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PUERTO}`,
    trace: "retain-on-failure",
    ...(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {}),
  },
  projects: [
    { name: "sesiones", testMatch: /auth.setup.ts/ },
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
      dependencies: ["sesiones"],
    },
  ],
  webServer: {
    command: `npx vite --port ${PUERTO} --strictPort`,
    url: `http://localhost:${PUERTO}`,
    reuseExistingServer: !process.env.CI,
    env: { VITE_API_PROXY: API, VITE_API_URL: "/api/v1" },
    timeout: 120_000,
  },
});
