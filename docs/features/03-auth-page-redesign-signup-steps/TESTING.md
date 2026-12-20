# Testing — Auth page redesign and step-by-step sign up

| Scenario | Expected | Result |
| --- | --- | --- |
| `npx tsc --noEmit`, `npx eslint src` | No errors | Passed |
| No scrolling | Page height equals the viewport on sign in and every sign-up step (including field errors) at 1907 × 921 and 1440 × 800; left panel matches the right column height | Passed |
| Sign-in page at 1440 px and 390 px | Logo, headline and moment card on wide screens; compact intro on narrow screens | Passed (visual check) |
| Password show/hide | Toggles between hidden and visible | Passed |
| Step 1 with empty fields, Continue | Stays on step 1; four field errors; `auth.signup.step` failure log with `invalidFields` | Passed |
| Steps 1–3 with valid data | Moves forward; stepper marks completed steps; success logs per step | Passed |
| Username and email availability | "Checking…" then "Available" | Passed |
| Password mismatch | Checklist shows "Both passwords match" as not met | Passed |
| Step 4 review | Shows entered details with Edit links; initials avatar | Passed |
| Backend rejects a common password (`password1234`) | Returns to step 3 with "This password is too common."; `auth.signup` failure log with `invalidFields: ["password"]`; no account created | Passed |
| Placeholders and required markers | Every sign-in, sign-up and reset field shows a placeholder; required sign-up fields show `*`; empty gender shows "Select your gender" in a muted color; inline errors (not browser pop-ups) still appear in the wizard | Passed |
| `/reset-password` | Still styled correctly with the shared page styles | Passed |

A full successful sign up was not run, so no test account or email was created.
