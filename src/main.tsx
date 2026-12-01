import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import App from "./App";
import { instalarReporteDeErrores } from "./api/errores";
import ErrorBoundary from "./components/ErrorBoundary";
import { aplicarContraste, contrasteGuardado } from "./components/contraste";
import { AuthProvider } from "./features/auth/AuthContext";
import { I18nProvider } from "./i18n";
import "./styles/global.css";
import "./styles/sidebar.css";
import "./styles/layout.css";
import "./styles/tablero.css";

instalarReporteDeErrores();
aplicarContraste(contrasteGuardado());

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <I18nProvider>
            <AuthProvider>
              <App />
            </AuthProvider>
          </I18nProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
