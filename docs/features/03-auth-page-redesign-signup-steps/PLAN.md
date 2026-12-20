# Plan — Auth page redesign and step-by-step sign up

## Requirements

- Improve the sign-in page layout and content.
- Split sign up into steps that collect information gradually.
- Keep the existing API contract and validation rules.

## Data changes

None.

## Endpoints

No new endpoints or response changes. Used as before: `GET /api/v1/auth/csrf/`, `GET /api/v1/auth/availability/username/`, `GET /api/v1/auth/availability/email/`, `POST /api/v1/auth/login/`, `POST /api/v1/auth/signup/`. Requests through `apiRequest` now send `X-Correlation-ID`.

## Security decisions

See `SECURITY.md`.

## Logging events

All entries are JSON on the browser console with `timestamp`, `level`, `service: "cryingdo-frontend"`, `operation`, `component`, `target`, `result` and, for API calls, `correlationId`, `durationMs` and `status`.

| Operation | Success (`info`) | Failure (`warn`) | Where |
| --- | --- | --- | --- |
| `auth.csrf` | CSRF token loaded | Network or HTTP failure category | `src/app/page.tsx` via `apiRequest` |
| `auth.login` | Sign in accepted | API error code, such as `invalid_credentials`, or `network_error` | `src/app/page.tsx` via `apiRequest` |
| `auth.signup` | Account created | API error code plus `invalidFields` (field names only) | `SignupWizard` via `apiRequest` |
| `auth.signup.step` | Step passed validation (`target: step:<id>`) | `validation_error` plus `invalidFields` | `SignupWizard` |

No log contains passwords, tokens, cookies, usernames, emails, phone numbers or other typed values.
