# Auth

- **Routes:** `/sign-in`, `/forgot-password`, `/reset-password` (`/` redirects to `/sign-in`)
- **Design:** [Figma section "Authentication"](https://www.figma.com/design/q8WJ8duI2FR5mc7ESAcUhi/Talent-cona-Admin-Portal--Copy-?node-id=293-7246) — the "Universal Sign In" frames. The older "Sign Up" frames in other copies of the file are outdated.

These pages sit outside `(admin)`, so they have no header or sidebar. `layout.tsx` lets them scroll on small screens.
Styling is CSS Modules (`*.module.css` next to each component).

## Pages

| Route | File | Screen |
| --- | --- | --- |
| `/sign-in` | `sign-in/page.tsx` → `_components/SignInForm.tsx` | Welcome Back form |
| `/forgot-password` | `forgot-password/page.tsx` → `_components/ForgotPasswordForm.tsx` | Request a reset email |
| `/reset-password` | `reset-password/page.tsx` → `_components/ResetPasswordForm.tsx` | New password, then the "Congratulations!" modal (`_components/SuccessModal.tsx`) |

- `_components/AuthShell.tsx` — the shared 1440 × 1024 artboard: waves, logo, illustration, floating badges. The wave and line art paths are exported straight from Figma.
- `_components/ScaledStage.tsx` — fits the page to the window with no scrolling, at Figma size. Each column (illustration, card) keeps the Figma ratio of space above and below it, so a 1440 × 1024 window shows exactly the Figma frame; on shorter windows the gaps tighten, and a column shrinks only if it is taller than the window. Below 900px the page stacks (logo, card).
- `_components/icons.tsx` — icons used only by these pages.

There is no auth API yet: every valid submit succeeds and Sign In goes to `/dashboard`.
