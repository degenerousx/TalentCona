"use client";

import { useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { describeError } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { useProgramOptions } from "./api";
import type { AdminDraft, PrivilegeOption, TeamMember } from "./data";
import { FormError, SecondaryButton, useSaving } from "./Dialogs";

const input = "h-[42px] w-full rounded-lg border border-gray-300 px-3 text-sm text-heading outline-none focus:border-primary";
const label = "text-sm leading-5 text-ink";

/**
 * Invite a new admin, or change an existing admin's access. The design has a
 * single "Role"; the backend grants individual privileges, so the form lists
 * the privilege catalog grouped as the backend groups it (team decision).
 */
export function AdminDialog({
  member,
  catalog,
  canGrant,
  canPickPrograms,
  onClose,
  onSave,
  footerExtra,
}: {
  /** Absent for a new invite. */
  member?: TeamMember;
  catalog: PrivilegeOption[];
  /** Whether the signed-in admin may grant or remove this privilege. */
  canGrant: (privilege: string) => boolean;
  /** The program list needs MANAGE_PROGRAMS; without it, current programs are kept as they are. */
  canPickPrograms: boolean;
  onClose: () => void;
  /** May be async; a rejection keeps the dialog open with the error. */
  onSave: (draft: AdminDraft) => unknown;
  /** Extra section under the form (edit only: reset MFA). */
  footerExtra?: React.ReactNode;
}) {
  const editing = !!member;
  const [privileges, setPrivileges] = useState<string[]>(member?.privileges ?? []);
  const [advisor, setAdvisor] = useState<"" | "yes" | "no">(member ? (member.isProgramAdvisor ? "yes" : "no") : "");
  const [programIds, setProgramIds] = useState<string[]>(member?.programs.map((p) => p.id) ?? []);
  const [formError, setFormError] = useState<string | null>(null);
  const { pending, error, save } = useSaving(onSave);

  const groups = Map.groupBy(catalog, (p) => p.group);

  const toggle = (id: string) =>
    setPrivileges((current) => (current.includes(id) ? current.filter((p) => p !== id) : [...current, id]));
  const someLocked = catalog.some((p) => !canGrant(p.id));

  return (
    <Modal
      open
      size="md"
      title={editing ? "Edit Admin" : "Create New Admin"}
      titleClassName="text-xl leading-7 font-semibold text-heading"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <SecondaryButton onClick={onClose}>Cancel</SecondaryButton>
          <button
            type="submit"
            form="admin-form"
            disabled={pending}
            className="h-11 rounded-lg bg-primary px-6 text-sm leading-5 font-semibold text-white hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? (editing ? "Saving…" : "Sending invite…") : editing ? "Save" : "Send Invite"}
          </button>
        </div>
      }
    >
      <form
        id="admin-form"
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const name = editing ? member.name : String(form.get("name") ?? "").trim();
          const email = editing ? member.email : String(form.get("email") ?? "").trim();
          const problem =
            !name ? "Enter the admin's name."
            : !/^\S+@\S+\.\S+$/.test(email) ? "Enter a valid work email."
            : privileges.length === 0 ? "Choose at least one privilege."
            : !advisor ? "Choose whether this admin is a program advisor."
            : advisor === "yes" && programIds.length === 0
              ? canPickPrograms
                ? "Select at least one program for this advisor."
                : "Only an admin with Program management access can assign programs."
            : null;
          setFormError(problem);
          if (!problem) void save({ name, email, privileges, isProgramAdvisor: advisor === "yes", programIds });
        }}
      >
        <FormError message={formError ?? error} />

        <div className="grid gap-2">
          <label htmlFor="admin-name" className={label}>Name</label>
          <input id="admin-name" name="name" className={cn(input, editing && "bg-gray-50 text-muted-foreground")}
            defaultValue={member?.name} placeholder="John Smith" readOnly={editing} autoComplete="off" />
        </div>
        <div className="grid gap-2">
          <label htmlFor="admin-email" className={label}>Work Email</label>
          <input id="admin-email" name="email" type="email" className={cn(input, editing && "bg-gray-50 text-muted-foreground")}
            defaultValue={member?.email} placeholder="john.smith@talentcona.com" readOnly={editing} autoComplete="off" />
          {editing && <p className="text-xs text-muted-foreground">Name and email can&apos;t be changed after the invite.</p>}
        </div>

        <fieldset className="grid gap-3">
          <legend className={cn(label, "mb-2")}>
            Privileges <span className="text-muted-foreground">({privileges.length} selected)</span>
          </legend>
          {someLocked && (
            <p className="-mt-1 text-xs leading-4 text-muted-foreground">
              You can only grant privileges you hold yourself, and only a super admin can grant Admin management.
            </p>
          )}
          {[...groups].map(([group, options]) => (
            <div key={group} className="rounded-lg border border-gray-200 p-3">
              <p className="mb-2 text-xs font-medium tracking-wide text-gray-500 uppercase">{group}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {options.map((p) => {
                  const locked = !canGrant(p.id);
                  return (
                    <label key={p.id} className={cn("flex items-start gap-2 rounded-md p-1.5",
                      locked ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-slate-50")}>
                      <input type="checkbox" checked={privileges.includes(p.id)} disabled={locked} onChange={() => toggle(p.id)}
                        className="mt-0.5 size-4 shrink-0 accent-primary" />
                      <span>
                        <span className="block text-sm leading-5 text-heading">{p.label}</span>
                        {p.description && <span className="block text-xs leading-4 text-muted-foreground">{p.description}</span>}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </fieldset>

        <div className="grid gap-2">
          <label htmlFor="admin-advisor" className={label}>Admin would be a program advisor?</label>
          <div className="relative">
            <select id="admin-advisor" value={advisor} onChange={(e) => setAdvisor(e.target.value as typeof advisor)}
              className={cn(input, "appearance-none pr-10", !advisor && "text-muted-foreground")}>
              <option value="" disabled>Select an option</option>
              <option value="yes" disabled={!canPickPrograms && !member?.isProgramAdvisor}>Yes</option>
              <option value="no">No</option>
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-heading" />
          </div>
        </div>

        {advisor === "yes" && canPickPrograms && <ProgramPicker selected={programIds} onChange={setProgramIds} />}
        {!canPickPrograms && (
          <div className="grid gap-1 rounded-lg bg-slate-50 p-3 text-sm leading-5">
            {advisor === "yes" && (
              <p className="text-heading">
                Programs: {member?.programs.map((p) => p.title || "Untitled program").join(", ") || "none"}
              </p>
            )}
            <p className="text-muted-foreground">
              Assigning programs needs Program management access. Ask an admin who has it, or a super admin.
            </p>
          </div>
        )}

        {footerExtra}
      </form>
    </Modal>
  );
}

function ProgramPicker({ selected, onChange }: { selected: string[]; onChange: (ids: string[]) => void }) {
  const programs = useProgramOptions(true);
  const [search, setSearch] = useState("");
  const q = search.trim().toLowerCase();
  const shown = (programs.data ?? []).filter((p) => `${p.title} ${p.school ?? ""}`.toLowerCase().includes(q));

  const toggle = (id: string) =>
    onChange(selected.includes(id) ? selected.filter((p) => p !== id) : [...selected, id]);

  return (
    <div className="grid gap-2" role="group" aria-labelledby="programs-label">
      <p id="programs-label" className={label}>
        Select Program(s) <span className="text-muted-foreground">({selected.length} selected)</span>
      </p>
      <div className="space-y-3 rounded-lg border border-gray-200 p-2.5">
        <div className="relative">
          <Search aria-hidden className="absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground" />
          <input aria-label="Search programs" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Programs..." className={cn(input, "pl-10")} />
        </div>
        {programs.isPending ? (
          <p role="status" className="py-5 text-center text-sm text-muted-foreground">Loading programs…</p>
        ) : programs.isError ? (
          <p role="alert" className="py-5 text-center text-sm text-danger">
            {describeError(programs.error).message}{" "}
            <button type="button" className="underline" onClick={() => programs.refetch()}>Try again</button>
          </p>
        ) : (
          <div className="grid max-h-[280px] gap-3 overflow-y-auto p-0.5 sm:grid-cols-2">
            {shown.map((p) => {
              const on = selected.includes(p.id);
              return (
                <button type="button" role="checkbox" aria-checked={on} key={p.id} onClick={() => toggle(p.id)}
                  className={cn("flex w-full items-start gap-2 rounded-lg border-2 p-4 text-left transition-colors",
                    on ? "border-accent bg-primary-soft/60" : "border-gray-200 hover:bg-slate-50")}>
                  <span aria-hidden className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded border-2",
                    on ? "border-primary text-primary" : "border-heading")}>
                    {on && <Check className="size-3.5" strokeWidth={3} />}
                  </span>
                  <span>
                    <span className="block text-base font-semibold text-heading">{p.title}</span>
                    {p.school && <span className="block text-sm text-slate-600">{p.school}</span>}
                  </span>
                </button>
              );
            })}
            {shown.length === 0 && (
              <p className="py-5 text-center text-sm text-muted-foreground sm:col-span-2">No programs found</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
