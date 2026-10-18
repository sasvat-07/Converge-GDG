import "@fontsource-variable/epilogue";
import "./styles/index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router-dom";
import { isApiError } from "./api/http";
import { SessionProvider } from "./auth/SessionProvider";
import { PreferencesProvider } from "./context/PreferencesProvider";
import { ToastProvider } from "./context/ToastProvider";
import { router } from "./router";

// Entrance animations only hide content once script is running (styles/28-public.css).
document.documentElement.classList.add("js");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      // Client errors (403/404/422…) won't succeed on retry; network and server errors might.
      retry: (failureCount, error) => !(isApiError(error) && error.status >= 400 && error.status < 500) && failureCount < 2,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PreferencesProvider>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <SessionProvider>
            <RouterProvider router={router} />
          </SessionProvider>
        </ToastProvider>
      </QueryClientProvider>
    </PreferencesProvider>
  </StrictMode>,
);
