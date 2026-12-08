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
| `/user-management/mentors/[mentorId]` | `mentors/[mentorId]/page.tsx` → `mentors/MentorProfile.tsx` | Mentor profile: ratings, capacity, expertise, programs assigned |
| `/user-management/mentors/[mentorId]/[programId]` | `…/[programId]/page.tsx` → `mentors/MentorProgram.tsx` | A mentor's program: Overview (activity), Performance (mentees) |
| `/user-management/mentors/review/[applicationId]` | `mentors/review/…/page.tsx` → `mentors/MentorReview.tsx` | A mentor's application: approve / request changes / reject, admin rating |
| `/user-management/mentors/assign/[mentorId]` | `mentors/assign/…/page.tsx` → `mentors/MentorAssign.tsx` | Assign an approved mentor to programs as Instructor and/or Program Advisor |

Every mentor id in these routes is the mentor's user id — the id all `/mentors/admin/:mentorId` endpoints take.
`layout.tsx` cancels the shared `<main>` padding, because these pages set their own Figma padding.

## `_components/`

```
_components/
├── UserManagement.tsx        list page with the tabs
├── api.ts                    API types, mapping and hooks (students, mentors, reports)
├── students/                 student profile, program detail and its tab panels
├── mentors/                  mentors tab and filters, mentor profile/program, review, assign, admin rating
├── reports/                  mentorship reports tab
├── partners/                 partners tab (mock)
├── shared/                   filter drawer, action pop-ups, Notify/Suspend buttons, success / reject dialogs
└── data/                     student and mentor filters, display helpers, partner mocks
```

## What reads the API (2026-12-04)

Everything below is in `_components/api.ts`.

| Screen | Endpoint |
| --- | --- |
| Students tab (all pages loaded; search and every filter run in the browser) | `GET /students/admin` (cursor pages) |
| Student profile: contact details, current / completed / closed programs | `GET /students/admin/:studentId` |
| Student header → Notify / Suspend / Reactivate | `POST /students/admin/:studentId/notify` · `/suspend` · `/reinstate` |
| Student header → Assign Mentor (per current enrollment) | `GET …/enrollments/:enrollmentId/assignment` and `/assignment-options`, `PATCH …/assignment` |
| Program detail → Overview (mentor, advisor, payment, laptop, last active, activity with Show more) | `GET /students/admin/:studentId/enrollments/:enrollmentId` (activity cursor-paged) |
| Program detail → Performance / Engagement | `GET …/enrollments/:enrollmentId/performance` · `/engagement` |
| Program detail → Campaign | `GET /funding/admin/campaigns`, filtered by `studentId` in the browser |
| Mentors tab: summary cards | `GET /mentors/admin/summary` |
| Mentors tab: Pending Reviews / Assigned / Unassigned | `GET /mentors/admin?section=pending` · `assigned` · `unassigned` (cursor pages; search and filters in the browser) |
| Mentors tab: Other Applications (changes requested, rejected, not submitted) | `GET /mentors/admin?statuses=ChangesRequested,Rejected,Draft` |
| Review page, mentor profile, assign page | `GET /mentors/admin/:mentorId` |
| Review → Approve / Request changes / Reject | `POST /mentors/admin/:mentorId/approve` (no body) · `/request-changes` · `/reject` (`{ reason }`) |
| Admin rating (review page and profile) | `PATCH /mentors/admin/:mentorId/rating` (`{ adminRating: 1–5 }`) |
| Assign page | `PUT /mentors/admin/:mentorId/programs` — the whole list, `{ programId, mentor, advisor }` per program; programs from `GET /programs/admin` (needs `MANAGE_PROGRAMS`) |
| Mentor header → Notify / Suspend / Reactivate | `POST /mentors/admin/:mentorId/notify` · `/suspend` · `/reinstate` |
| Mentor program page | `GET /mentors/admin/:mentorId/programs/:programId` |
| ID document, selfie, certificate links | `POST /media/signed-delivery-url` (`openMedia`) |
| Reports tab + status pop-up | `GET /mentors/admin/reports`, `PATCH /mentors/admin/reports/:reportId/status` |

The mentor endpoints moved from `/mentor-application/admin` and `/mentorship/admin/*` to
`/mentors/admin` in November 2026; the old ones now return 404.

