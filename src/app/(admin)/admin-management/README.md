# Admin Management

- **Route:** `/admin-management` (needs `MANAGE_ADMINS` or super admin)
- **Design:** [Figma section "Admin Management"](https://www.figma.com/design/q8WJ8duI2FR5mc7ESAcUhi/Talent-cona-Admin-Portal--Copy-?node-id=293-18341)
- **API:** Postman "Admin App / Admin Management" — all calls are in `_components/api.ts`.

## What it does

| Screen | Endpoint |
|---|---|
| Pending Invitations tab (Pending / Expired, time left) | `GET /admin-portal/team/invitations/pending` |
| Resend / Revoke | `PATCH …/invitations/:id/resend` · `…/revoke` |
| Admins tab (active and deactivated) | `GET /admin-portal/team/members` |
| Create New Admin (sends the invite email) | `POST /admin-portal/team/invitations` |
| Edit (privileges, program advisor, programs) | `PUT /admin-portal/team/members/:userId` |
| Deactivate / Reactivate | `PATCH …/members/:userId/deactivate` · `…/reactivate` |
| Reset MFA (inside Edit) | `DELETE …/members/:userId/mfa` |
| Privilege checkboxes | `GET /admin-portal/team/catalog` |
| Program picker | `GET /programs/admin` |

## Differences from the design

- **Privileges, not roles** (team decision, 2026-10-22). Figma has one "Role"
  dropdown; the backend grants individual privileges, so the form lists the
  catalog's privileges by group and the tables show the first two plus "+N".
- Name and email are read-only when editing — the backend can't change them.
- The second tab is "Admins", not "Active Admins": it also lists deactivated
  admins (greyed, with Reactivate) if the backend returns them.
- Added: Reactivate, Reset MFA, confirmations before Revoke / Deactivate /
  Reactivate, a "Super admin" label.
- Your own row and super admins have no actions.
- Search (name or email) and status chips on both tabs: All / Pending / Expired
  and All / Active / Deactivated. The lists accept only `page` and `pageSize`
  (status, search and sort are rejected — staging 2026-10-23), so the screen
  loads the whole list and filters and pages it in the browser.
- A "2FA" label marks admins who have set up MFA; Reset MFA appears in Edit only
  for them.

## Who can grant what

The backend blocks changes to yourself and to super admins, and a non-super
admin can only grant privileges they hold — never `MANAGE_ADMINS` (team lead,
2026-10-22). The form greys out the privileges you can't grant; ones the
admin already has stay as they are.

The program picker uses `GET /programs/admin`, which needs `MANAGE_PROGRAMS`.
Admins without it can't assign programs: they can't make someone a program
advisor, and an existing advisor's programs are kept as they are.

Resend and Revoke send a body (team lead, 2026-10-22): the invitation's
`fullName`, `email`, `privileges`, `isProgramAdvisor` and `programIds`, in the
invite request's shape. Check the field names on the first staging test.

## Step-up MFA

Any action that answers `403 MFA_STEP_UP_REQUIRED` asks for an authenticator
code (`useStepUp` in `_components/Dialogs.tsx`), re-stamps the session and
retries. Only Reset MFA needs it in practice.

## Status (2026-10-23)

Tested on staging by the team lead: create/invite, accept, revoke, edit,
deactivate and reactivate (2026-10-23); turning MFA on from My Profile and
turning it off again with Reset MFA (2026-10-24). Every Admin Management
feature has now been tested on staging.

Admins can't be deleted — deactivation only; deleting is a backend task.
Invite emails link to `/accept-invite?token=…` (base URL set by the backend).

No open backend questions. Answered 2026-10-23: only Reset MFA needs step-up
(edit, deactivate, reactivate and revoke worked without it), and an advisor's
`programs` come back as `{ id, title }`.
