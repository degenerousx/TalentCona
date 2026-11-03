# Laptops

- **Routes:** `/laptops` (inventory), `/laptops/new` (Add Laptop), `/laptops/[laptopId]/edit` (Edit Laptop)
- **Design:** [Figma section](https://www.figma.com/design/wWTRvKpJtFXrBomS3CxQkf/Talent-cona-Admin-Portal--Copy---Copy-?node-id=293-29068)
- **Privilege:** `MANAGE_LAPTOPS` (sidebar and page gating are handled by the shell)

## Files

| File | What it is |
| --- | --- |
| `page.tsx` | Inventory page: title, Add Laptop button, `LaptopsView` |
| `new/page.tsx`, `[laptopId]/edit/page.tsx` | Two-step Add / Edit Laptop form |
| `_components/api.ts` | API types, API ↔ UI mapping and TanStack Query hooks |
| `_components/data.ts` | UI types and form options |
| `_components/LaptopsView.tsx` | Search, filters, sort, table, delete / archive confirmation |
| `_components/LaptopWizard.tsx` | Basic Details → Specifications form with progress bar |
| `_components/LaptopFormPages.tsx` | Connects the wizard to the API for add and edit |

## Endpoints

| Action | Endpoint |
| --- | --- |
| List (all pages, filtered client-side) | `GET /devices/admin/laptops?page=&pageSize=100` |
| Edit page | `GET /devices/admin/laptops/:id` |
| Add | `POST /devices/admin/laptops` (basic details), then `PATCH /devices/admin/laptops/:id` (specs) |
| Save | `PATCH /devices/admin/laptops/:id` |
| Publish | `POST /devices/admin/laptops/:id/publish` |
| Archive (published only) | `POST /devices/admin/laptops/:id/archive` |
| Delete (drafts only) | `DELETE /devices/admin/laptops/:id` |
| Program picker | `GET /programs?page=&pageSize=100` (published programs) |
| Cover image | `uploadMedia` from `src/lib/media.ts` (`purpose: "LAPTOP_IMAGE"`, `context: { laptopId }` — confirmed on staging 2026-10-23) → `imageAttachment` in the PATCH; removing sends `clearImageAttachment: true` |

Mapping notes (all in `api.ts`): `name` ↔ device name, `memory` ↔ RAM,
`operatingSystem` ↔ OS, `price` is sent in naira but read back as
`priceMinor / minorUnit`, `publicationStatus` is Draft / Published / Archived.

## Not finished

- **Archived laptops can't be published again** (tested 2026-10-23): publishing
  the archived Dell 7440 returns `400 Laptop cannot be published` (request
  `358f28ec-add5-4610-aa6a-9092af49950c`). The message doesn't say why, and that
  laptop has no cover image, so it isn't proven whether the rule is "archived"
  or "needs an image". The edit page still shows Publish Laptop on archived
  laptops — left as is (team lead).
- **No unpublish endpoint**, so a published laptop can't go back to draft; it
  can only be archived. Editing a published laptop shows "Save Changes" only.
- **Create/update/publish responses** use an older shape in the Postman
  examples (`display`, `isActive`, no `brand`); the hooks refetch instead of
  reading them. Confirm against staging.
- **Blank spec fields are left out of the PATCH**, because the backend rejects
  `""` (`400 resolution should not be empty`). So a spec can't be cleared
  once it has been set; ask the backend whether it should accept `null` for that.
- **Publishing needs every spec field.** The backend answers an incomplete
  laptop with `400 Laptop cannot be published` and no reason, so the form makes
  all spec fields required to publish (drafts may leave them blank). Confirmed
  on staging: a draft missing screen size / resolution / OS was refused and
  published once they were filled in. Ask the backend to name the missing
  field in that error.
