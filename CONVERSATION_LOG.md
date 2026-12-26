# Conversation Log

## Entry 1 — User Request (2026-12-21T01:40:12-08:00)

1. Save a log of this entire conversation.
2. Omit personal pronouns and filler phrases. State facts directly. Use numbered or lettered lists only in conversation responses.
3. Technical requirements: React frontend (TypeScript preferred) and PHP backend.
4. Build a marketplace web app matching eneba.com following the attached site structure diagram (`public/assets/aistudio/image_5fce4f9c.png`):
   a. Entry points: Homepage, Search.
   b. Flow: Homepage / Search -> Product page -> Cart -> Checkout (sign-in required) -> Payment -> Order and key.
   c. Eneba styling applies to every screen.
5. Homepage architecture requirement: Assemble the landing page from distinct blocks (banner, best sellers, categories, deals, gift cards). Each block retrieves data from its own backend service endpoint backed by SQLite so zero catalog content is hardcoded in the frontend.

## Entry 2 — Build Actions & Output

1. Inspected runtime environment: Node.js v22.24.0 with `node:sqlite` available; `php` binary absent from sandbox container.
2. Created original artwork assets in `src/assets/images/` for hero banner and featured game covers.
3. Implemented PHP 8.2+ backend in `backend-php/` (`database/schema.sql`, `src/Config/Database.php`, `src/Services/BlockService.php`, `src/Services/CommerceService.php`, `public/index.php`, `README.md`).
4. Implemented live Express + TypeScript + `node:sqlite` runtime mirror in `server.ts`, `server/db.ts`, and `server/services.ts` exposing identical REST endpoints on port 3000.
5. Built modular React + TypeScript frontend (`src/App.tsx`, `src/api.ts`, `src/types.ts`, `src/components/HomepageView.tsx`, `src/components/blocks/*`, `SearchView`, `ProductView`, `CartView`, `AuthGate`, `CheckoutView`, `PaymentView`, `OrderKeyView`) using Eneba royal purple (`#4618ac` / `#140732`) and yellow (`#fad318`) styling on every screen.
6. Enforced parameterized SQL queries, salted `scrypt` password hashing, opaque SHA-256 session tokens in memory, server-side checkout totals, and account-scoped order/key fulfillment inside SQLite transactions.

## Entry 3 — Error Fix Request (2026-12-21T01:54:17-08:00)

1. Reported error: `createWebSocketModuleRunnerTransport/connect` in `/@vite/client` attempting a WebSocket connection to port `24678` while running Express + Vite middleware behind the preview proxy.
2. Verified all API routes and image assets returned HTTP `200`.
3. Updated `server.ts` to disable Vite HMR/WebSocket/watcher (`hmr: false`, `ws: false`, `watch: null`) and serve a WebSocket-free `/@vite/client` module exporting `updateStyle`, `removeStyle`, `createHotContext`, `injectQuery`, and `ErrorOverlay` before `vite.middlewares`.
4. Re-verified build, lint, and live `/@vite/client` response.

## Entry 4 — Vercel Deployment ERESOLVE Fix (2026-12-26T05:44:26-08:00)

1. Reported Vercel failure: `npm install` exited with `ERESOLVE` because root `devDependencies.esbuild` pinned `^0.25.0` (`0.25.12`) while `vite@8.4.6` declares `peerOptional esbuild@"^0.27.0 || ^0.28.0"` and `tsx@4.23.16` depends on `esbuild@~0.28.0` (`0.28.2`).
2. Updated `package.json` `devDependencies.esbuild` from `^0.25.0` to `^0.28.0`.
3. Checked remaining peer dependency ranges (`vite`, `@tailwindcss/vite`, `@vitejs/plugin-react`, `lucide-react`, `react-dom`, `@types/node`); no additional conflicts found.
4. Re-installed dependencies, ran `npm` resolution verification, and executed `compile_applet` and `lint_applet`.

## Entry 5 — Vercel Serverless API Fix (2026-12-26T06:09:51-08:00)

1. Reported production issue: deployed Vite static build lacked a backend, so `/api/*` requests returned HTML and failed with `"Unexpected response format from server."`.
2. Extracted all `/api/*` Express routes into exported `createApp()` in `server/app.ts`; kept `server.ts` as local entry attaching Vite middleware/static serving and `app.listen()`.
3. Added `api/index.ts` exporting `createApp()` default instance for Vercel serverless execution without `app.listen()` or Vite middleware.
4. Added `vercel.json` routing `/api/(.*)` to `/api` and non-API paths to `/index.html`, building with `vite build` to `dist`.
5. Updated `server/db.ts` to store and re-seed `/tmp/marketplace.sqlite` when `process.env.VERCEL` is set, keeping `data/marketplace.sqlite` locally; added `"engines": { "node": ">=22.5.0" }` to `package.json`.
6. Updated `src/api.ts` non-JSON error message to include HTTP status and content-type (`Server returned non-JSON response (status, content-type)`).
7. Updated `src/components/SearchView.tsx` Retry button to remain visible, disabled, and labeled `"Retrying…"` during retry attempts.

