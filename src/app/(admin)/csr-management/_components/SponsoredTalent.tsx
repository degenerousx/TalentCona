"use client";

import { useMemo, useState } from "react";
import { ArrowRightLeft, Award, Building2, Check, Clock, Eye, Mail, Power, FileSpreadsheet, Pencil, Plus, ShieldCheck, Undo2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/cn";
import { useCurrentAdmin } from "@/lib/currentAdmin";
import { useSession } from "@/lib/session";
import { AWAITING_APPROVAL, COHORTS, IN_PROGRESS, MENTORS, PROGRAMS, TALENT_STATUSES, needsApproval, usd, type Sponsor, type SponsoredTalent, type SponsorshipType, type Stamp } from "./data";
import { Badge, Bar, Btn, Empty, Field, InfoTile, Input, Modal, Panel, Select, Toolbar, card } from "./ui";
import { nowIso, when } from "./AdminUpdates";
import { BulkStudents } from "./BulkStudents";

const mentorName = (id?: string) => MENTORS.find((m) => m.id === id)?.name ?? "Not assigned";

/**
 * Sponsored Talent: students assigned to a sponsor, with what was pledged and
 * received for each. Admins add students (one by one or in bulk), edit them
 * and reassign their sponsor. The status follows the workflow in TALENT_STATUSES
 * and only changes through its actions: Activate (any admin), Approve or Send
 * back (Super Admin only), the student confirming the emailed link, and Mark
 * programme completed.
 * Mock only: local state, no API calls.
 */

const STATUS = ["All", ...TALENT_STATUSES] as const;
const TYPE = ["All", "Full", "Partial"] as const;
const th = "bg-[#f9fafb]/60 px-4 py-3 text-left text-xs leading-4 font-semibold tracking-[0.6px] text-[#6a7282] uppercase";
const td = "px-4 py-3";

type Props = {
  talents: SponsoredTalent[];
  setTalents: React.Dispatch<React.SetStateAction<SponsoredTalent[]>>;
  sponsors: Sponsor[];
};

export function SponsoredTalentTab({ talents, setTalents, sponsors }: Props) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<(typeof STATUS)[number]>("All");
  const [type, setType] = useState<(typeof TYPE)[number]>("All");
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [bulk, setBulk] = useState(false);
  /** Students just added: shown in the "payment confirmation pending" modal. */
  const [justAdded, setJustAdded] = useState<SponsoredTalent[] | null>(null);
  const isSuper = useSession()?.admin?.isSuperAdmin ?? false;
  const admin = useCurrentAdmin();
  const me = admin.name ?? admin.email ?? "You";
  const sponsorName = (id: string) => sponsors.find((s) => s.id === id)?.name ?? "Unknown sponsor";
  const open = talents.find((t) => t.id === openId) ?? null;

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const name = (id: string) => sponsors.find((s) => s.id === id)?.name ?? "";
    return talents.filter(
      (t) =>
        (status === "All" || t.status === status) &&
        (type === "All" || t.type === type) &&
        (!q || [t.id, t.name, t.email, t.program, name(t.sponsorId)].some((v) => v.toLowerCase().includes(q))),
    );
  }, [talents, sponsors, search, status, type]);

  const takenEmails = (exceptId?: string) => talents.filter((t) => t.id !== exceptId).map((t) => t.email.toLowerCase());
  const update = (id: string, patch: (t: SponsoredTalent) => SponsoredTalent) => setTalents((ts) => ts.map((t) => (t.id === id ? patch(t) : t)));
  const awaiting = talents.filter((t) => needsApproval(t.status)).length;
  const stamp = (): Stamp => ({ by: me, at: nowIso() });
  /** 1 → 2. Any admin activates an In Progress record; it then waits for a Super Admin. */
  const activate = (t: SponsoredTalent) => {
    update(t.id, (x) => ({ ...x, status: AWAITING_APPROVAL, activatedBy: stamp() }));
    toast.success(`${t.name} activated. Waiting for Super Admin approval.`);
  };
  /** 2 → 3. A Super Admin confirms payment and approves; the invitation email goes out. */
  const approve = (t: SponsoredTalent) => {
    update(t.id, (x) => ({ ...x, status: "Activated", approval: stamp(), sentBack: undefined, invite: { ...stamp(), to: x.email } }));
    toast.success(`${t.name} is Activated. Invitation sent to ${t.email}.`);
  };
  /** 2 → 1. A Super Admin sends the record back with a reason. */
  const sendBack = (t: SponsoredTalent, reason: string) => {
    update(t.id, (x) => ({ ...x, status: IN_PROGRESS, activatedBy: undefined, sentBack: { ...stamp(), reason } }));
    toast.success(`${t.name} sent back to ${IN_PROGRESS}.`);
  };
  const resendInvite = (t: SponsoredTalent) => {
    update(t.id, (x) => ({ ...x, invite: { ...stamp(), to: x.email } }));
    toast.success(`Invitation resent to ${t.email}.`);
  };
  /** 3 → 4. The student confirmed the link in the invitation email. */
  const onboard = (t: SponsoredTalent) => {
    update(t.id, (x) => ({ ...x, status: "Onboarded", onboardedAt: nowIso() }));
    toast.success(`${t.name} confirmed the invitation and is Onboarded.`);
  };
  /** 4 → 5. The student finished their programme. */
  const complete = (t: SponsoredTalent) => {
    update(t.id, (x) => ({ ...x, status: "Completed", completedBy: stamp(), progress: 100 }));
    toast.success(`${t.name} has Completed the programme.`);
  };
  const added = (list: SponsoredTalent[]) => {
    setTalents((ts) => [...list, ...ts]);
    setJustAdded(list);
  };
  const withSponsor = (t: SponsoredTalent, sponsorId: string) =>
    sponsorId === t.sponsorId ? t : { ...t, sponsorId, sponsorHistory: [...t.sponsorHistory, { from: t.sponsorId, to: sponsorId, at: nowIso(), by: me }] };

  return (
    <div className="flex flex-col gap-4">
      <Toolbar
        search={search}
        onSearch={setSearch}
        groups={[
          { label: "Filter by status", options: STATUS, value: status, onChange: setStatus },
          { label: "Filter by sponsorship type", options: TYPE, value: type, onChange: setType },
        ]}
      />
      {awaiting > 0 && (
        <div role="status" className="flex flex-col gap-3 rounded-[12px] border border-[#fccee8] bg-[#fdf2f8] p-4 sm:flex-row sm:items-center">
          <ShieldCheck className="size-5 shrink-0 text-[#c6005c]" />
          <p className="flex-1 text-sm text-[#a2004c]">
            {isSuper
              ? `${awaiting} ${awaiting === 1 ? "student is" : "students are"} waiting for your approval. Confirm the payment for each one, then approve it.`
              : `${awaiting} ${awaiting === 1 ? "student is" : "students are"} pending Super Admin approval. Only a Super Admin can approve them.`}
          </p>
          {status !== AWAITING_APPROVAL && (
            <button type="button" onClick={() => setStatus(AWAITING_APPROVAL)} className="text-sm font-semibold text-[#c6005c] hover:underline">
              Show them
            </button>
          )}
        </div>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Btn variant="outline" className="flex items-center gap-2 px-4 py-2.5" onClick={() => setBulk(true)}>
          <FileSpreadsheet className="size-4" /> Add Students in Bulk
        </Btn>
        <Btn className="flex items-center gap-2 px-4 py-2.5" onClick={() => setAdding(true)}>
          <Plus className="size-4" /> Add Students
        </Btn>
      </div>
      {rows.length === 0 ? (
        <Empty />
      ) : (
        <div className={cn(card, "overflow-x-auto")}>
          <table className="w-full min-w-[1180px] text-sm">
            <thead className="border-b border-[#f3f4f6]">
              <tr>
                {["ID", "Student", "Email", "Program", "Sponsor", "Type", "Pledged", "Received", "Status"].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
                <th className={th}>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className="border-b border-[#f9fafb] last:border-0">
                  <td className={cn(td, "font-mono text-xs whitespace-nowrap text-[#6a7282]")}>{t.id}</td>
                  <td className={cn(td, "font-medium tracking-[-0.15px] text-[#101828]")}>{t.name}</td>
                  <td className={cn(td, "text-[#4a5565]")}>
                    <a href={`mailto:${t.email}`} className="hover:text-primary hover:underline">
                      {t.email}
                    </a>
                  </td>
                  <td className={cn(td, "text-[#364153]")}>{t.program}</td>
                  <td className={cn(td, "text-[#4a5565]")}>{sponsorName(t.sponsorId)}</td>
                  <td className={td}>
                    <Badge>{t.type}</Badge>
                  </td>
                  <td className={cn(td, "font-medium text-[#101828]")}>{usd(t.pledged)}</td>
                  <td className={cn(td, "font-medium text-[#00a63e]")}>{usd(t.received)}</td>
                  <td className={td}>
                    <Badge>{t.status}</Badge>
                  </td>
                  <td className={cn(td, "whitespace-nowrap")}>
                    {t.status === IN_PROGRESS && (
                      <button
                        type="button"
                        aria-label={`Activate ${t.name}`}
                        onClick={() => activate(t)}
                        className="mr-1 inline-flex items-center gap-1 rounded-[8px] border border-[#c6d2ff] px-2.5 py-1 text-xs font-medium text-[#432dd7] hover:bg-[#eef2ff]"
                      >
                        <Power className="size-3" /> Activate
                      </button>
                    )}
                    <button type="button" aria-label={`View ${t.name}`} onClick={() => setOpenId(t.id)} className="rounded-[8px] p-1.5 text-[#6a7282] hover:bg-slate-100">
                      <Eye className="size-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adding && (
        <Panel
          open
          onClose={() => setAdding(false)}
          lead={
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-[#722fff] text-white">
              <UserPlus className="size-[18px]" />
            </span>
          }
          eyebrow="Sponsored Talent"
          title="Add Students"
        >
          <AddStudents
            sponsors={sponsors}
            takenEmails={takenEmails()}
            nextNumber={Math.max(0, ...talents.map((t) => Number(t.id.slice(4)) || 0)) + 1}
            me={me}
            onCancel={() => setAdding(false)}
            onSave={(list) => {
              setAdding(false);
              added(list);
            }}
          />
        </Panel>
      )}

      {bulk && (
        <Panel
          open
          wide
          onClose={() => setBulk(false)}
          lead={
            <span className="flex size-10 items-center justify-center rounded-[12px] bg-[#722fff] text-white">
              <FileSpreadsheet className="size-[18px]" />
            </span>
          }
          eyebrow="Sponsored Talent"
          title="Add Students in Bulk"
        >
          <BulkStudents
            sponsors={sponsors}
            existingEmails={takenEmails()}
            nextNumber={Math.max(0, ...talents.map((t) => Number(t.id.slice(4)) || 0)) + 1}
            me={me}
            onCancel={() => setBulk(false)}
            onDone={(list) => {
              setBulk(false);
              added(list);
            }}
          />
        </Panel>
      )}

      {open && (
        <TalentPanel
          t={open}
          sponsors={sponsors}
          sponsorName={sponsorName}
          isSuper={isSuper}
          takenEmails={takenEmails(open.id)}
          onClose={() => setOpenId(null)}
          onSave={(d) => {
            // The status is never edited by hand: it only changes through the workflow actions.
            update(open.id, (t) => withSponsor({ ...t, ...d, status: t.status, sponsorId: t.sponsorId }, d.sponsorId));
            toast.success("Saved (design preview: nothing is stored)");
          }}
          onActivate={() => activate(open)}
          onApprove={() => approve(open)}
          onSendBack={(reason) => sendBack(open, reason)}
          onResendInvite={() => resendInvite(open)}
          onOnboard={() => onboard(open)}
          onComplete={() => complete(open)}
          onReassign={(sponsorId) => {
            update(open.id, (t) => withSponsor(t, sponsorId));
            toast.success(`${open.name} reassigned to ${sponsorName(sponsorId)}`);
          }}
        />
      )}

      {justAdded && <PaymentPendingModal students={justAdded} onClose={() => setJustAdded(null)} />}
    </div>
  );
}

/** Shown after every add (single or bulk): the new records wait for a Super Admin. */
function PaymentPendingModal({ students, onClose }: { students: SponsoredTalent[]; onClose: () => void }) {
  const n = students.length;
  return (
    <Modal open onClose={onClose} title="Payment confirmation pending" divided footer={<Btn onClick={onClose}>Got it</Btn>}>
      <div className="flex flex-col gap-4">
        <p className="flex items-start gap-3 rounded-[12px] border border-[#fccee8] bg-[#fdf2f8] p-4 text-sm text-[#a2004c]">
          <Clock className="mt-0.5 size-5 shrink-0" />
          <span>
            {n} {n === 1 ? "student was" : "students were"} added with the status <strong>{IN_PROGRESS}</strong>. Once an admin activates {n === 1 ? "it" : "them"}, {n === 1 ? "it waits" : "they wait"} as{" "}
            <strong>{AWAITING_APPROVAL}</strong> until a Super Admin confirms the payment has been made and approves.
          </span>
        </p>
        <ul className="flex max-h-60 flex-col divide-y divide-[#f3f4f6] overflow-y-auto rounded-[12px] border border-[#e5e7eb]">
          {students.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span>
                <span className="font-mono text-xs text-[#6a7282]">{t.id}</span> <span className="font-medium text-[#101828]">{t.name}</span>
              </span>
              <span className="text-xs text-[#4a5565]">
                Pledged {usd(t.pledged)} · Received {usd(t.received)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-[#6a7282]">Design preview: nothing is stored or sent.</p>
      </div>
    </Modal>
  );
}

// ---- Student form ---------------------------------------------------------------

/** Form state: like a student, but amounts are text while typing. */
type StudentDraft = Pick<SponsoredTalent, "name" | "email" | "phone" | "program" | "sponsorId" | "mentorId" | "type" | "status" | "cohort" | "startDate"> & {
  pledged: string;
  received: string;
};

const blank = (sponsorId: string): StudentDraft => ({
  name: "", email: "", phone: "", program: PROGRAMS[2], sponsorId, type: "Full", status: IN_PROGRESS, cohort: COHORTS[3], startDate: "", pledged: "", received: "0",
});
const toDraft = (t: SponsoredTalent): StudentDraft => ({ ...t, pledged: String(t.pledged), received: String(t.received) });
const amount = (v: string) => (/^\d+(\.\d{1,2})?$/.test(v.replace(/,/g, "").trim()) ? Number(v.replace(/,/g, "")) : NaN);

function check(d: StudentDraft, taken: string[]) {
  if (!d.name.trim()) return "Full name is required.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return "Enter a valid email address.";
  if (taken.includes(d.email.trim().toLowerCase())) return `${d.email.trim()} is already a sponsored student.`;
  if (!d.sponsorId) return "Choose a sponsor.";
  if (!d.startDate) return "Start date is required.";
  const pledged = amount(d.pledged);
  const received = amount(d.received || "0");
  if (!(pledged > 0)) return "Enter the amount pledged (USD), more than 0.";
  if (Number.isNaN(received)) return "Enter the amount received (USD), or 0.";
  if (received > pledged) return "Amount received can't be more than the amount pledged.";
  return null;
}

/** A checked draft as student fields. */
const fromDraft = (d: StudentDraft) => ({
  ...d, name: d.name.trim(), email: d.email.trim(), phone: d.phone.trim(), pledged: amount(d.pledged), received: amount(d.received || "0"),
});

/** The status isn't a field: it only changes through the workflow actions, so it's shown read-only. */
function StudentFields({ d, set, sponsors }: { d: StudentDraft; set: (p: Partial<StudentDraft>) => void; sponsors: Sponsor[] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <Field label="Full Name *">
        <Input value={d.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Ada Okafor" />
      </Field>
      <Field label="Email *">
        <Input type="email" value={d.email} onChange={(e) => set({ email: e.target.value })} placeholder="student@example.com" />
      </Field>
      <Field label="Phone">
        <Input type="tel" value={d.phone} onChange={(e) => set({ phone: e.target.value })} placeholder="+234 800 000 0000" />
      </Field>
      <Field label="Sponsor *">
        <SponsorSelect sponsors={sponsors} value={d.sponsorId} onChange={(sponsorId) => set({ sponsorId })} />
      </Field>
      <Field label="Mentor">
        <span className="relative">
          <select
            value={d.mentorId ?? ""}
            onChange={(e) => set({ mentorId: e.target.value || undefined })}
            className="w-full appearance-none rounded-[8px] border border-[#d1d5dc] bg-white px-3 py-2.5 text-sm text-[#3a3a3a] outline-none focus:border-primary"
          >
            <option value="">Not assigned</option>
            {MENTORS.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.programs.join(", ")}
              </option>
            ))}
          </select>
        </span>
      </Field>
      <Field label="Program *">
        <Select value={d.program} onChange={(e) => set({ program: e.target.value })} options={[...PROGRAMS]} />
      </Field>
      <Field label="Cohort *">
        <Select value={d.cohort} onChange={(e) => set({ cohort: e.target.value })} options={[...COHORTS]} />
      </Field>
      <Field label="Sponsorship Type *">
        <Select value={d.type} onChange={(e) => set({ type: e.target.value as SponsorshipType })} options={["Full", "Partial"]} />
      </Field>
      <Field label="Pledged (USD) *">
        <Input inputMode="decimal" value={d.pledged} onChange={(e) => set({ pledged: e.target.value })} placeholder="e.g. 3000" />
      </Field>
      <Field label="Received (USD) *">
        <Input inputMode="decimal" value={d.received} onChange={(e) => set({ received: e.target.value })} placeholder="0" />
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm leading-5 font-medium text-[#364153]">Status</span>
        <p className="flex min-h-[42px] items-center">
          <Badge>{d.status}</Badge>
        </p>
        <span className="text-xs text-[#6a7282]">Changes automatically as the student moves through the workflow.</span>
      </div>
      <Field label="Start Date *">
        <Input type="date" value={d.startDate} onChange={(e) => set({ startDate: e.target.value })} />
      </Field>
    </div>
  );
}

/** Sponsor picker: every sponsor on the Sponsors tab, by name. */
function SponsorSelect({ sponsors, value, onChange, id }: { sponsors: Sponsor[]; value: string; onChange: (id: string) => void; id?: string }) {
  return (
    <span className="relative">
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-[8px] border border-[#d1d5dc] bg-white px-3 py-2.5 pr-9 text-sm text-[#3a3a3a] outline-none focus:border-primary"
      >
        <option value="" disabled>
          Select a sponsor…
        </option>
        {sponsors.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name} ({s.orgType})
          </option>
        ))}
      </select>
      <Building2 className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-[#6a7282]" />
    </span>
  );
}

/** Add one or more students in one go; each row is a student. */
function AddStudents({
  sponsors,
  takenEmails,
  nextNumber,
  me,
  onCancel,
  onSave,
}: {
  sponsors: Sponsor[];
  takenEmails: string[];
  nextNumber: number;
  me: string;
  onCancel: () => void;
  onSave: (added: SponsoredTalent[]) => void;
}) {
  const [rows, setRows] = useState<StudentDraft[]>([blank("")]);
  const [error, setError] = useState<string | null>(null);
  const setRow = (i: number, p: Partial<StudentDraft>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...p } : r)));

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const emails = [...takenEmails];
        for (const [i, r] of rows.entries()) {
          const err = check(r, emails);
          if (err) return setError(rows.length > 1 ? `Student ${i + 1}: ${err}` : err);
          emails.push(r.email.trim().toLowerCase());
        }
        setError(null);
        onSave(
          rows.map((r, i) => ({
            ...fromDraft(r),
            status: IN_PROGRESS,
            addedBy: { by: me, at: nowIso() },
            id: `TLT-${String(nextNumber + i).padStart(3, "0")}`,
            progress: 0,
            certifications: "0 earned",
            internship: "Not Started",
            sponsorHistory: [{ from: null, to: r.sponsorId, at: nowIso(), by: me }],
          })),
        );
      }}
    >
      <p className="text-xs text-[#6a7282]">
        Fields marked * are required. New students start as <strong className="font-medium">{IN_PROGRESS}</strong>; activating them sends them to a Super Admin for payment confirmation and approval.
      </p>
      {rows.map((r, i) => (
        <fieldset key={i} className="rounded-[12px] border border-[#e5e7eb] p-4">
          <legend className="flex items-center gap-3 px-1 text-sm font-semibold text-[#101828]">
            Student {i + 1}
            {rows.length > 1 && (
              <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} className="text-xs font-medium text-[#c10007] hover:underline">
                Remove
              </button>
            )}
          </legend>
          <StudentFields d={r} set={(p) => setRow(i, p)} sponsors={sponsors} />
        </fieldset>
      ))}
      <button
        type="button"
        onClick={() => setRows((rs) => [...rs, blank(rs[rs.length - 1]?.sponsorId ?? "")])}
        className="flex items-center justify-center gap-2 rounded-[12px] border border-dashed border-[#d1d5dc] py-3 text-sm font-medium text-primary hover:bg-[#faf5ff]"
      >
        <Plus className="size-4" /> Add another student
      </button>
      {error && (
        <p role="alert" className="text-sm text-[#c10007]">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-3 border-t border-[#e5e7eb] pt-5">
        <Btn variant="outline" onClick={onCancel}>
          Cancel
        </Btn>
        <Btn type="submit">{rows.length === 1 ? "Add Student" : `Add ${rows.length} Students`}</Btn>
      </div>
    </form>
  );
}

// ---- Student panel --------------------------------------------------------------

function TalentPanel({
  t,
  sponsors,
  sponsorName,
  isSuper,
  takenEmails,
  onClose,
  onSave,
  onActivate,
  onApprove,
  onSendBack,
  onResendInvite,
  onOnboard,
  onComplete,
  onReassign,
}: {
  t: SponsoredTalent;
  sponsors: Sponsor[];
  sponsorName: (id: string) => string;
  isSuper: boolean;
  takenEmails: string[];
  onClose: () => void;
  onSave: (d: ReturnType<typeof fromDraft>) => void;
  onActivate: () => void;
  onApprove: () => void;
  onSendBack: (reason: string) => void;
  onResendInvite: () => void;
  onOnboard: () => void;
  onComplete: () => void;
  onReassign: (sponsorId: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<StudentDraft>(toDraft(t));
  const [error, setError] = useState<string | null>(null);
  const [reassignTo, setReassignTo] = useState(t.sponsorId);

  return (
    <Panel open onClose={onClose} eyebrow={`${t.id} · ${t.cohort}`} title={t.name} badge={<Badge>{t.status}</Badge>}>
      {editing ? (
        <form
          noValidate
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            const err = check(draft, takenEmails);
            setError(err);
            if (err) return;
            onSave(fromDraft(draft));
            setEditing(false);
          }}
        >
          <h3 className="text-base font-bold text-[#101828]">Edit Information</h3>
          <StudentFields d={draft} set={(p) => setDraft((x) => ({ ...x, ...p }))} sponsors={sponsors} />
          {error && (
            <p role="alert" className="text-sm text-[#c10007]">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-[#e5e7eb] pt-5">
            <Btn
              variant="outline"
              onClick={() => {
                setDraft(toDraft(t));
                setError(null);
                setEditing(false);
              }}
            >
              Cancel
            </Btn>
            <Btn type="submit">Save</Btn>
          </div>
        </form>
      ) : (
        <div className="flex flex-col gap-6">
          <Workflow t={t} />
          <NextStep
            t={t}
            isSuper={isSuper}
            onActivate={onActivate}
            onApprove={onApprove}
            onSendBack={onSendBack}
            onResendInvite={onResendInvite}
            onOnboard={onOnboard}
            onComplete={onComplete}
          />
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-[#101828]">Student Details</h3>
            <button
              type="button"
              onClick={() => {
                setDraft(toDraft(t));
                setEditing(true);
              }}
              className="flex items-center gap-1.5 rounded-[8px] border border-[#e5e7eb] px-3 py-1.5 text-xs font-medium text-[#4a5565] hover:border-primary hover:text-primary"
            >
              <Pencil className="size-3.5" /> Edit Information
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <InfoTile label="Email">{t.email}</InfoTile>
            <InfoTile label="Phone">{t.phone || "Not provided"}</InfoTile>
            <InfoTile label="Program">{t.program}</InfoTile>
            <InfoTile label="Cohort">{t.cohort}</InfoTile>
            <InfoTile label="Mentor">{mentorName(t.mentorId)}</InfoTile>
            <InfoTile label="Sponsorship Type">{t.type}</InfoTile>
            <InfoTile label="Pledged">{usd(t.pledged)}</InfoTile>
            <InfoTile label="Received">
              <span className="text-[#00a63e]">{usd(t.received)}</span>
            </InfoTile>
            <InfoTile label="Start Date">{t.startDate}</InfoTile>
            <InfoTile label="Certifications">{t.certifications}</InfoTile>
            <InfoTile label="Internship">{t.internship}</InfoTile>
          </div>
          <Bar label="Learning Progress" value={t.progress} color="#0091ea" />

          <section aria-labelledby="sponsor-heading" className="rounded-[12px] border border-[#e5e7eb] p-4">
            <h3 id="sponsor-heading" className="text-sm font-semibold text-[#101828]">
              Sponsor
            </h3>
            <p className="mt-1 flex items-center gap-2 text-base font-bold text-[#101828]">
              <Building2 className="size-4 text-[#722fff]" /> {sponsorName(t.sponsorId)}
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
              <label className="flex flex-1 flex-col gap-1.5">
                <span className="text-sm leading-5 font-medium text-[#364153]">Reassign to</span>
                <SponsorSelect sponsors={sponsors} value={reassignTo} onChange={setReassignTo} />
              </label>
              <Btn className="flex items-center justify-center gap-2 px-4 py-2.5" disabled={reassignTo === t.sponsorId} onClick={() => onReassign(reassignTo)}>
                <ArrowRightLeft className="size-4" /> Reassign
              </Btn>
            </div>
            <h4 className="mt-5 text-xs font-semibold tracking-wide text-[#6a7282] uppercase">Sponsor History</h4>
            <ol className="mt-2 flex flex-col gap-2">
              {[...t.sponsorHistory].reverse().map((h, i) => (
                <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                  <span className="text-[#364153]">
                    {h.from ? (
                      <>
                        Moved from <strong className="font-medium">{sponsorName(h.from)}</strong> to <strong className="font-medium">{sponsorName(h.to)}</strong>
                      </>
                    ) : (
                      <>
                        Assigned to <strong className="font-medium">{sponsorName(h.to)}</strong>
                      </>
                    )}
                  </span>
                  <span className="text-xs text-[#99a1af]">
                    {when(h.at)} · {h.by}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )}
    </Panel>
  );
}

// ---- Status workflow ------------------------------------------------------------

const STEP_NOTE: Record<(typeof TALENT_STATUSES)[number], string> = {
  "In Progress": "Record added and being processed",
  "Pending Super Admin Approval": "Activated by an admin, awaiting a Super Admin",
  Activated: "Payment confirmed and approved by a Super Admin",
  Onboarded: "Student confirmed the invitation link",
  Completed: "Student completed the programme",
};

/** The five statuses in order, with who moved the student into each and when. */
function Workflow({ t }: { t: SponsoredTalent }) {
  const current = TALENT_STATUSES.indexOf(t.status);
  const stamps: (Stamp | undefined)[] = [
    t.addedBy,
    t.activatedBy,
    t.approval,
    t.onboardedAt ? { by: t.name, at: t.onboardedAt } : undefined,
    t.completedBy,
  ];
  return (
    <section aria-labelledby="workflow-heading" className="rounded-[12px] border border-[#e5e7eb] p-4">
      <h3 id="workflow-heading" className="text-sm font-semibold text-[#101828]">
        Status Workflow
      </h3>
      <ol aria-label="Status workflow" className="mt-3 flex flex-col">
        {TALENT_STATUSES.map((s, i) => {
          const done = i < current;
          const now = i === current;
          const st = stamps[i];
          return (
            <li key={s} aria-current={now ? "step" : undefined} className="relative flex gap-3 pb-4 last:pb-0">
              {i < TALENT_STATUSES.length - 1 && <span aria-hidden className={cn("absolute top-6 left-[11px] h-[calc(100%-24px)] w-0.5", done ? "bg-[#722fff]" : "bg-[#e5e7eb]")} />}
              <span
                aria-hidden
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-semibold",
                  done ? "border-[#722fff] bg-[#722fff] text-white" : now ? "border-[#722fff] bg-white text-[#722fff]" : "border-[#e5e7eb] bg-white text-[#99a1af]",
                )}
              >
                {done ? <Check className="size-3.5" /> : i + 1}
              </span>
              <span className="flex flex-col">
                <span className={cn("text-sm font-medium", done || now ? "text-[#101828]" : "text-[#99a1af]")}>
                  {s}
                  {now && <span className="sr-only"> (current)</span>}
                </span>
                <span className="text-xs text-[#6a7282]">{STEP_NOTE[s]}</span>
                {(done || now) && st && (
                  <span className="text-xs text-[#99a1af]">
                    {when(st.at)} · {st.by}
                  </span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const box = "rounded-[12px] border p-4";

/** What happens next for this student, with the one action that moves them on. */
function NextStep({
  t,
  isSuper,
  onActivate,
  onApprove,
  onSendBack,
  onResendInvite,
  onOnboard,
  onComplete,
}: {
  t: SponsoredTalent;
  isSuper: boolean;
  onActivate: () => void;
  onApprove: () => void;
  onSendBack: (reason: string) => void;
  onResendInvite: () => void;
  onOnboard: () => void;
  onComplete: () => void;
}) {
  const [paid, setPaid] = useState(false);
  const [sendingBack, setSendingBack] = useState(false);
  const [reason, setReason] = useState("");

  switch (t.status) {
    case "In Progress":
      return (
        <section aria-labelledby="next-heading" className={cn(box, "border-[#fee685] bg-[#fffbeb]")}>
          <h3 id="next-heading" className="flex items-center gap-2 text-sm font-semibold text-[#bb4d00]">
            <Clock className="size-4" /> In progress
          </h3>
          {t.sentBack && (
            <p className="mt-1 text-sm text-[#bb4d00]">
              Sent back by {t.sentBack.by} on {when(t.sentBack.at)}: “{t.sentBack.reason}”
            </p>
          )}
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#7b3306]">When the record is ready, activate it. It then waits for a Super Admin to confirm payment and approve.</p>
            <Btn className="flex shrink-0 items-center justify-center gap-2 px-4 py-2.5" onClick={onActivate}>
              <Power className="size-4" /> Activate
            </Btn>
          </div>
        </section>
      );
    case "Pending Super Admin Approval":
      return (
        <section aria-labelledby="next-heading" className={cn(box, "border-[#fccee8] bg-[#fdf2f8]")}>
          <h3 id="next-heading" className="flex items-center gap-2 text-sm font-semibold text-[#a2004c]">
            <Clock className="size-4" /> Pending Super Admin approval
          </h3>
          <p className="mt-1 text-sm text-[#a2004c]">
            {t.activatedBy ? `Activated by ${t.activatedBy.by} on ${when(t.activatedBy.at)}. ` : ""}Approving confirms the payment has been made, activates the student and emails
            them an invitation link.
          </p>
          {!isSuper ? (
            <p className="mt-3 text-xs font-medium text-[#a2004c]">Only a Super Admin can approve this record.</p>
          ) : sendingBack ? (
            <form
              className="mt-4 flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (reason.trim()) onSendBack(reason.trim());
              }}
            >
              <Field label="Reason for sending back *">
                <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Payment not received yet" />
              </Field>
              <div className="flex justify-end gap-2">
                <Btn variant="outline" onClick={() => setSendingBack(false)}>
                  Cancel
                </Btn>
                <Btn type="submit" disabled={!reason.trim()}>
                  Send back
                </Btn>
              </div>
            </form>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              <label className="flex items-center gap-2 text-sm text-[#364153]">
                <input type="checkbox" checked={paid} onChange={(e) => setPaid(e.target.checked)} className="size-4 accent-[#722fff]" />
                I&apos;ve confirmed the payment has been made
              </label>
              <div className="flex flex-wrap justify-end gap-2">
                <Btn variant="outline" className="flex items-center justify-center gap-2 px-4 py-2.5" onClick={() => setSendingBack(true)}>
                  <Undo2 className="size-4" /> Send back
                </Btn>
                <Btn className="flex items-center justify-center gap-2 px-4 py-2.5" disabled={!paid} onClick={onApprove}>
                  <ShieldCheck className="size-4" /> Approve
                </Btn>
              </div>
            </div>
          )}
        </section>
      );
    case "Activated":
      return (
        <section aria-labelledby="next-heading" className={cn(box, "border-[#c6d2ff] bg-[#eef2ff]")}>
          <h3 id="next-heading" className="flex items-center gap-2 text-sm font-semibold text-[#432dd7]">
            <Mail className="size-4" /> Waiting for the student to confirm
          </h3>
          <p className="mt-1 text-sm text-[#432dd7]">
            {t.invite ? `Invitation sent to ${t.invite.to} on ${when(t.invite.at)}. ` : ""}The status changes to Onboarded when the student confirms the link in the email.
          </p>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <Btn variant="outline" className="flex items-center gap-2 px-4 py-2.5" onClick={onResendInvite}>
              <Mail className="size-4" /> Resend invitation
            </Btn>
            <Btn variant="outline" className="px-4 py-2.5" onClick={onOnboard}>
              Simulate link confirmation
            </Btn>
          </div>
          <p className="mt-2 text-right text-xs text-[#6a7282]">Design preview: no email is sent; “Simulate” stands in for the student clicking the link.</p>
        </section>
      );
    case "Onboarded":
      return (
        <section aria-labelledby="next-heading" className={cn(box, "border-[#b9f8cf] bg-[#f0fdf4]")}>
          <h3 id="next-heading" className="flex items-center gap-2 text-sm font-semibold text-[#008236]">
            <Check className="size-4" /> Onboarded{t.onboardedAt ? ` on ${when(t.onboardedAt)}` : ""}
          </h3>
          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-[#016630]">The student is on their programme. Mark it completed when they finish.</p>
            <Btn className="flex shrink-0 items-center justify-center gap-2 px-4 py-2.5" onClick={onComplete}>
              <Award className="size-4" /> Mark programme completed
            </Btn>
          </div>
        </section>
      );
    case "Completed":
      return (
        <p className="flex items-center gap-2 rounded-[12px] border border-[#bedbff] bg-[#eff6ff] px-4 py-3 text-sm text-[#1447e6]">
          <Award className="size-4 shrink-0" /> Programme completed{t.completedBy ? `, marked by ${t.completedBy.by} on ${when(t.completedBy.at)}` : ""}
        </p>
      );
  }
}
