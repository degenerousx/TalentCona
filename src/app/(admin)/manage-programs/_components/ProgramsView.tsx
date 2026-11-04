"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle, ChevronDown, Circle, Edit, MoreVertical, Plus, Search, Settings, Trash2, Users } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Pill } from "@/components/ui/Pill";
import { describeError, EmptyState, LoadingState, QueryState } from "@/components/ui/States";
import { Tabs, TabPanel, type TabItem } from "@/components/ui/Tabs";
import { cn } from "@/lib/cn";
import {
  createSchool,
  deleteProgram,
  deleteSchool,
  setSchoolActive,
  updateSchool,
  usePrograms,
  useProgramsMutation,
  useSchools,
} from "./api";
import { programStatusTone, type Program, type School } from "./data";
import { FormError } from "./FormFields";
import { ConfirmDeleteModal, SchoolModal } from "./ProgramModals";

type TabId = "schools" | "programs";

/** Figma "Dropdown": gray-300 border, 10px radius, chevron on the right. */
function FilterSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  /** Plain strings, or value/label pairs when the value is an id. */
  options: Array<string | { value: string; label: string }>;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[41px] w-full appearance-none rounded-[10px] border border-gray-300 bg-white pr-10 pl-3 text-base leading-5 text-slate-500"
      >
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o}>{o}</option>
          ) : (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ),
        )}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-slate-900"
      />
    </div>
  );
}

function SectionHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-lg leading-7 font-semibold text-heading">{title}</h2>
      <p className="text-sm leading-5 text-slate-900">{description}</p>
    </div>
  );
}

/** "⋮" menu on each school card. */
function SchoolMenu({
  school,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  school: School;
  onEdit: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2 px-3 py-2 text-left text-sm leading-5 hover:bg-gray-50";
  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${school.name}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="grid size-8 place-items-center rounded-lg text-slate-900 hover:bg-gray-100"
      >
        <MoreVertical aria-hidden className="size-5" />
      </button>
      {open && (
        <div role="menu" className="absolute top-9 right-0 z-10 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg">
          <button role="menuitem" type="button" className={cn(item, "text-gray-700")} onClick={() => (setOpen(false), onEdit())}>
            <Edit aria-hidden className="size-4" /> Edit School
          </button>
          <button
            role="menuitem"
            type="button"
            className={cn(item, "text-gray-700")}
            onClick={() => (setOpen(false), onToggleStatus())}
          >
            {school.status === "Active" ? (
              <>
                <Circle aria-hidden className="size-4" /> Deactivate School
              </>
            ) : (
              <>
                <CheckCircle aria-hidden className="size-4" /> Activate School
              </>
            )}
          </button>
          <button role="menuitem" type="button" className={cn(item, "text-danger")} onClick={() => (setOpen(false), onDelete())}>
            <Trash2 aria-hidden className="size-4" /> Delete School
          </button>
        </div>
      )}
    </div>
  );
}

// The card has no overflow-hidden: it would clip the ⋮ menu. The accent bar
// rounds its own left corners instead.
function SchoolCard({
  school,
  onEdit,
  onToggleStatus,
  onDelete,
}: {
  school: School;
  onEdit: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
}) {
  const active = school.status === "Active";
  return (
    <li className="relative flex items-start gap-4 rounded-xl border border-gray-200 bg-white p-5 pl-6">
      <span aria-hidden className="absolute inset-y-0 left-0 w-1 rounded-l-xl bg-primary" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="flex flex-wrap items-center gap-2">
          <span className="text-base leading-6 font-bold text-gray-900">{school.name}</span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs leading-4 font-medium",
              active ? "bg-green-50 text-green-700" : "bg-gray-100 text-gray-500",
            )}
          >
            {active ? <CheckCircle aria-hidden className="size-3" /> : <Circle aria-hidden className="size-3" />}
            {school.status}
          </span>
        </p>
        <p className="text-sm leading-5 text-slate-700">{school.description}</p>
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs leading-4 text-slate-700">
          <span className="flex items-center gap-1">
            <BookOpen aria-hidden className="size-3.5" />
            <strong className="font-semibold text-gray-700">{school.programs}</strong> programs
          </span>
          <span className="flex items-center gap-1">
            <Users aria-hidden className="size-3.5" />
            <strong className="font-semibold text-gray-700">{school.students}</strong> students
          </span>
          <span className="text-slate-500">Created {school.created}</span>
        </p>
      </div>
      <SchoolMenu school={school} onEdit={onEdit} onToggleStatus={onToggleStatus} onDelete={onDelete} />
    </li>
  );
}

