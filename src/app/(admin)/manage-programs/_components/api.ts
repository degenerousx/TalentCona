"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { uploadMedia } from "@/lib/media";
import type {
  DurationUnit,
  Lesson,
  MiniProject,
  ModuleStatus,
  OptionKey,
  Program,
  ProgramDetail,
  ProgramDraft,
  ProgramModule,
  ProgramStatus,
  Question,
  Resource,
  ResourceKind,
  RubricCriterion,
  School,
} from "./data";

/**
 * Manage Programs ↔ backend. Everything about the API lives here: its shapes,
 * the mapping onto the UI types in ./data.ts, and the hooks screens use.
 * Endpoints: Postman "programs" folder (admin requests need MANAGE_PROGRAMS).
 */

// ---- Backend shapes (from Postman examples + staging) -----------------------

type Page<T> = { items: T[]; page: number; pageSize: number; total: number; totalPages: number };

type ApiSchool = {
  id: string;
  name: string;
  description: string | null;
  audienceType: "Individual" | "Business";
  isActive: boolean;
  createdAt: string;
  programsCount?: number;
  studentsCount?: number;
};

type ApiProgramStatus = "Draft" | "Published" | "Archived";

type ApiProgram = {
  id: string;
  schoolId: string;
  title: string;
  description: string | null;
  subtitle: string | null;
  whatYoullGet: string[] | null;
  whatYoullLearn: string[] | null;
  expectedOutcome: string[] | null;
  duration: number;
  durationUnit: DurationUnit;
  /** In the currency's minor unit (kobo): ₦150,000 comes back as 15000000. */
  price: number;
  minorUnit: number;
  discountEnabled: boolean;
  discountPercent: number | null;
  publicationStatus: ApiProgramStatus;
  coverMediaAsset?: { secureUrl: string } | null;
  school?: { id: string; name: string };
  modulesCount?: number;
  enrollmentsCount?: number;
  /** Single program only. */
  rubricCriteria?: ApiCriterion[];
};

type ApiLesson = {
  id: string;
  order: number;
  title: string;
  description: string | null;
  videoDurationSeconds: number | null;
  videoMediaAssetId?: string | null;
  /** Pasted or uploaded script; `sourceMediaAssetId` is set for an uploaded file. */
  transcript?: {
    source: string;
    sourceMediaAssetId: string | null;
    /** The script split into timed lines (a multi-line caption comes back joined with spaces). */
    cues?: { ordinal: number; startSec: number; endSec: number; text: string }[];
  } | null;
};

type ApiResourceKind = "Pdf" | "Link" | "Attachment";

type ApiResource = {
  id: string;
  order: number;
  kind: ApiResourceKind;
  title: string;
  description: string | null;
  externalUrl: string | null;
  fileMediaAssetId?: string | null;
  fileMediaAsset?: { bytes: number | null } | null;
};

type ApiMcq = {
  id: string;
  order: number;
  prompt: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOption: OptionKey;
  points: number;
  durationMinutes: number;
};

type ApiMiniProject = {
  id: string;
  order: number;
  title: string;
  description: string | null;
  totalScore: number;
  passPercent: number;
};

type ApiModule = {
  id: string;
  order: number;
  title: string;
  moduleStatus: ModuleStatus;
  mcqPassPercent: number | null;
  requiresMiniProject: boolean;
  /** Only on the modules list, not on the modules nested in a single program. */
  completionPercent?: number;
  lessons?: ApiLesson[];
  resources?: ApiResource[];
  mcqs?: ApiMcq[];
  miniProjects?: ApiMiniProject[];
};

type RubricScope = "MiniProject" | "FinalProject";
/** Criteria come back with `scope: "MiniProject"`, but the create path wants the kebab-case form. */
const rubricScopePath: Record<RubricScope, string> = { MiniProject: "mini-project", FinalProject: "final-project" };

type ApiCriterion = {
  id: string;
  scope: RubricScope;
  order: number;
  title: string;
  description: string | null;
  weightPercent: number;
  maxScore: number;
};

