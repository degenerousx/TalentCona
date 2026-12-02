# Sessions

- **Route:** `/sessions`
- **Design:** [Figma section "Mentees"](https://www.figma.com/design/wWTRvKpJtFXrBomS3CxQkf/Talent-cona-Admin-Portal--Copy---Copy-?node-id=293-35929)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.
Images for this module live in `public/sessions/`.

## Pages

| Route | File | Screen |
| --- | --- | --- |
| `/sessions` | `page.tsx` → `_components/SessionsView.tsx` | Upcoming, pending requests, recent |
| `/sessions/availability` | `availability/page.tsx` → `_components/AvailabilityView.tsx` | "My Availability" — the advisor's weekly free times (button on the sessions page; no Figma design) |
| `/sessions/[sessionId]/ended` | `…/ended/page.tsx` → `_components/SessionEnded.tsx` | "You left the mentor session" summary and rating — opens when the admin returns from the meeting tab |

- `_components/SessionModals.tsx` — review request (reschedule / session / cancellation), Reschedule, Cancel and the success popups.
- `_components/RatingStars.tsx` — "How was the audio and video?", used by the "you left" page and the Rate dialog.
- `_components/SessionPages.tsx` — loads the session for the `[sessionId]/ended` route.
- `_components/data.ts` — UI types and the cancel reasons.

## API

All calls are in `_components/api.ts`. The signed-in admin is the session's facilitator (mentor).

| Screen | Endpoint |
| --- | --- |
| Upcoming Sessions | `GET /mentorship/sessions?upcomingOnly=true` — Confirmed only (pending bookings show under requests) |
| Pending Requests | `GET /mentorship/sessions/pending-requests` — `NewBooking` / `Reschedule` / `Cancellation` |
| Recent Sessions | `GET /mentorship/sessions/history` (latest 20) |
| Approve / Keep / Decline | `POST /mentorship/sessions/requests/{requestId}/approve` `{ resolutionNote }` · `…/decline` `{ reason }` |
| Reschedule | `POST /mentorship/sessions/{sessionId}/facilitator/reschedule` `{ startsAt, endsAt, reason }` — keeps the session's length |
| Reschedule — free days / times | `GET /mentorship/sessions/assignments/{assignmentId}/availability/days?from=&to=&timeZone=&facilitatorRole=` (the month shown) · `…/availability/slots?date=&timeZone=&facilitatorRole=` (the day picked). `facilitatorRole` is the session's own — with `Advisor` both return the advisor's own free time (backend, 2026-11-11); the time zone is the browser's |
| My Availability | `GET /mentorship/me/availability` · `PATCH /mentorship/me/availability` `{ slots: { monday: [0, 2], … } }` — all seven days are sent, an empty list clears a day. Program advisors only (403 "Only program advisors can manage session availability." otherwise). `POST /mentorship/admin/mentors/{id}/availability` is deprecated — not used |
| Cancel | `POST /mentorship/sessions/{sessionId}/facilitator/cancel` `{ reason, otherText }` |
| Call / Session ended | `GET /mentorship/sessions/{sessionId}` |
| Student and program names | `GET /mentorship/my-mentees` — requests and the single-session response don't carry the program (or, for one session, the student) |

## Not finished / not verified

- **Admins accept the session endpoints** (200 on staging, 2026-11-06), but the test admin isn't a program advisor, so every list was empty. Approve / reschedule / cancel still need testing with a program-advisor admin who has sessions. `/mentorship/my-mentees` (used only for names) returns 403 to non-advisors; rows then say "Student".
- **Cancel reason "Student requested cancellation"** has no facilitator enum (the documented values are `UnexpectedSchedulingConflict`, `PersonalEmergency`, `FacilitatorRequestedCancellation`, `TechnicalDifficulties`, `Other`), so it's sent as `Other` with that text.
- **Join Session opens the meeting link** in a new tab: it calls `GET /mentorship/sessions/{sessionId}` and opens `join.meetingUrl` only when `join.allowed` is true; otherwise the row says why (`joinSession` in `api.ts`). **Join window** (backend, 2026-11-11): a Confirmed session can be joined from 10 minutes before `startsAt` (`MENTORSHIP_JOIN_EARLY_MINUTES`, default 10) until `endsAt`; otherwise `allowed` is false and `meetingUrl` null. Upcoming rows say "You can join from …" until then (`JOIN_EARLY_MINUTES` in `api.ts` — keep it in step with the backend setting), and a refused join says why, judged on the response's `serverTime`. Staging links are "Stub" (`meet.stub.local`) and won't load; production uses **Google Meet** (backend, 2026-11-11).
- **Rating after the call** (backend, 2026-11-07: "the rating should happen after the session on coming back to the platform"). The portal can't see into the meeting tab, so after a successful Join, `SessionsView` waits for the admin to come back to the portal tab (focus / visibility) and then opens `/sessions/[sessionId]/ended` with the stars. Its **Rejoin** reopens the meeting the same way as Join Session.
- **No in-app call screen.** The mock `/sessions/[sessionId]/call` page (Figma 293:36491, placeholder video, no provider) was removed on 2026-11-07: calls happen in the meeting provider's tab. It's in git history if an in-app call is built later.
- **"Session ended" summary** shows the booked start/end times, not the real call times.
- **"How was the audio and video?"** sends `POST /mentorship/sessions/{sessionId}/feedback` `{ technicalQualityRating }` as soon as a star is picked, then locks. **Feedback needs the session to be `Completed`** (backend, 2026-11-11 — corrects the 2026-11-07 "call started" answer). The backend marks a Confirmed session Completed by the clock only, when `endsAt` has passed, lazily on the history and feedback calls; it doesn't know whether anyone joined. So the stars (`RatingStars.tsx`) stay locked until `endsAt` and unlock by themselves then. Completed sessions in Recent Sessions show **Rate session** (opens the same stars) or "You rated the call N/5", from the `participantFeedback` the history embeds (the entry whose `authorUserId` is the facilitator). A facilitator must send at least one of `technicalQualityRating` (1–5), `studentPerformanceRating` (1–5) or a non-empty `messageToStudent` — the rating alone is valid (backend, 2026-11-11). If the backend rejects it anyway, its message is shown.
- **Availability windows** (backend, 2026-11-11): slot indexes 0–5 are fixed 3-hour windows from 06:00 to 24:00 (`SLOT_BLOCKS` in `api.ts`: 0 = 6–9 AM … 5 = 9 PM–12 AM). Which time zone they're in isn't confirmed. `maxStudents` isn't shown or sent.
- **Reschedule offers only free times.** Days without availability are greyed out. The Time list is the backend's own start times: it carves them out of the 3-hour windows by stepping the session length (default 60; 30–120 in steps of 15) and checks the whole session fits inside one window. We ask for the session's length with `durationMinutes=` — that query name is inferred from the response; if the backend returns another length, a warning is logged and the backend still checks the length on save. Not yet tried on staging — the test admin has no sessions. Whether the session's current time counts as free (so it can move a little) is up to the backend.
