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

Supported operations include community create, edit and activate / deactivate,
channel create/update/delete, join-request approval/rejection, member
moderation, and message send/delete/react/pin.

**Create / edit community** (enabled 2026-12-04, tested live on staging with
"[TEST] Portal QA Community"): `POST /communities/admin` and
`PATCH /communities/admin/:id` with `name`, `description` and `categoryTag`
(free text; the form suggests the categories already in use). The icon is
optional: it is uploaded first with purpose `COMMUNITY_ICON` (empty `context`
for a new community, `{ communityId }` when editing) and sent as `icon`
(`publicId`, `url`, `bytes`, `mimeType`, `resourceType`). Activate /
deactivate is the same PATCH with `isActive`. There is still no delete endpoint,
so Delete stays disabled. With no communities the page offers Create in its
empty state.
Message attachments remain disabled because no upload integration is available
in this module.

The communities list error state shows the underlying error details in addition
to the retry action to help distinguish API failures from unexpected response
shapes. User Management is outside this integration.
