# Manage Programs

- **Route:** `/manage-programs`
- **Design:** [Figma section](https://www.figma.com/design/KOLH84zZQHfrfQjsGhLiZO/Talent-cona-Admin-Portal--Copy-?node-id=293-19524)
- **Privilege:** `MANAGE_PROGRAMS` (whole module, enforced by the admin layout)
- **API:** Postman folder `programs` → `admin` (+ `schools`)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.

## Pages

| Route | File | Screen |
| --- | --- | --- |
| `/manage-programs` | `page.tsx` → `_components/ProgramsView.tsx` | Schools list + Programs table |
| `/manage-programs/new` | `new/page.tsx` → `_components/ProgramWizard.tsx` | Create New Program (3 steps, saves a Draft) |
| `/manage-programs/[programId]` | `[programId]/page.tsx` → `ProgramPages.tsx` → `ProgramDetailView.tsx` | Header (Publish / Archive), Modules & Content, Mini Project + Final Project Grading Rubrics |
| `/manage-programs/[programId]/edit` | `[programId]/edit/page.tsx` → `ProgramPages.tsx` → `ProgramWizard.tsx` | Edit Program |
| `/manage-programs/[programId]/assessment/[moduleId]` | `…/page.tsx` → `ProgramPages.tsx` → `AssessmentView.tsx` | Module MCQ test preview |

Dynamic pages load data in the browser (the admin's session lives there), so each `page.tsx` only passes the ids to `ProgramPages.tsx`.

## Components

- `api.ts` — **everything about the backend**: its response shapes, the mapping onto the UI types, and the hooks (`useSchools`, `usePrograms`, `useProgram`) and write functions (wrap them in `useProgramsMutation`, which refreshes every Manage Programs query after a save).
- `data.ts` — UI types (the sample data was removed once the API was integrated).
- `ModuleCard.tsx` — expandable module (lessons, resources, MCQs, mini projects).
- `ProgramModals.tsx` — every Add/Edit popup + delete confirmation. Popups stay open while saving and show the error if it fails (`useSaving`).
- `FormFields.tsx` — inputs, selects, list editor, `FormError`, `useSaving`.

## Decisions (agreed with the team lead)

| Topic | Decision |
| --- | --- |
| Scripts | No separate Script section — a script is a lesson's transcript (paste it in the lesson popup). |
| Mini project rubric | One per program (its tab), no rubric step in the mini project popup. |
| Publishing needs a lesson | **Publish is disabled until a published module has at least one lesson** (team lead, 2026-12-04, after QA enrolled in programs with empty outlines). A published program with no such lesson shows a warning on its page. The backend still allows it (backend question 62). |
| Duplicate names | The create / edit form warns when another program in the same school has the same title (case and spaces ignored). It doesn't block saving. |
| Publishing | The wizard always saves a **Draft**. Publish/Archive are on the detail page; a blocked publish shows the backend's reasons, which come as one `error.message` string (backend team: by design; a `details.reasons` list is used if it ever appears). |
| Deleting | Programs are not deleted once published — students may be enrolled; edit them instead, or archive (backend team, 2026-10-19). Only **Draft** programs can be deleted — the bin is greyed out otherwise. A school with programs can't be deleted, only deactivated; the popup shows the backend's message. |
| Inactive schools | Can't take new programs (API rule), so the wizard only lists active schools. |
| Statuses | Published (green), Draft (yellow), Archived (grey). |
| Duration | Number + Week/Month. |
| Price | Shown and typed in **naira**. The API returns kobo (`price` ÷ `minorUnit`); `api.ts` converts. |
| About This Program | Same thing as the program's `description` (backend confirmed; the API has no `about` field), so the wizard has one Description box in step 1, not a second "About" box. |
| Subtitle / certifiable | Not in the UI; certifiable defaults to true. |
| Module popup | Also has MCQ pass mark and "Mini Project Required" (the card shows both; the API stores both). |
| Ordering | Modules: the Order field in the module popup. Lessons, resources, MCQs and mini projects: drag by the grip handle, or focus it and press ↑ / ↓ (`SortableList.tsx`, saves through `…/reorder`; all four verified on staging 2026-10-19). |
| Cover image | Shown in the detail page header; a program without one shows a placeholder linking to Edit (publishing needs a cover). |

## Uploads and open backend issues

- **Uploads** — all four are built (shared helper `uploadMedia` / `openMedia` in `src/lib/media.ts`):

  | Upload | Where | `purpose` | `context` | Attached as |
  | --- | --- | --- | --- | --- |
  | Program cover | wizard step 1 | `PROGRAM_COVER_IMAGE` | `programId` | `coverAttachment` (public) |
  | Lesson video | lesson popup | `PROGRAM_LESSON_VIDEO` | `programId`, `moduleId`, `lessonId` | `videoAttachment` + `videoDurationSeconds` (private) |
  | Script file | lesson popup | `PROGRAM_LESSON_TRANSCRIPT_FILE` | `programId`, `moduleId`, `lessonId` | `transcriptFileAttachment` (private) |
  | PDF / file | resource popup | `PROGRAM_MODULE_RESOURCE_FILE` | `programId`, `moduleId`, `resourceId` | `fileAttachment` (private) |

  Every context needs the item's id, so the item is saved first and the file uploaded into it; if the upload fails, the retry edits the item it already created. Private files open through `POST /media/signed-delivery-url` (15-minute link) — the eye button on lessons and resources.
  Verified on staging (2026-10-19): cover, script file, PDF, viewing link. **Lesson video not yet uploaded for real** (no test video on hand).
- **File size: no limit is hard-coded in the portal** (team lead, 2026-10-20 — Cloudinary will be upgraded). The limits come from `sign-upload`'s `maxBytes` per purpose, and from Cloudinary itself: on the free plan (10 MB, 2026-10-19) a larger file is refused after the upload, with "This file is too large for the file storage. The limit is 10 MB." A lesson or resource is saved before its file uploads, so after such a failure it exists without the file — retrying with a smaller file updates that same item.
- **Lesson videos must be at least 5 seconds** (API rule, `videoDurationSeconds ≥ 5`); the popup checks before uploading.
- **Deleted items keep their files.** Deleting a lesson, resource, module or draft program leaves its uploads in Cloudinary, kept for future reference (team decision, 2026-10-19).
- **Pasted lesson script** must be **WebVTT** text — plain text returns **500**. The popup asks for WebVTT until the backend accepts plain text.

## Backend rules found by testing on staging (2026-10-19)

- Rubric create path takes `mini-project` / `final-project`; criteria come back as `MiniProject` / `FinalProject` (`api.ts` maps it).
- Publishing needs: a cover image; at least one entry in What You'll Get, What You'll Learn and Expected Outcomes; at least one **published** module; at least one criterion in each rubric, with each rubric's weights summing to **100%**.
- Lesson description is required. Lesson reorder is `POST …/lessons/reorder` (works).
- A module can only be **Published** once it has an MCQ (if it has a pass mark) and a mini project (if one is required). Drafts can have both settings while empty. The module popup checks this before saving.
- An archived program goes back to Draft with `PATCH /programs/admin/:id { publicationStatus: "Draft" }`.
