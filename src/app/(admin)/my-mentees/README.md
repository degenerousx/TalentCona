# My Mentees

- **Route:** `/my-mentees`
- **Design:** [Figma section "Mentees"](https://www.figma.com/design/wWTRvKpJtFXrBomS3CxQkf/Talent-cona-Admin-Portal--Copy---Copy-?node-id=293-34929)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.
Images for this module live in `public/my-mentees/`.

## Pages

| Route | File | Screen |
| --- | --- | --- |
| `/my-mentees` | `page.tsx` → `_components/MenteesView.tsx` | Mentee cards, grid / list toggle |
| `/my-mentees/[menteeId]` | `[menteeId]/page.tsx` → `_components/MenteeProfile.tsx` | Profile, upcoming sessions, history |
| `/my-mentees/[menteeId]/chat` | `[menteeId]/chat/page.tsx` → `_components/ChatView.tsx` | Chat with the mentee |

`[menteeId]` is the student's **mentor assignment id** (`mentorAssignmentId`) — what every endpoint below takes.

## API

All calls are in `_components/api.ts`; `_components/data.ts` holds the UI types.

| Screen | Endpoint |
| --- | --- |
| Mentee cards | `GET /mentorship/my-mentees` (cursor-paged, all pages) |
| Profile header | `GET /mentorship/my-mentees/{mentorAssignmentId}` |
| Upcoming sessions / history | `GET /mentorship/sessions?mentorAssignmentId=` — upcoming = Confirmed or PendingMentorApproval and not over; history = Completed |
| Chat messages | `GET /mentorship/my-assignments/{id}/chat/messages?targetRole=Advisor` (polled every 15 s) |
| Send a message | `POST /mentorship/my-assignments/{id}/chat/messages` `{ targetRole, body, attachments }` |
| Mark as read | `POST /mentorship/my-assignments/{id}/chat/read?targetRole=Advisor` |
| Image attachments | `POST …/chat/conversation?targetRole=Advisor` (conversation id), then `uploadMedia` with `CHAT_ATTACHMENT`; images are shown via `POST /media/signed-delivery-url` |

## Confirmed by the backend (2026-11-10)

Admins take part in mentorship as **Program Advisors** (`isProgramAdvisor` + `programIds` in Admin Management; `advisorId` on a student's assignment). A program advisor can be a mentor or an admin.

- `/mentorship/my-mentees` works for mentors **and** program advisors.
- Chat `targetRole` is `Mentor` or `Advisor`; the admin portal uses `Advisor` (`TARGET_ROLE` in `api.ts`).
- Chat image uploads use `CHAT_ATTACHMENT` with context `{ conversationId }`. The context for every upload purpose is listed at https://talentcona-media-upload-demo.onrender.com/.
- `enrollmentStatus` values: `PendingPayment`, `PendingFunding`, `PendingLoanApproval`, `PendingMentorMatch`, `Active`, `Completed`, `Withdrawn`, `Suspended`, `Cancelled` — all mapped in `ENROLLMENT_STATUS`.
- `finalProjectStatus` (`MentorFinalProjectCardStatus`): `NotAssigned` → "Not Assigned", `WizardDraft` → "Draft", `Published` → "Not Started", `StudentDraft` → "In Progress", `PendingReview` → "Pending Review", `Graded` → "Graded" (`FINAL_PROJECT`). Null shows "Not Assigned"; an unknown value does too and logs a warning.
- `nextSession` is `null` or `{ id, title, startsAt }`; the card shows its `startsAt`.

## Not verified yet

- Tested on staging 2026-11-06 only with an admin who is **not** a program advisor: `/mentorship/my-mentees` → **403 "Insufficient permissions."** (the page shows "You don't have access"); the session and conversation lists → 200, empty. Everything needs a run with a program-advisor admin.
There's no presence API, so the chat header shows the program instead of "Online". The chat photos are still the placeholder images in `public/my-mentees/`.
