# User Management

- **Route:** `/user-management`
- **Design:** [Figma section "User management"](https://www.figma.com/design/q8WJ8duI2FR5mc7ESAcUhi/Talent-cona-Admin-Portal--Copy-?node-id=293-13034)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.
Styling is CSS Modules (`*.module.css` next to each component), sized to the Figma frames.

## Pages

| Route | File | Screen |
| --- | --- | --- |
| `/user-management` | `page.tsx` → `_components/UserManagement.tsx` | Students / Mentors / Partners / Reports tabs (tab kept in the URL hash, e.g. `#mentors`) |
| `/user-management/[studentId]` | `[studentId]/page.tsx` → `students/StudentProfile.tsx` | Student profile and program enrollments |
| `/user-management/[studentId]/[enrollmentId]` | `…/[enrollmentId]/page.tsx` → `students/ProgramDetail.tsx` | One enrollment: Overview, Performance, Engagement, Campaign tabs |
| `/user-management/mentors/[mentorId]` | `mentors/[mentorId]/page.tsx` → `mentors/MentorProfile.tsx` | Mentor profile, programs assigned |
| `/user-management/mentors/[mentorId]/[programId]` | `…/[programId]/page.tsx` → `mentors/MentorProgram.tsx` | Mentor's program: Overview, Performance |
| `/user-management/mentors/review/[applicationId]` | `mentors/review/…/page.tsx` → `mentors/MentorReview.tsx` | Review a mentor application (`applicationId` = the applicant's `mentorUserId`) |
| `/user-management/mentors/assign/[mentorId]` | `mentors/assign/…/page.tsx` → `mentors/MentorAssign.tsx` | Assign an approved mentor to programs (`mentorId` = `mentorUserId`) |

`layout.tsx` cancels the shared `<main>` padding, because these pages set their own Figma padding.

## `_components/`

```
_components/
├── UserManagement.tsx        list page with the three tabs
├── students/                 student profile, program detail and its tab panels
├── api.ts                    API types, mapping and hooks (students and mentors)
├── mentors/                  mentors tab, mentor profile/program, review, assign, availability
├── reports/                  mentorship reports tab
├── partners/                 partners tab
├── shared/                   filter drawer, action modals, success / reject dialogs
└── data/                     student filters and display helpers; mentor-profile and partner mocks
```

## What reads the API (2026-10-29)

Everything below is in `_components/api.ts`.

| Screen | Endpoint |
| --- | --- |
| Students tab (all pages loaded; search and every filter run in the browser) | `GET /students/admin` (cursor pages) |
| Student profile: contact details, current / completed / closed programs | `GET /students/admin/:studentId` |
| Program detail → Overview (mentor, advisor, payment, laptop, last active, activity with Show more) | `GET /students/admin/:studentId/enrollments/:enrollmentId` (activity cursor-paged) |
| Program detail → Performance | `GET …/enrollments/:enrollmentId/performance` |
| Program detail → Engagement | `GET …/enrollments/:enrollmentId/engagement` |
| Program detail → Campaign | `GET /funding/admin/campaigns`, filtered by `studentId` in the browser (no per-student endpoint yet) |
| Mentors tab: stat cards, Pending Reviews, Approved Mentors, Sent Back & Rejected | `GET /mentor-application/admin` (cursor pages, every status) |
| Review page — Approve / Request changes / Reject (feedback → `reason`) | `POST /mentor-application/admin/:mentorUserId/approve` · `/request-changes` · `/reject` |
| ID document and selfie links | `POST /media/signed-delivery-url` (`openMedia`) |
| Assign page (one call per program) | `POST /mentorship/admin/programs/assign-mentor`; programs from `GET /programs/admin` (needs `MANAGE_PROGRAMS`) |
| Availability pop-up (Approved Mentors → Availability) | `POST /mentorship/admin/mentors/:mentorUserId/availability` — no Figma frame |
| Reports tab + status pop-up | `GET /mentorship/admin/reports`, `PATCH /mentorship/admin/reports/:reportId/status` — no Figma frame |

Application statuses: `Draft`, `Submitted`, `ChangesRequested`, `Approved`, `Rejected`.
Report statuses: `Submitted`, `InReview`, `Resolved`, `Dismissed`.

Differences from the design:

**Students** (endpoints added to Postman 2026-10-28, read-only):

- The list has no **Instructor / Program Advisor** columns or filters: `/students/admin` doesn't return them. A **Joined** column took their place.
- `/students/admin` only filters by `search`, `joinedFrom` and `joinedTo`, so the program, status, payment, amount and laptop filters run in the browser over the whole list.
- Payment shows the method from `paymentLabel` ("Direct-Full" → Direct, plan in the tooltip); students with no payment show "Not paid". Amounts are `amountPaidMinor / minorUnit` in the student's currency.
- **Assign Mentor, Notify and Suspend / Reactivate** are disabled: no endpoints. The pop-ups are kept in `shared/ActionModals.tsx` for when they exist.
- **Loan tab removed**: `/admin/loans` can't be filtered by student and its item shape isn't documented. The old panel is in git history (`students/LoanPanel.tsx`).
- **Performance**: the per-assignment breakdown is gone (the API gives assessment counts only); "Overall Performance" became **Quiz Score** (MCQ points and pass rate); mini projects and the final project come from the API.
- **Overview**: mentor and advisor show initials (the API sends names, no photos); activity rows have no status pill.
- **Campaign**: no Programs / Laptop fields and no list of contributions (only the paid count); `fundingLink` is shown as the backend sends it (a slug, not a full URL).
- **Closed Programs** group added to the profile (enrollments that ended without completing) — not in the design.

**Mentors**:

- **Assigned / Unassigned Mentors** need a mentor roster (mentees, ratings,
  programs) the backend doesn't have; the tab shows Approved Mentors and
  "Sent Back & Rejected" from the applications instead.
- **System / admin ratings** and the per-program **role** (Instructor / Program
  Advisor) aren't in the API, so they were removed with the pop-ups that
  used them.
- There is no single-application endpoint: the review and assign pages read
  the application from the list.
- Availability slots are indexes 0–5 per weekday; the docs don't say which
  hours they are, so they show as Slot 1–6.
- Reports carry only the reported user's id; the mentor's name comes from
  their application.

## Still on mock data (no admin endpoint)

Mentor profile and mentor program pages (`data/mentors.ts`) and the Partners
tab (`data/partners.ts`). Suspend / Notify on the mentor profile still only
change the screen.

## Missing from the backend

- Students: suspend / reactivate, notify / message, assign a mentor or program advisor to an enrollment, mentor and advisor names in the list, a per-student loan endpoint, a per-enrollment campaign endpoint (Postman's "Student Single Enrollment Campaign" is unfinished), campaign contributions, a full campaign URL.
- Mentors: a mentor roster (mentees, ratings, programs, sessions), the privilege the mentor endpoints need, availability slot hours, a role on program assignment, unassign.
- Partners: no endpoint at all.

## Testing

**Students:** tested live on staging 2026-10-29 with the test account
(`MANAGE_USERS`): list (25 students), search, filter drawer, a profile, and
one enrollment's Overview, Performance, Engagement and Campaign tabs; a bad
student id shows "Not found". All read-only.

**Mentors:** tested 2026-10-25 with mocked API replies (all screens, all write requests
checked). **Live on staging, read-only, 2026-10-29** with an admin account that
also has `MANAGE_PROGRAMS` and `MANAGE_TALENT_COMPANY_REQUESTS` (the first
test account, without them, gets 403): Mentors tab (6 applications), review
page, assign page (29 programs), availability pop-up and the Reports tab all
load. No approve / reject / assign / availability / report change was sent —
those still need a live run on test data.
