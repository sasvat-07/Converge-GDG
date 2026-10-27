# Frontend guide

How the web app is put together, and where to make common changes. The teaching notes that used
to be inline comments are in [learning-notes.md](learning-notes.md).

## Layers

```
src/
  main.tsx            providers: QueryClient, Session, Preferences, Toasts, PageMeta, router
  router.tsx          every route, lazily loaded; public vs. signed-in vs. admin guards
  api/
    schema.d.ts       generated from the API's OpenAPI spec; never edit by hand
    types.ts          friendly aliases for the generated types
    http.ts           apiFetch: base URL, token, request ID, ProblemDetail → ApiError, 401 → sign out
    endpoints.ts      one typed function per API call
    queries.ts        TanStack Query hooks (keys, caching, invalidation, optimistic updates)
  auth/               session state, route guards, Microsoft sign-in (MSAL, loaded on demand)
  context/            preferences (theme, density, text size, motion), toasts, page title
  layout/             app shell: sidebar, top bar, user menu, notification popover, palette, shortcuts
  pages/              one folder per area: public, auth, onboarding, dashboard, projects, …
  components/         shared UI: Dialog, ConfirmDialog, Field, TagInput, Avatar, Pagination, …
  lib/                small helpers: formatting, URL state, form schemas, storage, a11y
  styles/             CSS split by concern, tokens.css plus numbered files (01-layout … 27-…)
```

## Data flow

1. A page calls a hook from `api/queries.ts`, for example `useProject(id)`.
2. The hook calls a function from `api/endpoints.ts`, which uses `apiFetch` and the generated types.
3. Errors arrive as `ApiError` with the API's stable `code` and per-field errors. Forms map them
   onto fields with `applyServerErrors` (`lib/forms.ts`), and everything else becomes a toast.
4. Mutations invalidate the affected query keys. Accepting or declining a request is optimistic and
   rolls back on failure.

Server state lives only in TanStack Query. React state is for UI only (open dialogs, form drafts).

## Common changes

| To… | Do this |
|---|---|
| Call a new endpoint | Regenerate types (`npm run api:types`), add a function to `endpoints.ts`, a hook to `queries.ts` |
| Add a page | Create it under `pages/`, add a lazy route in `router.tsx`, set its title with `usePageMeta` |
| Add a nav item / palette command | `layout/navigation.ts` (feeds the sidebar, palette and shortcuts) |
| Add a form | `react-hook-form` + a `zod` schema in `lib/forms.ts`; use `Field` for label, hint and error wiring |
| Add a dialog | Use `Dialog` / `ConfirmDialog`. They handle focus trapping, Escape and restoring focus |
| Add a colour | Add a token in `styles/tokens.css` for **both** themes, and check contrast (axe runs in e2e) |
| Add an option list (types, statuses…) | It comes from `/api/meta/taxonomy`. Change the enum in the API, not here |

## Accessibility rules

- Every interactive element is reachable and usable with the keyboard.
- Icon-only buttons have an `aria-label`.
- Errors use `role="alert"`; success toasts are polite.
- Animations respect reduced motion: the system setting, or the *Reduce motion* preference.
- Playwright runs axe on every page in both themes; it must report zero violations.

## Testing

- **Unit and component tests:** Vitest + Testing Library. The API is mocked at the network level with MSW (`src/test/`).
- **Journeys:** Playwright in `e2e/`, against the real stack.
- **Coverage thresholds:** see `vite.config.ts`.
