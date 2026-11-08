"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { Toaster } from "@/components/shadcn/sonner";
import { Modal } from "@/components/ui/Modal";
import { Pill, type PillTone } from "@/components/ui/Pill";
import { EmptyState, QueryState, describeError } from "@/components/ui/States";
import { FilterChips, SearchInput } from "@/components/ui/Toolbar";
import { openMedia } from "@/lib/media";
import {
  REPORT_STATUSES,
  humanize,
  updateReportStatus,
  useMentorApplications,
  useMentorshipReports,
  useUserMutation,
  type MentorshipReport,
  type ReportStatus,
} from "../api";

/**
 * Mentorship reports students file against a mentor or advisor
 * (GET /mentorship/admin/reports, PATCH …/:reportId/status). No Figma frame —
 * built with the portal's house components.
 */

const STATUS_TONE: Record<ReportStatus, PillTone> = {
  Submitted: "warning",
  InReview: "info",
  Resolved: "success",
  Dismissed: "neutral",
};
const statusLabel = (s: ReportStatus) => (s === "InReview" ? "In review" : s);

type Filter = "all" | ReportStatus;

const fmt = (d: Date) => d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function ReportsPanel() {
  const reports = useMentorshipReports();
  // Reports carry only the reported user's id; mentors' names come from their applications.
  const applications = useMentorApplications();
  const names = new Map((applications.data ?? []).map((a) => [a.mentorUserId, a.name]));
  const reportedName = (r: MentorshipReport) => r.reported ?? names.get(r.reportedUserId) ?? `Unknown ${r.targetRole.toLowerCase()}`;
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<MentorshipReport | null>(null);

  return (
    <div className="flex flex-col gap-6 p-6">
      <QueryState query={reports} errorTitle="Couldn't load mentorship reports"
        isEmpty={(d) => d.length === 0}
        empty={<EmptyState title="No reports" description="Reports students file about a mentor or advisor appear here." />}>
        {(all) => {
          const q = query.trim().toLowerCase();
          const shown = all
            .filter((r) => filter === "all" || r.status === filter)
            .filter((r) => !q || [r.reporter, reportedName(r), humanize(r.category), r.description].some((v) => v.toLowerCase().includes(q)))
            .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
          const count = (s: ReportStatus) => all.filter((r) => r.status === s).length;

          return (
            <>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                <SearchInput label="Search reports" placeholder="Search by name, category or description" value={query} onChange={setQuery} />
                <FilterChips
                  label="Report status"
                  value={filter}
                  onChange={setFilter}
                  options={[
                    { id: "all", label: `All (${all.length})` },
                    ...REPORT_STATUSES.map((s) => ({ id: s, label: `${statusLabel(s)} (${count(s)})` })),
                  ]}
                />
              </div>

              {shown.length === 0 ? (
                <EmptyState icon={Search} title="No results" description="Try a different search or filter." />
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-200">
                  <table className="w-full min-w-[860px] border-collapse text-left text-sm">
                    <caption className="sr-only">Mentorship reports</caption>
                    <thead className="bg-gray-50 text-xs tracking-wide text-gray-500 uppercase">
                      <tr>
                        <th scope="col" className="px-4 py-3 font-medium">Reported</th>
                        <th scope="col" className="px-4 py-3 font-medium">Category</th>
                        <th scope="col" className="px-4 py-3 font-medium">Reported by</th>
                        <th scope="col" className="px-4 py-3 font-medium">Date</th>
                        <th scope="col" className="px-4 py-3 font-medium">Status</th>
                        <th scope="col" className="px-4 py-3 font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((r) => (
                        <tr key={r.id} className="border-t border-gray-200">
                          <th scope="row" className="px-4 py-4 font-medium text-heading">
                            {reportedName(r)}
                            <span className="block text-xs font-normal text-slate-500">{r.targetRole}</span>
                          </th>
                          <td className="px-4 py-4 text-heading">{humanize(r.category)}</td>
                          <td className="px-4 py-4 text-slate-700">{r.reporter}</td>
                          <td className="px-4 py-4 whitespace-nowrap text-slate-700">{fmt(r.createdAt)}</td>
                          <td className="px-4 py-4">
                            <Pill tone={STATUS_TONE[r.status]}>{statusLabel(r.status)}</Pill>
                          </td>
                          <td className="px-4 py-4">
                            <button type="button" onClick={() => setOpen(r)} className="font-medium text-blue-600 hover:underline">
                              Review
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          );
        }}
      </QueryState>

      {open && (
        <ReportModal
          report={open}
          reportedName={reportedName(open)}
          onClose={() => setOpen(null)}
          onSaved={(status) => {
            toast.success(`Report marked ${statusLabel(status).toLowerCase()}`);
            setOpen(null);
          }}
        />
      )}
      <Toaster />
    </div>
  );
}

function ReportModal({
  report: r,
  reportedName,
  onClose,
  onSaved,
}: {
  report: MentorshipReport;
  reportedName: string;
  onClose: () => void;
  onSaved: (s: ReportStatus) => void;
}) {
  const [status, setStatus] = useState<ReportStatus>(r.status === "Submitted" ? "InReview" : r.status);
  const [notes, setNotes] = useState(r.adminNotes);
  const [error, setError] = useState<string | null>(null);
  const save = useUserMutation(updateReportStatus);

  return (
    <Modal
      open
      size="md"
      title="Mentorship Report"
      titleClassName="text-xl leading-7 font-semibold text-heading"
      subtitle={<p className="mt-1 text-sm text-slate-600">{humanize(r.category)} · {fmt(r.createdAt)}</p>}
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="h-11 rounded-lg border border-gray-300 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50">
            Cancel
          </button>
          <button type="submit" form="report-form" disabled={save.isPending}
            className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60">
            {save.isPending ? "Saving…" : "Save"}
          </button>
        </div>
      }
    >
      <form
        id="report-form"
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (notes.length > 2000) return setError("Admin notes can be at most 2,000 characters.");
          setError(null);
          try {
            await save.mutateAsync({ id: r.id, status, adminNotes: notes });
            onSaved(status);
          } catch (err) {
            setError(describeError(err).message);
          }
        }}
      >
        {error && <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">{error}</p>}

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs text-slate-500">Reported</dt>
            <dd className="text-heading">{reportedName} <span className="text-slate-500">({r.targetRole})</span></dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Reported by</dt>
            <dd className="text-heading">{r.reporter}</dd>
          </div>
          {r.handledAt && (
            <div>
              <dt className="text-xs text-slate-500">Last handled</dt>
              <dd className="text-heading">{fmt(r.handledAt)}</dd>
            </div>
          )}
        </dl>

        <div>
          <p className="mb-1 text-xs text-slate-500">Description</p>
          <p className="rounded-lg bg-slate-50 px-4 py-3 text-sm leading-6 whitespace-pre-wrap text-slate-800">
            {r.description || "No description given."}
          </p>
        </div>

        {r.attachments.length > 0 && (
          <div>
            <p className="mb-1 text-xs text-slate-500">Evidence</p>
            <ul className="flex flex-wrap gap-2">
              {r.attachments.map((f, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => (f.assetId ? void openMedia(f.assetId) : f.url && window.open(f.url, "_blank", "noopener"))}
                    className="rounded-md border border-gray-200 px-3 py-1.5 text-sm text-brand hover:bg-slate-50"
                  >
                    {f.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <fieldset className="grid gap-2">
          <legend className="mb-1 text-sm text-ink">Status</legend>
          <div className="flex flex-wrap gap-2">
            {REPORT_STATUSES.map((s) => (
              <label key={s} className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${status === s ? "border-primary bg-primary-soft text-primary" : "border-gray-200 text-slate-700 hover:bg-slate-50"}`}>
                <input type="radio" name="report-status" value={s} checked={status === s} onChange={() => setStatus(s)} className="sr-only" />
                {statusLabel(s)}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-2">
          <label htmlFor="report-notes" className="text-sm text-ink">
            Admin notes <span className="text-slate-500">(optional, max 2,000 characters)</span>
          </label>
          <textarea
            id="report-notes"
            rows={4}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What was done, who was contacted…"
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
      </form>
    </Modal>
  );
}
