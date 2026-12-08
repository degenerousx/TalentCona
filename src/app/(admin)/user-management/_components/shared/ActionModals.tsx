"use client";

import { useId, useState } from "react";
import { flushSync } from "react-dom";
import { ChevronDown, Search } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, FormError, Input, Textarea, fieldClasses, labelClasses } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { describeError } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import {
  updateEnrollmentAssignment,
  useAssignmentOptions,
  useEnrollmentAssignment,
  useUserMutation,
  type Assignee,
} from "../api";

/** Pop-ups for the student and mentor header actions, built on the shared Modal, Button and fields. */

type SaveProps = { pending?: boolean; error?: string | null };

/** Cancel + the dialog's submit button, for the Modal footer. */
function Footer({ formId, confirm, danger, disabled, pending, onCancel }: { formId: string; confirm: string; danger?: boolean; disabled?: boolean; pending?: boolean; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-3">
      <Button variant="secondary" size="md" onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" form={formId} variant={danger ? "danger" : "primary"} size="md" disabled={disabled} loading={pending} loadingText="Saving…">
        {confirm}
      </Button>
    </div>
  );
}

export function SuspendModal({ name, pending, error, onClose, onConfirm }: SaveProps & { name: string; onClose: () => void; onConfirm: (reason: string) => void }) {
  const formId = useId();
  const [reason, setReason] = useState("");
  return (
    <Modal open size="sm" title="Suspend User" titleClassName="text-lg leading-7 text-gray-900" onClose={onClose}
      footer={<Footer formId={formId} confirm="Suspend" danger pending={pending} onCancel={onClose} />}>
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (reason.trim()) onConfirm(reason.trim());
          else {
            // Whitespace only: clear it so the browser's required check kicks in.
            flushSync(() => setReason(""));
            form.reportValidity();
          }
        }}
      >
        <p className="text-sm leading-5 text-slate-700">Are you sure you want to suspend {name}? They will lose access to the platform.</p>
        <Field label="Reason">
          {(id) => (
            <Textarea id={id} autoFocus required maxLength={2000} placeholder="Why is this account being suspended?" value={reason} onChange={(e) => setReason(e.target.value)} />
          )}
        </Field>
      </form>
      <FormError message={error} />
    </Modal>
  );
}

export function NotifyModal({ pending, error, onClose, onSend }: SaveProps & { onClose: () => void; onSend: (subject: string, message: string) => void }) {
  const formId = useId();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  return (
    <Modal open size="sm" title="Send Notification" titleClassName="text-lg leading-7 text-gray-900" onClose={onClose}
      footer={<Footer formId={formId} confirm="Send" pending={pending} onCancel={onClose} />}>
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          if (subject.trim() && message.trim()) onSend(subject.trim(), message.trim());
          else {
            // Whitespace only: clear it so the browser's required check kicks in.
            flushSync(() => {
              setSubject((v) => v.trim());
              setMessage((v) => v.trim());
            });
            form.reportValidity();
          }
        }}
      >
        <Field label="Subject">
          {(id) => <Input id={id} autoFocus required maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />}
        </Field>
        <Field label="Message">
          {(id) => <Textarea id={id} required maxLength={5000} value={message} onChange={(e) => setMessage(e.target.value)} />}
        </Field>
      </form>
      <FormError message={error} />
    </Modal>
  );
}

export type Option = { value: string; label: string };

type SelectProps = {
  label: string;
  placeholder: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
  open: boolean;
  onToggle: () => void;
  searchPlaceholder?: string;
  disabled?: boolean;
};

