# 03 — Auth page redesign and step-by-step sign up

## Scope

Redesign of the sign-in page (`/`) and a four-step sign-up flow.

**Sign in**
- The page fits in one screen without scrolling. The left panel is exactly as tall as the right column, with the logo at the top. On narrow screens only the logo, headline and intro stay.
- No tabs: a link under the form switches between sign in ("New to Cryingdo? Create an account") and sign up ("Already have an account? Sign in").
- Password show/hide toggle and "Forgot password?" next to the password label.

**Sign up** (`src/components/auth/SignupWizard.tsx`)

| Step | Fields |
| --- | --- |
| 1. About you | First name, last name, date of birth, gender |
| 2. Account | Username (live availability), email (live availability), phone number |
| 3. Password | Password and confirmation, with show/hide, a strength bar and a requirements checklist |
| 4. Finish | Optional profile photo with preview, review of all details with Edit links, terms and privacy agreement |

- No visible step list: a thin progress bar under the heading shows how far along the person is, and screen readers hear "Step N of 4".
- Every field has an example placeholder; required fields carry a red `*` plus `required`/`aria-required`. Gender starts on a disabled "Select your gender" option.
- A soft lavender background runs behind both columns, separated by a thin full-height violet line. On the left, the headline and three staggered example moment cards (running, therapy, cooking) sit together, centred under the logo; on windows shorter than 860 px or 720 px the third and second cards are hidden so the page never scrolls. The form card has 16 px corners and a layered violet shadow. Behind it, six example posts are scattered at uneven, hand-picked spots with mixed tilts (some crossing the divider, some tucked under the form), with softer labels so the form stays in front (decorative, `aria-hidden`, hidden below 1280 px wide or 700 px tall). Placeholders describe the expected input without example phone numbers.
- Each step is checked before moving on, with errors shown next to each field. The rules mirror the backend (`authentication/forms.py`).
- If the backend rejects the submission, its per-field errors are shown on the matching fields and the wizard jumps to the first step that has one.
- After success, a "Check your inbox" screen offers a button to go to sign in.
- The API request itself is unchanged: one `multipart/form-data` `POST /api/v1/auth/signup/` at the end.

**Shared code**
- `src/lib/api.ts`: `apiRequest` with credentials, an `X-Correlation-ID` header (accepted by the backend's `CorrelationIdMiddleware`), `ApiError` with field errors, and structured logs.
- `src/lib/clientLog.ts`: structured JSON client logs.
- `src/components/auth/PasswordInput.tsx`, `src/components/auth/auth.module.css`.

## Status

Implemented.
