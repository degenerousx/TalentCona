"use client";

import { useState } from "react";
import Link from "next/link";
import { Archive, Edit, ImageIcon, Plus, Send, Trash2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Pill } from "@/components/ui/Pill";
import { describeError, EmptyState } from "@/components/ui/States";
import { Tabs, TabPanel, type TabItem } from "@/components/ui/Tabs";
import {
  archiveProgram,
  deleteCriterion,
  deleteModule,
  publishBlockedReasons,
  publishProgram,
  publishedLessonCount,
  saveCriterion,
  saveModule,
  useProgramsMutation,
  type RubricScope,
} from "./api";
import { programStatusTone, type ProgramDetail, type ProgramModule, type RubricCriterion } from "./data";
import { IconButton } from "./FormFields";
import { ModuleCard } from "./ModuleCard";
import { ConfirmDeleteModal, CriterionModal, ModuleModal, RubricSummary } from "./ProgramModals";

type TabId = "modules" | "mini-rubric" | "final-rubric";

const tabs: TabItem<TabId>[] = [
  { id: "modules", label: "Modules & Content" },
  { id: "mini-rubric", label: "Mini Project Grading Rubrics" },
  { id: "final-rubric", label: "Final Project Grading Rubrics" },
];

function PanelHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg leading-7 font-semibold text-heading">{title}</h3>
        <p className="text-sm leading-5 text-slate-900">{description}</p>
      </div>
      {action}
    </div>
  );
}