/** "Previous · Page 2 of 3 · Next" under the programs table. */
function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Programs pages" className="flex items-center justify-end gap-3 border-t border-gray-200 px-6 py-4">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        Previous
      </Button>
      <span className="text-sm leading-5 text-slate-700">
        Page {page} of {totalPages}
      </span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next
      </Button>
    </nav>
  );
}

export function ProgramsView() {
  const [tab, setTab] = useState<TabId>("schools");
  const [schoolType, setSchoolType] = useState("For Individuals");
  const [schoolStatus, setSchoolStatus] = useState("All");
  /** School id, or "" for all schools. */
  const [schoolFilter, setSchoolFilter] = useState("");
  const [page, setPage] = useState(1);
  const [editingSchool, setEditingSchool] = useState<School | "new" | null>(null);
  const [deleting, setDeleting] = useState<{ kind: "school"; item: School } | { kind: "program"; item: Program } | null>(
    null,
  );

  const schoolsQuery = useSchools();
  const programsQuery = usePrograms({ schoolId: schoolFilter || undefined, page });
  const schools = schoolsQuery.data ?? [];

  const create = useProgramsMutation(createSchool);
  const update = useProgramsMutation(updateSchool);
  const toggle = useProgramsMutation(setSchoolActive);
  const removeSchool = useProgramsMutation(deleteSchool);
  const removeProgram = useProgramsMutation(deleteProgram);

  const tabs: TabItem<TabId>[] = [
    { id: "schools", label: "Schools", count: schoolsQuery.data?.length },
    { id: "programs", label: "Programs", count: programsQuery.data?.total },
  ];

  const columns: Column<Program>[] = [
    {
      key: "program",
      header: "Program",
      rowHeader: true,
      className: "min-w-[260px]",
      render: (p) => (
        <div className="flex flex-col gap-1">
          <Link href={`/manage-programs/${p.id}`} className="font-normal text-primary hover:underline">
            {p.name}
          </Link>
          <span className="max-w-[240px] text-sm leading-5 font-normal text-slate-900">{p.description}</span>
        </div>
      ),
    },
    { key: "duration", header: "Duration", className: "text-slate-500", render: (p) => p.duration },
    { key: "modules", header: "Modules", render: (p) => String(p.modules) },
    { key: "students", header: "Students", render: (p) => String(p.students) },
    {
      key: "status",
      header: "Status",
      render: (p) => <Pill tone={programStatusTone[p.status]}>{p.status}</Pill>,
    },
    {
      key: "actions",
      header: "Actions",
      render: (p) => (
        <div className="flex items-center gap-2">
          <Link
            href={`/manage-programs/${p.id}`}
            aria-label={`Configure ${p.name}`}
            title="Configure"
            className="grid size-8 place-items-center rounded-lg text-primary hover:bg-primary-soft"
          >
            <Settings aria-hidden className="size-[18px]" />
          </Link>
          <Link
            href={`/manage-programs/${p.id}/edit`}
            aria-label={`Edit ${p.name}`}
            title="Edit"
            className="grid size-8 place-items-center rounded-lg text-blue-600 hover:bg-blue-50"
          >
            <Edit aria-hidden className="size-[18px]" />
          </Link>
          {/* The API only deletes drafts; published or archived programs stay. */}
          <button
            type="button"
            aria-label={`Delete ${p.name}`}
            title={p.status === "Draft" ? "Delete" : "Only draft programs can be deleted"}
            disabled={p.status !== "Draft"}
            onClick={() => setDeleting({ kind: "program", item: p })}
            className="grid size-8 place-items-center rounded-lg text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
          >
            <Trash2 aria-hidden className="size-[18px]" />
          </button>
        </div>
      ),
    },
  ];

  return (
    // overflow-x-clip, not overflow-hidden: the programs table still cannot
    // widen the card, but the ⋮ menu on the last school card can hang below it.
    <Card className="overflow-x-clip" flat>
      <Tabs idBase="manage-programs" label="Manage programs" tabs={tabs} value={tab} onChange={setTab} weight="regular" />

      {tab === "schools" ? (
        <TabPanel idBase="manage-programs" id="schools">
          <div className="flex flex-wrap items-center justify-between gap-5 border-b border-gray-200 px-6 py-5">
            <SectionHeading title="All Schools" description="Schools group programs by academic discipline." />
            <div className="flex flex-wrap items-center gap-3">
              <FilterSelect
                label="Filter schools by type"
                value={schoolType}
                onChange={setSchoolType}
                options={["For Individuals", "For Business(es)"]}
                className="w-[190px]"
              />
              <FilterSelect
                label="Filter schools by status"
                value={schoolStatus}
                onChange={setSchoolStatus}
                options={["All", "Active", "Inactive"]}
                className="w-[106px]"
              />
              <Button
                size="md"
                icon={<Plus aria-hidden className="size-5" />}
                className="font-semibold"
                onClick={() => setEditingSchool("new")}
              >
                Create School
              </Button>
            </div>
          </div>
          <div className="flex flex-col gap-3 p-5">
            {toggle.error && (
              <FormError message={`Couldn't change the school's status: ${describeError(toggle.error).message}`} />
            )}
            <QueryState query={schoolsQuery} loading={<LoadingState rows={4} />} errorTitle="Couldn't load schools">
              {(all) => {
                const visible = all.filter(
                  (s) => s.type === schoolType && (schoolStatus === "All" || s.status === schoolStatus),
                );
                if (visible.length) {
                  return (
                    <ul className="flex flex-col gap-3">
                      {visible.map((s) => (
                        <SchoolCard
                          key={s.id}
                          school={s}
                          onEdit={() => setEditingSchool(s)}
                          onToggleStatus={() => toggle.mutate({ id: s.id, active: s.status !== "Active" })}
                          onDelete={() => setDeleting({ kind: "school", item: s })}
                        />
                      ))}
                    </ul>
                  );
                }
                return all.length ? (
                  <EmptyState icon={Search} title="No schools match these filters" description="Try another type or status." />
                ) : (
                  <EmptyState title="No schools yet" description="Create a school to group programs by discipline." />
                );
              }}
            </QueryState>
          </div>
        </TabPanel>
      ) : (
        <TabPanel idBase="manage-programs" id="programs">
          <div className="flex flex-wrap items-center justify-between gap-5 px-6 py-5">
            <SectionHeading
              title="All Programs"
              description="Create and manage educational programs with modules, assessments, and grading"
            />
            <div className="flex flex-wrap items-center gap-3">
              <FilterSelect
                label="Filter programs by school"
                value={schoolFilter}
                onChange={(id) => {
                  setSchoolFilter(id);
                  setPage(1);
                }}
                options={[{ value: "", label: "All Schools" }, ...schools.map((s) => ({ value: s.id, label: s.name }))]}
                className="min-w-[180px]"
              />
              <ButtonLink
                href="/manage-programs/new"
                size="md"
                icon={<Plus aria-hidden className="size-5" />}
                className="font-semibold"
              >
                Create Program
              </ButtonLink>
            </div>
          </div>
          <QueryState
            query={programsQuery}
            isEmpty={(d) => d.items.length === 0}
            errorTitle="Couldn't load programs"
            empty={
              <div className="px-5 pb-5">
                {schoolFilter ? (
                  <EmptyState icon={Search} title="No programs in this school yet" />
                ) : (
                  <EmptyState title="No programs yet" description="Create a program to get started." />
                )}
              </div>
            }
          >
            {(data) => (
              <>
                <div className="[&>div]:rounded-none [&>div]:border-x-0 [&>div]:border-b-0">
                  <DataTable caption="All programs" columns={columns} rows={data.items} rowKey={(p) => p.id} />
                </div>
                <Pager page={page} totalPages={data.totalPages} onChange={setPage} />
              </>
            )}
          </QueryState>
        </TabPanel>
      )}

      {editingSchool && (
        <SchoolModal
          initial={editingSchool === "new" ? undefined : editingSchool}
          onClose={() => setEditingSchool(null)}
          onSave={async (s) => {
            if (editingSchool === "new") await create.mutateAsync(s);
            else await update.mutateAsync({ id: editingSchool.id, ...s });
            // Switch to the saved school's type, so it's visible after saving.
            setSchoolType(s.type);
            setEditingSchool(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmDeleteModal
          name={deleting.item.name}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            if (deleting.kind === "school") await removeSchool.mutateAsync(deleting.item.id);
            else await removeProgram.mutateAsync(deleting.item.id);
            setDeleting(null);
          }}
        />
      )}
    </Card>
  );
}
