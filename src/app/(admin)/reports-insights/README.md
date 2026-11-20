# Reports & Insights

- **Route:** `/reports-insights` (privilege `VIEW_REPORTS_INSIGHTS`)
- **Design:** _No Figma section yet — ask the designer._
- **Branch:** `feature/reports-insights` (from `Int-Code`)

Only edit files inside this folder. Put this module's components in `_components/`.
Stuff shared by several modules goes in `src/components/` — tell the team before changing it.

## API

All under `/admin/reports/insights`. Types, mapping and hooks: `_components/api.ts`.

| Screen part | Endpoint | Range? |
|---|---|---|
| KPI cards | `GET /overview` | no (YTD / MTD) |
| Financial tiles, cost pie, summary | `GET /financial/summary` | yes |
| Revenue by Program chart | `GET /financial/revenue-by-program` | yes |
| Student tiles | `GET /student-success/summary` | yes |
| Completion by program chart + table | `GET /student-success/by-program` (cursor, all pages) | no — all time |
| Completion trend | `GET /student-success/completion-trend` | no — last 6 months |
| Mentor tiles | `GET /mentor-response/summary` | yes |
| Avg response time by day | `GET /mentor-response/series` | yes |
| Mentor chart + table | `GET /mentor-response/by-mentor` (cursor, all pages) | yes |

- `range` is `this_month` (default), `last_30d` or `last_90d` — the "Period"
  select, shared by all three tabs. The API also takes `range=custom&from=&to=`
  (ISO dates, inclusive); not offered in the UI yet.
- Money arrives in minor units (`amountMinor` / `minorUnit`, NGN) and is
  converted in `api.ts`.
- "Average Response Time by Day" groups the series' daily points by weekday
  (weighted by `sampleCount`), as the design shows Mon–Sun.

- Overview `completionRate` is all-time `Completed / (Active + Completed + Withdrawn)`;
  `changePercent` is the relative change vs. the same rate for enrollments
  created before the current UTC month ("from last month"). Revenue MTD/YTD
  changes use the same relative formula.
- Cursor lists: omitting `direction` means `next` (backend, 2026-11-20).
- Revenue YTD `changePercent` is null when there's no data for last year.
- Response times use `averageLatencyMs` (the `…Hours` fields are rounded).
- Mentor `status`: Excellent ≥ 95%, Good ≥ 89%, Needs Attention < 89%, `null`
  with no queries (shown as "—").
- A cost of 0 means none in that period, not "not tracked".
- `range=custom`: `from` / `to` are ISO dates read as UTC days, inclusive; max
  span 366 days (90 for mentor-response).

- **Export** — `GET /:tab/export?range=` (`tab` = `financial`,
  `student-success`, `mentor-response`) returns an Excel workbook
  (`application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`),
  downloaded with `apiDownload()` from `@/lib/api` (added for this module —
  same auth, refresh and errors as `api()`). Filename from
  `Content-Disposition`, else `<tab>-report-<range>.xlsx`.

## Not done
- Not yet checked live on staging (no test credentials in this checkout).