/** Weighted criteria list used by both rubric tabs (Figma 293:21829 / 293:26066). */
function Rubric({
  programId,
  scope,
  criteria,
}: {
  programId: string;
  scope: RubricScope;
  criteria: RubricCriterion[];
}) {
  const [editing, setEditing] = useState<RubricCriterion | "new" | null>(null);
  const [deleting, setDeleting] = useState<RubricCriterion | null>(null);
  const save = useProgramsMutation(saveCriterion);
  const remove = useProgramsMutation(deleteCriterion);
  const total = criteria.reduce((sum, c) => sum + c.weight, 0);
  const current = editing === "new" ? undefined : (editing ?? undefined);

  return (
    <div className="flex flex-col gap-5">
      <PanelHeading
        title="Grading Rubrics"
        description="Define evaluation criteria for project assessments"
        action={
          <Button
            variant="accent"
            size="md"
            icon={<Plus aria-hidden className="size-5" />}
            onClick={() => setEditing("new")}
          >
            Add Criterion
          </Button>
        }
      />

      <RubricSummary total={total} />

      {criteria.length === 0 && (
        <EmptyState title="No criteria yet" description="Publishing needs at least one criterion in this rubric." />
      )}
      <ul className="flex flex-col gap-3">
        {criteria.map((c) => (
          <li
            key={c.id}
            className="flex items-start justify-between gap-4 rounded-lg border border-gray-200 bg-white p-4"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="flex flex-wrap items-center gap-2">
                <span className="text-sm leading-5 font-semibold text-gray-900">{c.name}</span>
                <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs leading-4 text-purple-700">
                  {c.weight}% weight
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs leading-4 text-gray-700">
                  Max Score: {c.maxScore}
                </span>
              </p>
              <p className="text-xs leading-4 text-gray-600">{c.description}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <IconButton label={`Edit ${c.name}`} size="md" onClick={() => setEditing(c)}>
                <Edit aria-hidden className="size-4" />
              </IconButton>
              <IconButton label={`Delete ${c.name}`} size="md" tone="red" onClick={() => setDeleting(c)}>
                <Trash2 aria-hidden className="size-4" />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>

      {editing && (
        <CriterionModal
          initial={current}
          otherWeight={total - (current?.weight ?? 0)}
          onClose={() => setEditing(null)}
          onSave={async (c) => {
            await save.mutateAsync({ programId, scope, c, id: current?.id, nextOrder: criteria.length + 1 });
            setEditing(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmDeleteModal
          name={deleting.name}
          onClose={() => setDeleting(null)}
          onConfirm={async () => {
            await remove.mutateAsync({ programId, id: deleting.id });
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

/**
 * Status, Edit, Archive and Publish in the header. Not in the Figma: publishing
 * moved here from the create wizard, which can't publish a program that has no
 * modules or rubrics yet. A blocked publish lists the backend's reasons.
 */
function PublishActions({ program }: { program: ProgramDetail }) {
  const publish = useProgramsMutation(publishProgram);
  const archive = useProgramsMutation(archiveProgram);
  const error = publish.error ?? archive.error;
  const reasons = publishBlockedReasons(publish.error);
  // Team lead, 2026-12-04: no publishing without a lesson students can open
  // (the backend allows it; backend question 62).
  const noLessons = publishedLessonCount(program) === 0;
  const noLessonsText = "Add at least one lesson to a published module before publishing.";

  return (
    <div className="flex flex-col items-end gap-3">
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Pill tone={programStatusTone[program.status]} size="sm">
          {program.status}
        </Pill>
        <ButtonLink
          href={`/manage-programs/${program.id}/edit`}
          variant="outline"
          size="sm"
          icon={<Edit aria-hidden className="size-4" />}
        >
          Edit Details
        </ButtonLink>
        {program.status !== "Archived" && (
          <Button
            variant="outline"
            size="sm"
            disabled={archive.isPending}
            onClick={() => {
              publish.reset();
              archive.mutate(program.id);
            }}
            icon={<Archive aria-hidden className="size-4" />}
          >
            {archive.isPending ? "Archiving…" : "Archive"}
          </Button>
        )}
        {program.status !== "Published" && (
          <Button
            size="sm"
            disabled={publish.isPending || noLessons}
            title={noLessons ? noLessonsText : undefined}
            onClick={() => {
              archive.reset();
              publish.mutate(program.id);
            }}
            icon={<Send aria-hidden className="size-4" />}
          >
            {publish.isPending ? "Publishing…" : "Publish"}
          </Button>
        )}
      </div>
      {noLessons && (
        <p role="status" className="max-w-md rounded-lg bg-warning-soft px-4 py-3 text-sm leading-5 text-heading">
          {program.status === "Published"
            ? "This program is published but has no lessons in a published module, so enrolled students see an empty course. Add lessons, or archive it."
            : noLessonsText}
        </p>
      )}
      {error && (
        <div role="alert" className="max-w-md rounded-lg bg-red-50 px-4 py-3 text-sm leading-5 text-danger">
          {reasons ? (
            <>
              <p className="font-semibold">This program can&apos;t be published yet:</p>
              <ul className="mt-1 list-disc pl-5">
                {reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </>
          ) : (
            describeError(error).message
          )}
        </div>
      )}
    </div>
  );
}

export function ProgramDetailView({ program }: { program: ProgramDetail }) {
  const [tab, setTab] = useState<TabId>("modules");
  const [editingModule, setEditingModule] = useState<ProgramModule | "new" | null>(null);
  const [deletingModule, setDeletingModule] = useState<ProgramModule | null>(null);
  const save = useProgramsMutation(saveModule);
  const remove = useProgramsMutation(deleteModule);

  const sorted = program.modulesList;
  const stats = [
    { label: "Duration", value: program.duration },
    { label: "Total Modules", value: String(program.modules) },
    { label: "Enrolled Students", value: String(program.students) },
    { label: "Avg Completion", value: `${program.avgCompletion}%` },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header card (Figma: purple-200 border over a violet-to-blue wash) */}
      <section className="flex flex-col gap-4 rounded-lg border border-purple-200 bg-linear-to-r from-[#faf5ff] to-[#eff6ff] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
            {program.draft.coverUrl ? (
              // A Cloudinary URL; next/image would need the host and size configured.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={program.draft.coverUrl}
                alt={`${program.name} cover`}
                className="aspect-video w-full shrink-0 rounded-lg border border-purple-200 bg-white object-cover sm:w-48"
              />
            ) : (
              <Link
                href={`/manage-programs/${program.id}/edit`}
                className="grid aspect-video w-full shrink-0 place-items-center rounded-lg border border-dashed border-purple-300 bg-white/60 px-3 text-center text-sm leading-5 text-slate-500 hover:bg-white sm:w-48"
              >
                <span className="flex flex-col items-center gap-1">
                  <ImageIcon aria-hidden className="size-5" />
                  No cover image — add one to publish
                </span>
              </Link>
            )}
            <div className="flex min-w-0 flex-col gap-1">
              <h1 className="text-2xl leading-8 font-bold text-heading">{program.name}</h1>
              <p className="text-base leading-6 text-slate-500">{program.description}</p>
            </div>
          </div>
          <PublishActions program={program} />
        </div>
        <dl className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label}>
              <dt className="text-sm leading-5 text-slate-900">{s.label}</dt>
              <dd className="text-lg leading-7 font-semibold text-heading">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <Card className="overflow-hidden" flat>
        <Tabs idBase="program" label="Program sections" tabs={tabs} value={tab} onChange={setTab} />

        <div className="p-6">
          {tab === "modules" && (
            <TabPanel idBase="program" id="modules" className="flex flex-col gap-6">
              <PanelHeading
                title="Modules & Content"
                description="Organize course content into modules with lessons, videos, and resources"
                action={
                  <Button
                    size="md"
                    icon={<Plus aria-hidden className="size-[18px]" />}
                    className="font-semibold"
                    onClick={() => setEditingModule("new")}
                  >
                    Add Module
                  </Button>
                }
              />

              {sorted.length > 0 ? (
                <ul className="flex flex-col gap-3">
                  {sorted.map((m, i) => (
                    <ModuleCard
                      key={m.id}
                      module={m}
                      programId={program.id}
                      defaultOpen={i === 0}
                      onEdit={() => setEditingModule(m)}
                      onDelete={() => setDeletingModule(m)}
                    />
                  ))}
                </ul>
              ) : (
                <EmptyState
                  title="No modules yet"
                  description="Add the first module, then its lessons, resources and assessment."
                />
              )}
            </TabPanel>
          )}

          {tab === "mini-rubric" && (
            <TabPanel idBase="program" id="mini-rubric">
              <Rubric programId={program.id} scope="MiniProject" criteria={program.miniProjectRubric} />
            </TabPanel>
          )}

          {tab === "final-rubric" && (
            <TabPanel idBase="program" id="final-rubric">
              <Rubric programId={program.id} scope="FinalProject" criteria={program.finalProjectRubric} />
            </TabPanel>
          )}
        </div>
      </Card>

      {editingModule && (
        <ModuleModal
          initial={editingModule === "new" ? undefined : editingModule}
          nextOrder={editingModule === "new" ? sorted.length + 1 : sorted.length}
          onClose={() => setEditingModule(null)}
          onSave={async (m) => {
            await save.mutateAsync({
              ...m,
              programId: program.id,
              id: editingModule === "new" ? undefined : editingModule.id,
              currentIds: sorted.map((x) => x.id),
            });
            setEditingModule(null);
          }}
        />
      )}
      {deletingModule && (
        <ConfirmDeleteModal
          name={deletingModule.title}
          onClose={() => setDeletingModule(null)}
          onConfirm={async () => {
            await remove.mutateAsync({ programId: program.id, id: deletingModule.id });
            setDeletingModule(null);
          }}
        />
      )}
    </div>
  );
}
