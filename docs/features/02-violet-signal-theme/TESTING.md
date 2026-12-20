# Testing — Violet Signal theme and logo

| Check | Result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npx eslint src/app src/components` | Passed |
| `GET /`, `/reset-password`, `/verify-email?token=…` | 200 |
| Visual check at 1400 px and 600 px | Logo, colors, tabs, inputs, buttons and links use the scheme; layout stacks on narrow screens |
