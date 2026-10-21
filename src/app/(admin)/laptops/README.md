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
| `_components/data.ts` | UI types, form options and test fixtures |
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
| Cover image | `POST /media/sign-upload` → upload to the returned Cloudinary `uploadUrl` → `imageAttachment` in the PATCH; removing sends `clearImageAttachment: true` |

Mapping notes (all in `api.ts`): `name` ↔ device name, `memory` ↔ RAM,
`operatingSystem` ↔ OS, `price` is sent in naira but read back as
`priceMinor / minorUnit`, `publicationStatus` is Draft / Published / Archived.

## Not finished

- **Upload purpose unconfirmed.** `sign-upload` is called with
  `purpose: "LAPTOP_IMAGE"` and `context: { laptopId }` (`LAPTOP_IMAGE_PURPOSE`
  in `api.ts`). The docs' purpose list doesn't include laptops; the name is
  inferred from the image path in the "update laptop" example. Confirm with
  the backend.
- **One direct `fetch`** in `api.ts` (`uploadLaptopImage`): the Cloudinary
  upload is a third-party URL with a form-data body, which `api()` doesn't
  support. Agree with the lead whether it moves to a shared `src/lib` helper.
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
