import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router-dom";
import { RequireAuth } from "../auth/RouteGuards";
import { SessionProvider } from "../auth/SessionProvider";
import { PreferencesProvider } from "../context/PreferencesProvider";
import { ToastProvider } from "../context/ToastProvider";

interface Options {
  path?: string;
  route?: string;
  /** Extra routes, e.g. the page a form navigates to. */
  routes?: RouteObject[];
  /** Routes outside the auth guard (public pages). */
  publicRoutes?: RouteObject[];
  signedIn?: boolean;
  /** Render behind RequireAuth like real signed-in pages (default: when signed in). */
  guard?: boolean;
}

/** Renders a page with the real providers and a data router (so useBlocker etc. work). */
export function renderPage(
  ui: ReactElement,
  { path = "/", route = path, routes = [], publicRoutes = [], signedIn = true, guard = signedIn }: Options = {},
) {
  if (signedIn) localStorage.setItem("token", "test-token");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const pages: RouteObject[] = [{ path, element: ui }, ...routes];
  // Signed-in pages render behind the real guard, exactly as in the app.
  const tree: RouteObject[] = guard ? [{ element: <RequireAuth />, children: pages }] : pages;
  const router = createMemoryRouter([...publicRoutes, ...tree, { path: "*", element: <div>Other page</div> }], {
    initialEntries: [route],
  });
  const result = render(
    <PreferencesProvider>
      <QueryClientProvider client={client}>
        <ToastProvider>
          <SessionProvider>
            <RouterProvider router={router} />
          </SessionProvider>
        </ToastProvider>
      </QueryClientProvider>
    </PreferencesProvider>,
  );
  return { ...result, router, client };
}
