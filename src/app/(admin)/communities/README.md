# Communities

- **Route:** `/communities`
- **Design:** [Figma section](https://www.figma.com/design/wWTRvKpJtFXrBomS3CxQkf/Talent-cona-Admin-Portal--Copy---Copy-?node-id=293-31769)
- **Branch:** `feature/communities` (from `Int-Code`)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.
When the page is ready, set `enabled: true` for this item in `src/config/navigation.ts`.

## Backend integration

The Communities UI uses the shared API client and React Query hooks in
`_components/api.ts`. Community list, overview, activity, channels, members,
join requests, messages, pins, and reaction keys are loaded from the documented
Communities Admin endpoints. The UI sends supported list search, page-based
pagination, and message cursor pagination to the backend.

Supported operations include channel create/update/delete, join-request
approval/rejection, member moderation, and message send/delete/react/pin. The
community create/update request requires an icon payload whose schema is
undocumented, and there is no documented community-delete endpoint. Those
community-level actions remain disabled instead of sending guessed requests.
Message attachments remain disabled because no upload integration is available
in this module.

The communities list error state shows the underlying error details in addition
to the retry action to help distinguish API failures from unexpected response
shapes. User Management is outside this integration.