Application statuses: `Draft` (shown as "Not submitted"), `Submitted`, `ChangesRequested`, `Approved`, `Rejected`.
Report statuses: `Submitted`, `InReview`, `Resolved`, `Dismissed`.

## Differences from the design

**Students:**

- The list has no **Instructor / Program Advisor** columns or filters: `/students/admin` doesn't return them. A **Joined** column took their place. The enrollment page shows both, and Assign Mentor sets them.
- `/students/admin` only filters by `search`, `joinedFrom` and `joinedTo`, so the program, status, payment, amount and laptop filters run in the browser over the whole list.
- Payment shows the method from `paymentLabel` ("Direct-Full" → Direct, plan in the tooltip); students with no payment show "Not paid". Amounts are `amountPaidMinor / minorUnit` in the student's currency.
- Assign Mentor only offers **current** programs. Its pickers list who the backend allows for that enrollment, labelled with their email because names repeat.
- **Loan tab removed**: `/admin/loans` can't be filtered by student. The old panel is in git history (`students/LoanPanel.tsx`).
- **Performance**: the per-assignment breakdown is gone (the API gives assessment counts only); "Overall Performance" became **Quiz Score** (MCQ points and pass rate).
- **Campaign**: no list of contributions (only the paid count); `fundingLink` is shown as the backend sends it (a slug, not a full URL).
- **Closed Programs** group added to the profile (enrollments that ended without completing) — not in the design.

**Mentors:**

- **Other Applications** section added below the design's three tables: changes requested, rejected and not-submitted applications.
- Tables show the first three skills (and two programs) plus "+N"; the full list is in the tooltip.
- The assign page allows **both** roles on one program (the API takes `mentor` and `advisor` flags); a newly ticked program starts as Instructor. It saves the whole list, so unticking a program **unassigns** it — the summary says so before saving.
- Approving asks to confirm (approve takes no note), then goes straight to the assign page.
- Reject and Request changes require feedback (`reason`).
- **Availability pop-up removed**: the admin availability endpoint is gone. Capacity (students / max and Available / Near Full / Full) is shown read-only.
- **Assignment history** isn't shown: there's no endpoint for past assignments.
- The mentor header has no phone number or join date (not in the API); it shows the approval date and country.
- A program's **Recent Activity** (sessions and feedback) isn't documented and staging has none yet; the page shows each item's title / date / status if the backend sends them, and needs checking once real sessions exist.

## Still on mock data (no admin endpoint)

The Partners tab (`data/partners.ts`).

## Missing from the backend

- Students: mentor and advisor names in the list, a per-student loan endpoint, a per-enrollment campaign endpoint, campaign contributions, a full campaign URL.
- Mentors: assignment history, the shape of program activity items, availability editing for admins.
- Partners: no endpoint at all.

## Testing

**2026-12-04, live on staging** with the test account (`MANAGE_USERS` and
`MANAGE_PROGRAMS`). All reads went to staging; **every write was intercepted in
the browser and answered with a fake success**, so nothing on staging changed.
Checked:

- Mentors tab: summary cards (1 / 11 / 6 / 4), the four tables (1 / 7 / 4 / 5 rows), filter drawer.
- Review page: details, ratings, links; Approve (confirm → `POST …/approve` → assign page); Reject and Request changes (empty feedback blocked; `{ reason }` sent).
- Assign page: current programs pre-ticked, Save disabled until something changes, unticking shows "will be unassigned", roles per program → `PUT …/programs` with the whole list.
- Profile: ratings, capacity, programs; admin rating → `PATCH …/rating { adminRating }`; Notify `{ subject, message }`; Suspend `{ reason }`.
- Program page: Overview and Performance (mentees link to their student profile).
- Reports: reporter and mentor names come with the reports.
- Student: Assign Mentor loads the enrollment's current mentor / advisor and options → `PATCH …/assignment`; Notify and Suspend enabled.

No failed requests or console errors.

**Live writes, 2026-12-04** (signed in with an MFA admin; each change put back):
admin rating 2 → 3 → 2 on the pending applicant; Program Advisor added to and
removed from "Mentor Tester"'s program (`PUT …/programs` — note it resets the
program's assigned date, backend question 60); a report In review → Resolved →
In review (the report keeps the "last handled" date). Not run live yet:
approve / reject / request changes, notify, suspend / reinstate, student mentor
assignment — they need throwaway records.
