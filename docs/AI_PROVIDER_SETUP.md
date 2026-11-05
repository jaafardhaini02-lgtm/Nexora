# Nexora AI provider setup

The career assistant uses an OpenAI Chat Completions-compatible HTTPS endpoint from Express. The browser sends only the task and text the signed-in user explicitly enters. The server verifies the Supabase access token and keeps the provider key out of the frontend bundle.

Set these server-only variables in the deployment environment:

- `AI_PROVIDER_URL`: full HTTPS chat-completions endpoint URL.
- `AI_PROVIDER_API_KEY`: provider credential. Never use a Supabase service-role key here.
- `AI_MODEL`: model identifier accepted by that provider.

The endpoint is disabled with HTTP 503 until all three values are configured. It accepts `job_matching`, `skills_gap`, `learning_recommendations`, `cv_assistance`, and `career_guidance`; requests are limited to 6000 context characters and 8 per verified user per 15-minute window per server process. The server times out provider requests after 20 seconds and does not log prompts or provider response bodies.

This is a provider adapter interface, not a claim that any provider is configured or tested. Configure a provider whose terms and data handling are appropriate before enabling it. The client clearly tells users that manually entered text is sent to the configured provider. The assistant does not query private Nexora profile, application, CV, job, or course data, and prompts instruct the model not to claim platform access or fabricate platform records.

The current rate limiter is in-memory and per process. A multi-instance production deployment needs a shared rate-limit store before relying on a global quota. Configure HTTPS, the exact frontend `CLIENT_URL` allowlist, and server environment variables in the hosting platform; do not place AI credentials in `VITE_*` variables. No provider credential is checked in or required to build the app.
