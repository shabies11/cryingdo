# Security — Auth page redesign and step-by-step sign up

- CSRF: the token from `GET /api/v1/auth/csrf/` is still sent as `X-CSRFToken` on login and sign up. The final "Create account" button stays disabled until the token is loaded.
- Validation: the browser checks are a convenience only. The backend form remains the source of truth, and its field errors are shown to the person.
- Passwords stay in component state only, are never logged, and the form is reset after a successful sign up. The show/hide toggle only changes the input type.
- Profile photo: the browser checks type (JPEG, PNG, WebP) and size (5 MB) before upload; the backend still validates type, size and image content. The preview uses a local object URL that is revoked when replaced or removed.
- Logs record field names, never field values. Correlation IDs are random UUIDs and carry no personal data.
- Availability checks reveal whether a username or email is registered; this was already the case and is unchanged.
