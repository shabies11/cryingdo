<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Feature logging requirement

- Every implemented feature must add structured logs for successful and failed outcomes at the appropriate operational or audit boundary.
- Feature logs must include safe context such as the operation, actor or system component, target resource, result, duration where relevant, and correlation ID.
- Redact passwords, tokens, cookies, authorization headers, secrets, and unnecessary sensitive personal data from all logs and audit records.
- When a feature is implemented, explicitly report in the chat which success and failure logs were added and where they are used.

## Collaboration workflow

- Do not create a Git branch without explicit user instruction.
- Do not commit or push code without explicit user instruction.
- Organize each feature in its own numbered feature folder using implementation order.

## Feature documentation structure

- Keep feature documentation under `docs/features/`.
- Name each feature folder with its implementation number and feature name, such as `01-authentication-login-signup`.
- Each feature folder must contain `README.md` with the feature scope and current status.
- Add `PLAN.md` before implementation with requirements, data changes, endpoints, security decisions, and logging events.
- Add `API.md` when the feature introduces or changes API routes or response formats.
- Add `SECURITY.md` for authentication, authorization, privacy, uploads, or other security-sensitive features.
- Add `TESTING.md` for feature-specific test scenarios and verification results.
- Update the feature documentation when implementation decisions or behavior change.
