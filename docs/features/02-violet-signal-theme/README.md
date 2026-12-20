# 02 — Violet Signal theme and logo

## Scope

Apply the Violet Signal color scheme (`docs/color-scheme.md`) and the main Cryingdo logo to the frontend pages.

- `src/app/globals.css` defines the scheme as CSS variables: `--cd-ink` `#17151C`, `--cd-primary` `#4F46E5`, `--cd-accent` `#A855F7`, `--cd-background` `#F7F5FF`, plus tints derived from them (muted text, borders, focus ring).
- `src/app/page.module.css` uses only those variables. Success and error messages keep green and red so their meaning stays clear.
- `src/components/BrandLogo.tsx` renders the main logo (`public/brand/logo/svg/cryingdo-logo.svg`) with `next/image`.
- Pages updated: sign in and sign up (`/`), password reset (`/reset-password`), email verification (`/verify-email`).
- The site uses the light theme only; the old dark-mode override in `globals.css` was removed so the brand colors stay consistent.
- Favicons: `src/app/favicon.ico`, `src/app/icon.svg`, `src/app/apple-icon.png`.

The Django admin uses the same scheme and logo; see the backend's `docs/features/02-admin-redesign`.

## Status

Implemented.