/** Field names differ between the docs and staging — read both. */
type ApiEnrollmentSummary = {
  totalModules?: number;
  modulesTotal?: number;
  enrollmentsCount?: number;
  enrolledStudents?: number;
  avgCompletionPercent?: number;
};

// ---- Mapping: API → UI -------------------------------------------------------

const byOrder = <T extends { order: number }>(items: T[] = []) => [...items].sort((a, b) => a.order - b.order);

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const formatDuration = (value: number, unit: DurationUnit) =>
  `${value} ${unit.toLowerCase()}${value === 1 ? "" : "s"}`;

const formatSeconds = (s: number | null) =>
  s ? `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : "No video";

const formatBytes = (bytes?: number | null) =>
  !bytes
    ? undefined
    : bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** Kobo → naira. Admins only ever see naira (team decision). */
const toNaira = (p: Pick<ApiProgram, "price" | "minorUnit">) => p.price / (p.minorUnit || 100);

const resourceKinds: Record<ApiResourceKind, ResourceKind> = { Pdf: "PDF", Link: "LINK", Attachment: "ATTACHMENT" };
const apiResourceKinds: Record<ResourceKind, ApiResourceKind> = { PDF: "Pdf", LINK: "Link", ATTACHMENT: "Attachment" };

function toSchool(s: ApiSchool): School {
  return {
    id: s.id,
    name: s.name,
    description: s.description ?? "",
    type: s.audienceType === "Business" ? "For Business(es)" : "For Individuals",
    status: s.isActive ? "Active" : "Inactive",
    programs: s.programsCount ?? 0,
    students: s.studentsCount ?? 0,
    created: formatDate(s.createdAt),
  };
}

function toProgram(p: ApiProgram): Program {
  return {
    id: p.id,
    name: p.title,
    description: p.description ?? "",
    school: p.school?.name ?? "",
    schoolId: p.schoolId,
    duration: formatDuration(p.duration, p.durationUnit),
    modules: p.modulesCount ?? 0,
    students: p.enrollmentsCount ?? 0,
    status: p.publicationStatus as ProgramStatus,
  };
}

const toLesson = (l: ApiLesson): Lesson => ({
  id: l.id,
  title: l.title,
  description: l.description ?? "",
  duration: formatSeconds(l.videoDurationSeconds),
  videoAssetId: l.videoMediaAssetId ?? undefined,
  script: l.transcript ? (l.transcript.sourceMediaAssetId ? "file" : "pasted") : undefined,
  scriptAssetId: l.transcript?.sourceMediaAssetId ?? undefined,
  scriptLines: l.transcript?.cues
    ? [...l.transcript.cues]
        .sort((a, b) => a.ordinal - b.ordinal)
        .map((c) => ({ start: c.startSec, end: c.endSec, text: c.text }))
    : undefined,
});

const toResource = (r: ApiResource): Resource => ({
  id: r.id,
  title: r.title,
  kind: resourceKinds[r.kind],
  note: r.description || undefined,
  url: r.externalUrl ?? undefined,
  fileAssetId: r.fileMediaAssetId ?? undefined,
  size: formatBytes(r.fileMediaAsset?.bytes),
});

const toQuestion = (q: ApiMcq): Question => ({
  id: q.id,
  question: q.prompt,
  options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD },
  answer: q.correctOption,
  points: q.points,
  duration: q.durationMinutes,
});

const toMiniProject = (p: ApiMiniProject): MiniProject => ({
  id: p.id,
  title: p.title,
  description: p.description ?? "",
  totalScore: p.totalScore,
  passPercentage: p.passPercent,
});

function toModule(m: ApiModule): ProgramModule {
  return {
    id: m.id,
    order: m.order,
    title: m.title,
    status: m.moduleStatus,
    completion: Math.round(m.completionPercent ?? 0),
    mcqPass: m.mcqPassPercent ?? undefined,
    miniProjectRequired: m.requiresMiniProject,
    lessons: byOrder(m.lessons).map(toLesson),
    resources: byOrder(m.resources).map(toResource),
    questions: byOrder(m.mcqs).map(toQuestion),
    miniProjects: byOrder(m.miniProjects).map(toMiniProject),
  };
}

const toCriterion = (c: ApiCriterion): RubricCriterion => ({
  id: c.id,
  name: c.title,
  description: c.description ?? "",
  weight: c.weightPercent,
  maxScore: c.maxScore,
});

function toDraft(p: ApiProgram): ProgramDraft {
  return {
    schoolId: p.schoolId,
    title: p.title,
    description: p.description ?? "",
    durationValue: String(p.duration),
    durationUnit: p.durationUnit,
    whatYoullGet: p.whatYoullGet ?? [],
    whatYoullLearn: p.whatYoullLearn ?? [],
    outcomes: p.expectedOutcome ?? [],
    fee: String(toNaira(p)),
    discountEnabled: p.discountEnabled ? "Yes" : "No",
    discount: p.discountPercent != null ? String(p.discountPercent) : "",
    coverUrl: p.coverMediaAsset?.secureUrl,
  };
}

// ---- Mapping: UI → API -------------------------------------------------------

const clean = (items: string[]) => items.map((s) => s.trim()).filter(Boolean);

/** Create/update body. Price goes in as naira — the API converts it to kobo itself. */
function programBody(d: ProgramDraft) {
  const discountEnabled = d.discountEnabled === "Yes";
  return {
    schoolId: d.schoolId,
    title: d.title.trim(),
    description: d.description.trim(),
    duration: Number(d.durationValue),
    durationUnit: d.durationUnit || "Month",
    price: Number(d.fee.replace(/[^\d.]/g, "")) || 0,
    currency: "NGN",
    discountEnabled,
    discountPercent: discountEnabled ? Number(d.discount) || 0 : null,
    whatYoullGet: clean(d.whatYoullGet),
    whatYoullLearn: clean(d.whatYoullLearn),
    expectedOutcome: clean(d.outcomes),
  };
}

const schoolBody = (s: Pick<School, "name" | "description" | "type" | "status">) => ({
  name: s.name.trim(),
  description: s.description.trim(),
  audienceType: s.type === "For Business(es)" ? "Business" : "Individual",
  isActive: s.status === "Active",
});

// ---- Queries -----------------------------------------------------------------

/** Every Manage Programs query key starts with this — mutations refresh them all. */
const ROOT = "manage-programs";

/** All schools (there are only a handful), filtered on screen. */
export function useSchools() {
  return useQuery({
    queryKey: [ROOT, "schools"],
    queryFn: async () => {
      const page = await api<Page<ApiSchool>>("/programs/admin/schools", { query: { page: 1, pageSize: 100 } });
      return page.items.map(toSchool);
    },
  });
}

export const PROGRAMS_PAGE_SIZE = 20;

export function usePrograms({ schoolId, page }: { schoolId?: string; page: number }) {
  return useQuery({
    queryKey: [ROOT, "programs", { schoolId, page }],
    queryFn: async () => {
      const res = await api<Page<ApiProgram>>("/programs/admin", {
        query: { page, pageSize: PROGRAMS_PAGE_SIZE, schoolId },
      });
      return { ...res, items: res.items.map(toProgram) };
    },
    // Keep the current page on screen while the next one loads.
    placeholderData: (previous) => previous,
  });
}

/** Titles of every program in a school, to warn about a duplicate name (team lead, 2026-12-04). */
export function useSchoolProgramTitles(schoolId: string) {
  return useQuery({
    queryKey: [ROOT, "programs", "titles", schoolId],
    enabled: !!schoolId,
    queryFn: async () => {
      const res = await api<Page<ApiProgram>>("/programs/admin", { query: { page: 1, pageSize: 100, schoolId } });
      return res.items.map((p) => ({ id: p.id, title: p.title }));
    },
    staleTime: 60_000,
  });
}

/** Lessons students can see: those in published modules. A program needs at least one to be published. */
export const publishedLessonCount = (program: ProgramDetail) =>
  program.modulesList.filter((m) => m.status === "Published").reduce((n, m) => n + m.lessons.length, 0);

/**
 * One program with everything the detail page shows. Three requests: the
 * program (header + rubrics), its modules (the list carries each module's
 * completion %, the nested copy doesn't), and the enrolment summary.
 */
export function useProgram(id: string) {
  return useQuery({
    queryKey: [ROOT, "program", id],
    queryFn: async (): Promise<ProgramDetail> => {
      const [program, modules, summary] = await Promise.all([
        api<ApiProgram>(`/programs/admin/${id}`),
        api<Page<ApiModule>>(`/programs/admin/${id}/modules`, { query: { page: 1, pageSize: 100 } }),
        api<ApiEnrollmentSummary>(`/programs/admin/${id}/enrollment-summary`),
      ]);
      const criteria = byOrder(program.rubricCriteria);
      const modulesList = byOrder(modules.items).map(toModule);
      return {
        ...toProgram(program),
        modules: summary.totalModules ?? summary.modulesTotal ?? modulesList.length,
        students: summary.enrollmentsCount ?? summary.enrolledStudents ?? 0,
        avgCompletion: Math.round(summary.avgCompletionPercent ?? 0),
        modulesList,
        miniProjectRubric: criteria.filter((c) => c.scope === "MiniProject").map(toCriterion),
        finalProjectRubric: criteria.filter((c) => c.scope === "FinalProject").map(toCriterion),
        draft: toDraft(program),
      };
    },
  });
}

/** Wrap any of the write functions below: refreshes every Manage Programs query on success. */
export function useProgramsMutation<TVars, TResult = unknown>(fn: (vars: TVars) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    // Returned so mutateAsync resolves only once the screen has the new data.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [ROOT] }),
  });
}

// ---- Writes ------------------------------------------------------------------

type SchoolInput = Pick<School, "name" | "description" | "type" | "status">;

export const createSchool = (s: SchoolInput) =>
  api("/programs/admin/schools", { method: "POST", body: schoolBody(s) });
export const updateSchool = ({ id, ...s }: SchoolInput & { id: string }) =>
  api(`/programs/admin/schools/${id}`, { method: "PATCH", body: schoolBody(s) });
export const setSchoolActive = ({ id, active }: { id: string; active: boolean }) =>
  api(`/programs/admin/schools/${id}`, { method: "PATCH", body: { isActive: active } });
export const deleteSchool = (id: string) => api(`/programs/admin/schools/${id}`, { method: "DELETE" });

export const createProgram = (d: ProgramDraft) =>
  api<ApiProgram>("/programs/admin", { method: "POST", body: programBody(d) }).then((p) => p.id);
export const updateProgram = ({ id, draft }: { id: string; draft: ProgramDraft }) =>
  api<ApiProgram>(`/programs/admin/${id}`, { method: "PATCH", body: programBody(draft) }).then((p) => p.id);
/** Upload a cover image and attach it. The program must exist first (the upload is filed under its id). */
export async function setProgramCover({ programId, file }: { programId: string; file: File }) {
  const coverAttachment = await uploadMedia({ purpose: "PROGRAM_COVER_IMAGE", context: { programId }, file });
  await api(`/programs/admin/${programId}`, { method: "PATCH", body: { coverAttachment } });
}
export const deleteProgram = (id: string) => api(`/programs/admin/${id}`, { method: "DELETE" });
/**
 * Refused until the program is complete. Docs: PROGRAM_PUBLISH_BLOCKED + `details.reasons`;
 * staging (2026-10-19) sends a 400 with every reason in one `message` string instead,
 * which the detail page shows as is.
 */
export const publishProgram = (id: string) => api(`/programs/admin/${id}/publish`, { method: "POST" });
export const archiveProgram = (id: string) => api(`/programs/admin/${id}/archive`, { method: "POST" });

/**
 * The reasons a publish was refused, if that's what this error is: the
 * documented `details.reasons` list, or else staging's single message, whose
 * reasons each end in "before publishing" (2026-10-20).
 */
export function publishBlockedReasons(error: unknown): string[] | null {
  const err = error as { details?: { reasons?: unknown }; message?: string } | null;
  if (Array.isArray(err?.details?.reasons)) return err.details.reasons.map(String);
  const parts = err?.message?.split(/(?<=before publishing)[.\s]+/).filter(Boolean) ?? [];
  return parts.length > 1 ? parts : null;
}

/** Ids in their new order after moving `id` to 1-based `position`. */
function moved(ids: string[], id: string, position: number) {
  const rest = ids.filter((x) => x !== id);
  const at = Math.min(Math.max(position - 1, 0), rest.length);
  return [...rest.slice(0, at), id, ...rest.slice(at)];
}

type ModuleInput = Pick<ProgramModule, "title" | "status" | "order" | "mcqPass" | "miniProjectRequired">;

/**
 * Create or edit a module, then put it at the order the admin chose (the API
 * orders through a separate reorder call). `currentIds` = the program's
 * module ids in their current order.
 */
export async function saveModule({
  programId,
  id,
  currentIds,
  ...m
}: ModuleInput & { programId: string; id?: string; currentIds: string[] }) {
  const base = `/programs/admin/${programId}/modules`;
  const body = {
    title: m.title.trim(),
    moduleStatus: m.status,
    mcqPassPercent: m.mcqPass ?? null,
    requiresMiniProject: Boolean(m.miniProjectRequired),
  };
  const saved = id
    ? await api<ApiModule>(`${base}/${id}`, { method: "PATCH", body })
    : await api<ApiModule>(base, { method: "POST", body: { ...body, order: currentIds.length + 1 } });
  const ids = id ? currentIds : [...currentIds, saved.id];
  const next = moved(ids, saved.id, m.order);
  if (next.join() !== ids.join()) {
    await api(`${base}/reorder`, { method: "POST", body: { orderedIds: next } });
  }
}
export const deleteModule = ({ programId, id }: { programId: string; id: string }) =>
  api(`/programs/admin/${programId}/modules/${id}`, { method: "DELETE" });

type InModule = { programId: string; moduleId: string };
const moduleBase = ({ programId, moduleId }: InModule) => `/programs/admin/${programId}/modules/${moduleId}`;

/**
 * Create or edit a lesson, then upload its files into it (each upload is filed
 * under the lesson's id, so the lesson has to exist first). `onCreated` hands
 * back a new lesson's id so a retry after a failed upload edits that lesson
 * instead of creating a second one.
 *
 * Script: a file (.vtt / .srt) or pasted text. TODO(backend): pasted text must
 * be WebVTT — plain text returns 500 on staging (2026-10-19); the popup checks.
 */
export async function saveLesson({
  id,
  nextOrder,
  title,
  description,
  script,
  scriptFile,
  video,
  onCreated,
  ...where
}: InModule & {
  id?: string;
  nextOrder: number;
  title: string;
  description: string;
  script?: string;
  scriptFile?: File;
  video?: { file: File; durationSeconds?: number };
  onCreated?: (id: string) => void;
}) {
  const base = `${moduleBase(where)}/lessons`;
  const lessonId = id
    ? (await api<ApiLesson>(`${base}/${id}`, { method: "PATCH", body: { title, description } })).id
    : (await api<ApiLesson>(base, { method: "POST", body: { title, description, order: nextOrder } })).id;
  if (!id) onCreated?.(lessonId);

  const context = { ...where, lessonId };
  if (video) {
    const videoAttachment = await uploadMedia({ purpose: "PROGRAM_LESSON_VIDEO", context, file: video.file });
    await api(`${base}/${lessonId}`, {
      method: "PATCH",
      body: { videoAttachment, videoDurationSeconds: video.durationSeconds },
    });
  }
  if (scriptFile) {
    const transcriptFileAttachment = await uploadMedia({
      purpose: "PROGRAM_LESSON_TRANSCRIPT_FILE",
      context,
      file: scriptFile,
    });
    await api(`${base}/${lessonId}`, { method: "PATCH", body: { transcriptFileAttachment } });
  } else if (script?.trim()) {
    await api(`${base}/${lessonId}`, { method: "PATCH", body: { transcriptPasteText: script } });
  }
}

/**
 * Links are saved in one request. PDFs and files: a new resource is created
 * first, then the file is uploaded under its id and attached (same
 * `onCreated` retry rule as lessons). An existing resource with a new file is
 * saved in one PATCH after the upload, so a failed upload changes nothing —
 * its title is the file name, and it mustn't name a file that isn't there.
 */
export async function saveResource({
  id,
  nextOrder,
  resource,
  file,
  onCreated,
  ...where
}: InModule & {
  id?: string;
  nextOrder: number;
  resource: Pick<Resource, "kind" | "title" | "url" | "note">;
  file?: File;
  onCreated?: (id: string) => void;
}) {
  const body = {
    kind: apiResourceKinds[resource.kind],
    title: resource.title,
    description: resource.note ?? "",
    ...(resource.kind === "LINK" && { externalUrl: resource.url }),
  };
  const base = `${moduleBase(where)}/resources`;
  const upload = file && resource.kind !== "LINK" ? file : undefined;
  if (id && !upload) {
    await api(`${base}/${id}`, { method: "PATCH", body });
    return;
  }
  const resourceId = id ?? (await api<ApiResource>(base, { method: "POST", body: { ...body, order: nextOrder } })).id;
  if (!id) onCreated?.(resourceId);

  if (upload) {
    const fileAttachment = await uploadMedia({
      purpose: "PROGRAM_MODULE_RESOURCE_FILE",
      context: { ...where, resourceId },
      file: upload,
    });
    await api(`${base}/${resourceId}`, { method: "PATCH", body: { ...body, fileAttachment } });
  }
}

export const saveQuestion = ({ id, nextOrder, q, ...where }: InModule & { id?: string; nextOrder: number; q: Question }) => {
  const body = {
    prompt: q.question,
    optionA: q.options.A,
    optionB: q.options.B,
    optionC: q.options.C,
    optionD: q.options.D,
    correctOption: q.answer,
    points: q.points,
    durationMinutes: q.duration,
  };
  const base = `${moduleBase(where)}/mcqs`;
  return id
    ? api(`${base}/${id}`, { method: "PATCH", body })
    : api(base, { method: "POST", body: { ...body, order: nextOrder } });
};

export const saveMiniProject = ({
  id,
  nextOrder,
  p,
  ...where
}: InModule & { id?: string; nextOrder: number; p: Omit<MiniProject, "id"> }) => {
  const body = { title: p.title, description: p.description, totalScore: p.totalScore, passPercent: p.passPercentage };
  const base = `${moduleBase(where)}/mini-projects`;
  return id
    ? api(`${base}/${id}`, { method: "PATCH", body })
    : api(base, { method: "POST", body: { ...body, order: nextOrder } });
};

/**
 * Resource links must be web addresses. A browser accepts `javascript:` or
 * `data:` as a valid URL too, and opening one from the module page would run it.
 */
export function isWebUrl(value: string) {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export type ModuleItemKind = "lessons" | "resources" | "mcqs" | "mini-projects";

export const deleteModuleItem = ({ kind, id, ...where }: InModule & { kind: ModuleItemKind; id: string }) =>
  api(`${moduleBase(where)}/${kind}/${id}`, { method: "DELETE" });

/** Save a new order for one of a module's lists; `orderedIds` = every item, first to last. */
export const reorderModuleItems = ({ kind, orderedIds, ...where }: InModule & { kind: ModuleItemKind; orderedIds: string[] }) =>
  api(`${moduleBase(where)}/${kind}/reorder`, { method: "POST", body: { orderedIds } });

export const saveCriterion = ({
  programId,
  scope,
  id,
  nextOrder,
  c,
}: {
  programId: string;
  scope: RubricScope;
  id?: string;
  nextOrder: number;
  c: Omit<RubricCriterion, "id">;
}) => {
  const body = { title: c.name, description: c.description, weightPercent: c.weight, maxScore: c.maxScore };
  return id
    ? api(`/programs/admin/${programId}/rubrics/criteria/${id}`, { method: "PATCH", body })
    : api(`/programs/admin/${programId}/rubrics/${rubricScopePath[scope]}/criteria`, {
        method: "POST",
        body: { ...body, order: nextOrder },
      });
};
export const deleteCriterion = ({ programId, id }: { programId: string; id: string }) =>
  api(`/programs/admin/${programId}/rubrics/criteria/${id}`, { method: "DELETE" });

export type { RubricScope };
