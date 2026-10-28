# Talent Corner

- **Route:** `/talent-corner`
- **Design:** [Figma section](https://www.figma.com/design/KOLH84zZQHfrfQjsGhLiZO/Talent-cona-Admin-Portal--Copy-?node-id=293-30628)
- **Branch:** `feature/talent-corner` (from `Int-Code`)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.

## API integration status

- **Talent Request list:** `GET /talent-requests/admin`, documented in the
  [List All](https://talentcona.docs.buildwithfern.com/talent-cona-rest-api/talent-request/talent-request-admin/list-all)
  API reference. The response uses cursor pagination. The docs do not specify
  request parameters for fetching subsequent pages, so the UI displays the
  returned page and indicates when more requests are available.
- **Request summary:** `GET /talent-requests/admin/summary`, documented in the
  [Summary Count](https://talentcona.docs.buildwithfern.com/talent-cona-rest-api/talent-request/talent-request-admin/summary-count)
  API reference.
- **Fulfill request:** `PATCH /talent-requests/admin/{requestId}/fulfill`,
  documented in the
  [Fulfill Request](https://talentcona.docs.buildwithfern.com/talent-cona-rest-api/talent-request/talent-request-admin/fulfill)
  API reference.
- **Talents:** blocked. The available API documentation does not define an
  admin endpoint or response shape for listing talent profiles, so the page
  does not show the old mock profiles as live data.
