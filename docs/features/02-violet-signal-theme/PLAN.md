# Plan — Violet Signal theme and logo

## Requirements

- Use the four Violet Signal colors from `docs/color-scheme.md` on every frontend page.
- Show the main Cryingdo logo (icon and wordmark) on every page.
- Keep layouts, form behavior and API calls unchanged.

## Data changes

None.

## Endpoints

None. The logo is a static file under `public/brand/logo/`.

## Security decisions

- No change to authentication flows, CSRF handling or API requests.
- The logo SVG is first-party and contains no scripts. `next/image` serves `.svg` files unoptimized, so no `dangerouslyAllowSVG` setting is needed.

## Logging events

None. The change is presentation only and adds no operation or failure path.
