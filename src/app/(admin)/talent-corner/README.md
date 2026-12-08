# Talent Corner

- **Route:** `/talent-corner`
- **Design:** [Figma section](https://www.figma.com/design/KOLH84zZQHfrfQjsGhLiZO/Talent-cona-Admin-Portal--Copy-?node-id=293-30628)
- **Branch:** `feature/talent-cona` (from `Int-Code`)
- **Privilege:** `MANAGE_TALENT_COMPANY_REQUESTS` (sidebar and API)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.

## API integration status

All calls are in `_components/api.ts`.

| Screen | Endpoint |
| --- | --- |
| Stat cards (Total / Pending / Fulfilled) | `GET /talent-requests/admin/summary` |
| Request list, search, status chips, Export | `GET /talent-requests/admin` — every cursor page is loaded (`?cursor=`, 20 per page), then search and filters run in the browser |
| Details pop-up → Mark as Fulfilled | `PATCH /talent-requests/admin/{requestId}/fulfill` (no body) |
| Available Talents list | `GET /talent-pool/admin` (cursor pages) |
| Available Talent profile | `GET /talent-pool/admin/{interestId}` |

Not used: `GET /talent-requests/admin/{requestId}` (the list already has every
field) and `GET /talent-requests/admin/export` (Export builds the CSV in the
browser from the loaded list).

Notes:

- Statuses: only `Pending` and `Fulfilled` are documented. A request with any
  other status is left out of the list (with a console warning) instead of
  breaking the page.
- The company's website comes from a public form, so only `http(s)` links are
  shown; a bare domain like `techcorp.ng` gets `https://`.
- The page retains its existing **Talent Request** default tab.

- Seniority and employment codes are turned into labels in `api.ts`
  (`MidLevel` → Mid-level, `PartTime` → Part-time).
- The list also accepts `limit`, `status` and `search` (checked on staging,
  not documented); the portal doesn't need them yet.
- `GET /talent-requests/admin/export` is broken on staging: it returns a
  serialised Node stream as JSON instead of a CSV file.
- Talent-pool routes are documented in the Postman collection but are not yet
  present in the published Fern OpenAPI spec. The staging list route responds
  with 401 when called without an admin session, confirming the route is
  registered; authenticated talent-pool data has not been verified here.
- Talent profiles are read-only in this UI. The available API documentation
  does not define a hire/update endpoint or the shape of the `hire` object.

## Testing

2026-10-29:

- **Live on staging, read-only**, with an admin account that has
  `MANAGE_TALENT_COMPANY_REQUESTS`: stats, list (2 requests), details pop-up.
  **Mark as Fulfilled was not clicked** — it can't be undone and the requests
  are shared test data.
- **Mocked API replies** for the rest: two cursor pages, search, status chips,
  Mark as Fulfilled (one `PATCH`, then the request shows as Fulfilled), an
  unknown status and an unsafe website.