/** A dropdown with an optional search box, styled like the portal's fields. */
function Select({ label, placeholder, options, value, onChange, open, onToggle, searchPlaceholder, disabled }: SelectProps) {
  const id = useId();
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const visible = q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  const current = options.find((o) => o.value === value);

  return (
    <div className="flex flex-col gap-1.5" data-select>
      <span id={`${id}-label`} className={labelClasses}>
        {label}
      </span>
      <div className="relative">
        <button
          type="button"
          className={cn(fieldClasses, "flex h-[42px] items-center justify-between gap-2 text-left")}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby={`${id}-label ${id}-value`}
          disabled={disabled}
          onClick={() => {
            // Each opening starts with an empty search.
            if (!open) setSearch("");
            onToggle();
          }}
        >
          <span id={`${id}-value`} className={cn("truncate", !current && "text-slate-400")}>
            {current?.label || placeholder}
          </span>
          <ChevronDown aria-hidden className="size-4 shrink-0 text-slate-500" />
        </button>
        {open && (
          <div
            className="absolute inset-x-0 top-full z-10 mt-1 flex max-h-64 flex-col overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                onToggle();
              }
            }}
          >
            {searchPlaceholder && (
              <label className="flex items-center gap-2 border-b border-gray-200 px-3">
                <Search aria-hidden className="size-4 text-slate-400" />
                <input
                  type="text"
                  className="h-10 flex-1 text-sm outline-none"
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder.replace("...", "")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  autoFocus
                />
              </label>
            )}
            <ul className="overflow-y-auto py-1" role="listbox" aria-labelledby={`${id}-label`}>
              {visible.map((o) => (
                <li key={o.value} role="option" aria-selected={o.value === value}>
                  <button
                    type="button"
                    className={cn("w-full px-3 py-2 text-left text-sm text-heading hover:bg-gray-50", o.value === value && "bg-primary-soft font-medium")}
                    onClick={() => {
                      onChange(o.value);
                      onToggle();
                    }}
                  >
                    {o.label}
                  </button>
                </li>
              ))}
              {visible.length === 0 && <li className="px-3 py-2 text-sm text-slate-500">No matches</li>}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Picks a student enrollment's Instructor (mentor) and Program Advisor from
 * the backend's options for that enrollment, starting from who is assigned now.
 */
export function AssignMentorModal({
  studentId,
  enrollments,
  initialEnrollment,
  onClose,
  onSaved,
}: {
  studentId: string;
  enrollments: Option[];
  initialEnrollment: string;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const formId = useId();
  const [enrollmentId, setEnrollmentId] = useState(initialEnrollment);
  const current = useEnrollmentAssignment(studentId, enrollmentId || null);
  const options = useAssignmentOptions(studentId, enrollmentId || null);
  const save = useUserMutation(updateEnrollmentAssignment);
  // Choices made in this dialog, per enrollment; unset means "keep who is assigned now".
  const [picked, setPicked] = useState<Record<string, { mentor?: string; advisor?: string }>>({});
  const [open, setOpen] = useState<"program" | "instructor" | "advisor" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const toggle = (k: NonNullable<typeof open>) => () => setOpen((o) => (o === k ? null : k));

  const mine = picked[enrollmentId] ?? {};
  const mentorId = mine.mentor ?? current.data?.mentor?.id ?? "";
  const advisorId = mine.advisor ?? current.data?.advisor?.id ?? "";
  const pick = (patch: { mentor?: string; advisor?: string }) => setPicked((p) => ({ ...p, [enrollmentId]: { ...mine, ...patch } }));

  // The current mentor / advisor stay pickable even if the options list leaves them out.
  const withCurrent = (list: Assignee[] | undefined, extra: Assignee | null | undefined): Option[] => {
    const all = [...(list ?? [])];
    if (extra && !all.some((a) => a.id === extra.id)) all.unshift(extra);
    return all.map((a) => ({ value: a.id, label: a.label }));
  };
  const mentorOptions = withCurrent(options.data?.mentors, current.data?.mentor);
  const advisorOptions = withCurrent(options.data?.advisors, current.data?.advisor);
  const loading = !!enrollmentId && (current.isPending || options.isPending);
  const loadError = current.error ?? options.error;
  const changed = !!(mine.mentor || mine.advisor);
  const program = enrollments.find((e) => e.value === enrollmentId)?.label ?? "";
  const nameOf = (list: Option[], id: string) => list.find((o) => o.value === id)?.label.replace(/ \(.*\)$/, "");

  const assigned = [
    mentorId && { name: nameOf(mentorOptions, mentorId), role: "Instructor" },
    advisorId && { name: nameOf(advisorOptions, advisorId), role: "Program Advisor" },
  ].filter(Boolean) as { name: string; role: string }[];

  return (
    <Modal
      open
      size="sm"
      title="Assign Mentor"
      titleClassName="text-lg leading-7 text-gray-900"
      onClose={onClose}
      footer={<Footer formId={formId} confirm="Save" disabled={!enrollmentId || !changed} pending={save.isPending} onCancel={onClose} />}
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onMouseDown={(e) => {
          if (open && !(e.target as HTMLElement).closest("[data-select]")) setOpen(null);
        }}
        onSubmit={async (e) => {
          e.preventDefault();
          setError(null);
          try {
            await save.mutateAsync({ studentId, enrollmentId, mentorId: mine.mentor ?? null, advisorId: mine.advisor ?? null });
            onSaved(`Mentor assignment for ${program} saved.`);
          } catch (err) {
            setError(describeError(err).message);
          }
        }}
      >
        <Select label="Program" placeholder="Select program" options={enrollments} value={enrollmentId} onChange={setEnrollmentId}
          open={open === "program"} onToggle={toggle("program")} />
        <Select
          label="Instructor"
          placeholder={loading ? "Loading…" : mentorOptions.length ? "Select instructor" : "No instructors available"}
          options={mentorOptions}
          value={mentorId}
          onChange={(v) => pick({ mentor: v })}
          open={open === "instructor"}
          onToggle={toggle("instructor")}
          searchPlaceholder="Search program instructors..."
          disabled={loading || !mentorOptions.length}
        />
        <Select
          label="Program Advisor"
          placeholder={loading ? "Loading…" : advisorOptions.length ? "Select program advisor" : "No advisors available"}
          options={advisorOptions}
          value={advisorId}
          onChange={(v) => pick({ advisor: v })}
          open={open === "advisor"}
          onToggle={toggle("advisor")}
          searchPlaceholder="Search program advisors..."
          disabled={loading || !advisorOptions.length}
        />

        {loadError && <FormError message={`Couldn't load the mentors for this program: ${describeError(loadError).message}`} />}

        {assigned.length > 0 && (
          <div className="rounded-lg bg-gray-50 px-4 py-3">
            <h4 className="mb-2 text-sm leading-5 font-medium text-gray-700">Assign Mentor(s):</h4>
            <ul className="flex flex-col gap-1.5">
              {assigned.map((a) => (
                <li key={a.role} className="flex flex-col text-sm leading-5">
                  <span className="font-medium text-heading">{a.name}</span>
                  <span className="text-slate-500">
                    {program} - <strong className="font-medium">{a.role}</strong>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>
      <FormError message={error} />
    </Modal>
  );
}
