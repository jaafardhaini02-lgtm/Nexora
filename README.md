# Nexora

Nexora is a React/Vite frontend with an Express API and Supabase Auth/Postgres integration. The frontend uses the public Supabase anon/publishable key and relies on existing RLS. No service-role credential belongs in the client.

## Local setup

1. Install Node.js and npm, then run `npm install` in this directory.
2. Copy `.env.example` to `.env` and set the Supabase URL and anon/publishable key in both the server (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) and browser (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) variable names. Set `VITE_API_URL=http://localhost:3000` for local development.
3. In one terminal, run `npm run server`.
4. In another terminal, run `npm run dev` and open the Vite URL printed in the terminal.

The optional career assistant requires `AI_PROVIDER_URL`, `AI_PROVIDER_API_KEY`, and `AI_MODEL` in the server environment. See [AI provider setup](docs/AI_PROVIDER_SETUP.md). The app remains buildable without AI credentials; the endpoint returns an explicit not-configured response.

## Checks

- `npm run build` creates the production frontend in `dist/`.
- `npm run lint` runs Oxlint.
- `npm test` runs the Node test suite in `tests/acceptance-readiness.test.js`. Its Supabase, Auth, and provider coverage uses mocks and does not verify live database policies or authenticated browser flows.

## Deployment notes

Configure server-only variables in the hosting environment, set `CLIENT_URL` to exact allowed production origins, and use HTTPS. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL` at frontend build time. Never put provider credentials or Supabase service-role keys in `VITE_*` variables. The server's `/api/health` endpoint is process liveness only; `/api/supabase-test` is a public diagnostic read and is not a complete health check. Do not apply database migrations without reviewing them and testing in staging.

## Known limits

- Projects, notifications, CV upload/storage, and several moderation actions remain unimplemented where their exact live schema or authorization behavior is not verified.
- Course progress is derived from `lesson_progress` for display. The course enrollment completion timestamp is not synchronized until the live validator's exact definition is available to safely extend it.
- The AI provider is not configured or live-tested by default; its rate limit is per process and needs shared storage for a multi-instance deployment.
