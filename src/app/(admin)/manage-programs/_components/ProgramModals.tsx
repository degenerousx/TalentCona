"use client";

import { useId, useState } from "react";
import { BarChart3 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { cn } from "@/lib/cn";
import type {
  Lesson,
  MiniProject,
  ModuleStatus,
  OptionKey,
  ProgramModule,
  Question,
  Resource,
  ResourceKind,
  RubricCriterion,
  School,
  ScriptLine,
  SchoolStatus,
  SchoolType,
} from "./data";
import { isWebUrl } from "./api";
import { Field, FileDrop, FormError, ModalActions, Select, TextArea, TextInput, useSaving } from "./FormFields";

/**
 * Add/Edit modals from the Manage Programs Figma section (Container frames
 * 293:21787 – 293:23135, 293:25970). Each one is mounted only while open.
 * `onSave` gets the form's values; the parent calls the API and closes the
 * modal. If the save fails, the modal stays open and shows why (useSaving).
 */

type ModalBase<T, V = T> = {
  initial?: T;
  onClose: () => void;
  /** May be async; a rejection keeps the modal open with the error. */
  onSave: (value: V) => unknown;
};

/** Reads a named field from a submitted form. */
const read = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/* -------------------------------------------------------------------------- */

export type ModuleInput = Pick<ProgramModule, "title" | "order" | "status" | "mcqPass" | "miniProjectRequired">;

export function ModuleModal({
  initial,
  nextOrder,
  onClose,
  onSave,
}: ModalBase<ProgramModule, ModuleInput> & { nextOrder: number }) {
  const formId = useId();
  const { pending, error, save } = useSaving(onSave);
  const [blocked, setBlocked] = useState<string | null>(null);

  return (
    <Modal
      open
      size="md"
      title={initial ? "Edit Module" : "Add Module"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={initial ? "Update Module" : "Add Module"}
        />
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const pass = read(f, "mcqPass");
          const m: ModuleInput = {
            title: read(f, "title"),
            order: Number(read(f, "order")) || nextOrder,
            status: read(f, "status") as ModuleStatus,
            mcqPass: pass ? Number(pass) : undefined,
            miniProjectRequired: read(f, "miniProject") === "Yes",
          };
          // API rule: a Published module must already have the content its settings require.
          const missing = [
            m.mcqPass && !initial?.questions.length && "an MCQ (it has a pass mark)",
            m.miniProjectRequired && !initial?.miniProjects.length && "a mini project (one is required)",
          ].filter(Boolean);
          if (m.status === "Published" && missing.length) {
            setBlocked(
              `A module can only be published once it has ${missing.join(" and ")}. Save it as Draft, add ${
                missing.length > 1 ? "them" : "it"
              } to the module, then publish it.`,
            );
            return;
          }
          setBlocked(null);
          void save(m);
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={blocked ?? error} />
        <Field label="Module Name" required>
          {(id) => (
            <TextInput
              id={id}
              name="title"
              required
              defaultValue={initial?.title}
              placeholder="e.g., HTML & CSS Fundamentals"
            />
          )}
        </Field>
        <Field label="Order" required>
          {(id) => (
            <TextInput
              id={id}
              name="order"
              type="number"
              min={1}
              max={nextOrder}
              required
              defaultValue={initial?.order ?? nextOrder}
            />
          )}
        </Field>
        <Field label="Status" required>
          {(id) => (
            <Select
              id={id}
              name="status"
              required
              options={["Published", "Draft"]}
              defaultValue={initial?.status ?? ""}
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="MCQ Pass Mark (%)" hint="Leave empty if this module has no test">
            {(id) => (
              <TextInput
                id={id}
                name="mcqPass"
                type="number"
                min={1}
                max={100}
                defaultValue={initial?.mcqPass ?? ""}
                placeholder="70"
              />
            )}
          </Field>
          <Field label="Mini Project Required" required>
            {(id) => (
              <Select
                id={id}
                name="miniProject"
                required
                options={["Yes", "No"]}
                defaultValue={initial ? (initial.miniProjectRequired ? "Yes" : "No") : "No"}
              />
            )}
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

export type LessonInput = {
  title: string;
  description: string;
  /** Pasted script (WebVTT). */
  script?: string;
  scriptFile?: File;
  video?: { file: File; durationSeconds?: number };
};

const MIN_VIDEO_SECONDS = 5;

/** Video length in whole seconds, read in the browser (undefined if it can't play the format, e.g. some .mkv). */
function videoDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.preload = "metadata";
    const done = (seconds?: number) => {
      URL.revokeObjectURL(url);
      resolve(seconds);
    };
    video.onloadedmetadata = () => done(Number.isFinite(video.duration) ? Math.round(video.duration) : undefined);
    video.onerror = () => done(undefined);
    video.src = url;
  });
}

/** TODO(backend): pasted scripts must be WebVTT until plain text stops returning 500. */
const looksLikeWebVtt = (text: string) => /^﻿?WEBVTT/.test(text.trim());

/** Seconds → "00:01:05.500" (WebVTT timestamp). */
const vttTime = (s: number) => {
  const ms = Math.round(s * 1000);
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(Math.floor(ms / 3600000))}:${pad(Math.floor(ms / 60000) % 60)}:${pad(Math.floor(ms / 1000) % 60)}.${pad(ms % 1000, 3)}`;
};

/** A saved script written back out as WebVTT, so it can be read and edited in the paste box. */
const toWebVtt = (lines: ScriptLine[]) =>
  ["WEBVTT", ...lines.map((l) => `${vttTime(l.start)} --> ${vttTime(l.end)}\n${l.text}`)].join("\n\n");

/** Grey note under an upload box saying what's already saved. */
function Saved({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-5 text-gray-600">{children}</p>;
}

export function LessonModal({ initial, onClose, onSave }: ModalBase<Lesson, LessonInput>) {
  const formId = useId();
  const videoId = useId();
  const scriptId = useId();
  const { pending, error, save } = useSaving(onSave);
  const [scriptMode, setScriptMode] = useState<"file" | "text">(initial?.script === "file" ? "file" : "text");
  const [video, setVideo] = useState<File | null>(null);
  const [scriptFile, setScriptFile] = useState<File | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  // The saved script fills the paste box; it's only sent again if it was changed.
  const savedScript = initial?.scriptLines?.length ? toWebVtt(initial.scriptLines) : "";

  return (
    <Modal
      open
      size="md"
      title={initial ? "Edit Lesson" : "Add Lesson"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={initial ? "Update Lesson" : "Add Lesson"}
        />
      }
    >
      <form
        id={formId}
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const script = scriptMode === "text" ? read(f, "script") : "";
          if (script && !looksLikeWebVtt(script)) {
            setBlocked(
              "Paste the script in WebVTT caption format (it starts with WEBVTT, then timed lines). Plain text isn't accepted yet — or upload a .vtt file instead.",
            );
            return;
          }
          const durationSeconds = video ? await videoDuration(video) : undefined;
          // API rule (staging 2026-10-19): videoDurationSeconds must be at least 5.
          // Checked here so a too-short video isn't uploaded only to be refused.
          if (durationSeconds !== undefined && durationSeconds < MIN_VIDEO_SECONDS) {
            setBlocked(`The video must be at least ${MIN_VIDEO_SECONDS} seconds long.`);
            return;
          }
          setBlocked(null);
          void save({
            title: read(f, "title"),
            description: read(f, "description"),
            script: script && script !== savedScript ? script : undefined,
            scriptFile: scriptMode === "file" ? (scriptFile ?? undefined) : undefined,
            video: video ? { file: video, durationSeconds } : undefined,
          });
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={blocked ?? error} />
        <Field label="Lesson Title" required>
          {(id) => (
            <TextInput
              id={id}
              name="title"
              required
              defaultValue={initial?.title}
              placeholder="Introduction to HTML"
            />
          )}
        </Field>
        <div className="flex flex-col gap-2">
          <label htmlFor={videoId} className="text-sm leading-5 text-gray-900">
            Upload Video
          </label>
          <FileDrop
            id={videoId}
            accept="video/mp4,video/x-matroska,video/x-msvideo,.mp4,.mkv,.avi"
            hint={`MP4, MKV or AVI, at least ${MIN_VIDEO_SECONDS} seconds`}
            onFile={setVideo}
          />
          {initial?.videoAssetId && !video && (
            <Saved>This lesson has a video ({initial.duration}). Choose a file to replace it.</Saved>
          )}
        </div>
        <Field label="Description" required>
          {(id) => (
            <TextArea
              id={id}
              name="description"
              required
              defaultValue={initial?.description}
              placeholder="Brief description of the lesson content"
            />
          )}
        </Field>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-3 text-sm leading-[18px] text-gray-800">
            How would you like to provide the video script?
          </legend>
          <div className="flex flex-wrap gap-8">
            {(
              [
                ["file", "Upload script File"],
                ["text", "Paste Text"],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm leading-[18px] text-slate-700">
                <input
                  type="radio"
                  name="scriptMode"
                  value={value}
                  checked={scriptMode === value}
                  onChange={() => setScriptMode(value)}
                  className="size-5 accent-success"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        {scriptMode === "file" ? (
          <div className="flex flex-col gap-2">
            <label htmlFor={scriptId} className="sr-only">
              Script file
            </label>
            <FileDrop id={scriptId} accept=".vtt,.srt,text/vtt" hint="WebVTT (.vtt) or SubRip (.srt) caption file" onFile={setScriptFile} />
          </div>
        ) : (
          <Field label="Paste Video Script" hint="WebVTT format: starts with WEBVTT, then timed lines.">
            {(id) => (
              <TextArea
                id={id}
                name="script"
                rows={savedScript ? 10 : 5}
                defaultValue={savedScript}
                placeholder={"WEBVTT\n\n00:00:00.000 --> 00:00:05.000\nWelcome to this lesson."}
              />
            )}
          </Field>
        )}
        {initial?.script && scriptMode === "file" && !scriptFile && (
          <Saved>
            This lesson has a {initial.script === "file" ? "script file" : "pasted script"}. Upload a file to replace it,
            or choose Paste Text to see and edit it.
          </Saved>
        )}
        {pending && video && <Saved>Uploading the video — keep this window open until it finishes.</Saved>}
      </form>
    </Modal>
  );
}

/** Read-only view of a lesson's script, line by line with its times. */
export function ScriptModal({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const time = (s: number) => vttTime(s).replace(/^00:/, "").slice(0, -4);
  return (
    <Modal
      open
      size="md"
      title={`Script: ${lesson.title}`}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      }
    >
      <ol className="flex flex-col gap-3">
        {lesson.scriptLines?.map((l, i) => (
          <li key={i} className="flex gap-4 text-sm leading-5">
            <span className="w-24 shrink-0 text-gray-500 tabular-nums">
              {time(l.start)} – {time(l.end)}
            </span>
            <span className="text-gray-900">{l.text}</span>
          </li>
        ))}
      </ol>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

/** Options from the Figma "Content Type" dropdown (293:23018). */
const resourceTypes: Record<string, ResourceKind> = {
  "PDF Document": "PDF",
  "URL/Link": "LINK",
  "File/Attachment": "ATTACHMENT",
};

/** What PROGRAM_MODULE_RESOURCE_FILE accepts. */
const resourceAccept: Record<Exclude<ResourceKind, "LINK">, { accept: string; hint: string }> = {
  PDF: { accept: "application/pdf,.pdf", hint: "PDF" },
  ATTACHMENT: { accept: ".pdf,.zip,.png,.jpg,.jpeg,.txt,.mp4", hint: "PDF, ZIP, PNG, JPG, TXT or MP4" },
};

export type ResourceInput = Pick<Resource, "kind" | "title" | "url" | "note"> & { file?: File };

export function ResourceModal({ initial, onClose, onSave }: ModalBase<Resource, ResourceInput>) {
  const formId = useId();
  const fileId = useId();
  const { pending, error, save } = useSaving(onSave);
  const initialType = Object.entries(resourceTypes).find(([, kind]) => kind === initial?.kind)?.[0] ?? "";
  const [type, setType] = useState(initialType);
  const [file, setFile] = useState<File | null>(null);
  const [blocked, setBlocked] = useState<string | null>(null);
  const kind = resourceTypes[type] as ResourceKind | undefined;
  // An existing upload can be kept when only the type label changes between PDF and File.
  const hasSavedFile = Boolean(initial?.fileAssetId) && kind !== "LINK";

  return (
    <Modal
      open
      size="md"
      title={initial ? "Edit Resource" : "Add Resource"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={initial ? "Update Resource" : "Add Resource"}
        />
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          if (!kind) return;
          if (kind === "LINK") {
            const url = read(new FormData(e.currentTarget), "url");
            if (!isWebUrl(url)) {
              setBlocked("Enter a web address that starts with http:// or https://.");
              return;
            }
            setBlocked(null);
            void save({
              kind,
              // The design has no title field: a link is named after its address.
              title: initial?.kind === "LINK" && initial.url === url ? initial.title : url.replace(/^https?:\/\//, ""),
              url,
              note: initial?.note,
            });
            return;
          }
          if (!file && !hasSavedFile) {
            setBlocked("Choose a file to upload.");
            return;
          }
          setBlocked(null);
          // The design has no title field: a file is named after its file name.
          void save({ kind, title: file?.name ?? initial?.title ?? "", note: initial?.note, file: file ?? undefined });
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={blocked ?? error} />
        <Field label="Content Type" required>
          {(id) => (
            <Select
              id={id}
              required
              value={type}
              onChange={(e) => setType(e.target.value)}
              options={Object.keys(resourceTypes)}
            />
          )}
        </Field>
        {kind === "LINK" && (
          <Field label="URL/Link" required>
            {(id) => (
              <TextInput
                id={id}
                name="url"
                type="url"
                required
                defaultValue={initial?.url}
                placeholder="https://example.com"
              />
            )}
          </Field>
        )}
        {kind && kind !== "LINK" && (
          <div className="flex flex-col gap-2">
            <label htmlFor={fileId} className="text-sm leading-5 text-gray-900">
              {kind === "PDF" ? "PDF Document" : "File"} *
            </label>
            <FileDrop
              key={kind}
              id={fileId}
              accept={resourceAccept[kind].accept}
              hint={resourceAccept[kind].hint}
              onFile={setFile}
            />
            {hasSavedFile && !file && (
              <Saved>
                Current file: {initial?.title}
                {initial?.size && ` (${initial.size})`}. Choose a file to replace it.
              </Saved>
            )}
          </div>
        )}
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

const optionKeys: OptionKey[] = ["A", "B", "C", "D"];

export function QuestionModal({ initial, onClose, onSave }: ModalBase<Question>) {
  const formId = useId();
  const { pending, error, save } = useSaving(onSave);

  return (
    <Modal
      open
      size="md"
      title={initial ? "Edit Assessment Question" : "Add Assessment Question"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={initial ? "Update Question" : "Add Question"}
        />
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save({
            id: initial?.id ?? "",
            question: read(f, "question"),
            options: Object.fromEntries(optionKeys.map((k) => [k, read(f, `option${k}`)])) as Record<
              OptionKey,
              string
            >,
            answer: read(f, "answer") as OptionKey,
            points: Number(read(f, "points")),
            duration: Number(read(f, "duration")),
          });
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={error} />
        <Field label="Question" required>
          {(id) => (
            <TextArea
              id={id}
              name="question"
              required
              defaultValue={initial?.question}
              placeholder="Enter your question"
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {optionKeys.map((k) => (
            <Field key={k} label={`Option ${k}`} required>
              {(id) => (
                <TextInput
                  id={id}
                  name={`option${k}`}
                  required
                  defaultValue={initial?.options[k]}
                  placeholder={`Option ${k}`}
                />
              )}
            </Field>
          ))}
        </div>
        <Field label="Correct Answer" required>
          {(id) => (
            <Select id={id} name="answer" required options={optionKeys} defaultValue={initial?.answer ?? ""} />
          )}
        </Field>
        <Field label="Points" required>
          {(id) => (
            <TextInput id={id} name="points" type="number" min={1} required defaultValue={initial?.points ?? 5} />
          )}
        </Field>
        <Field label="Duration (Min)" required>
          {(id) => (
            <TextInput
              id={id}
              name="duration"
              type="number"
              min={1}
              required
              defaultValue={initial?.duration ?? 5}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

/** Blue "Rubric Summary" box shown above rubric lists. */
export function RubricSummary({ total }: { total: number }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-blue-200 bg-blue-50 p-4">
      <p className="flex items-center gap-2 text-base leading-6 font-semibold text-blue-900">
        <BarChart3 aria-hidden className="size-4" />
        Rubric Summary
      </p>
      <p className={cn("text-sm leading-5", total === 100 ? "text-blue-800" : "text-danger")}>
        Total Weight: <strong>{total}%</strong>
        {total !== 100 && " — weights should add up to 100%"}
      </p>
    </div>
  );
}

type CriterionDraft = { name: string; description: string; weight: string; maxScore: string };

export type CriterionInput = Omit<RubricCriterion, "id">;

export function CriterionModal({
  initial,
  otherWeight,
  onClose,
  onSave,
}: ModalBase<RubricCriterion, CriterionInput> & { otherWeight: number }) {
  const formId = useId();
  const { pending, error, save } = useSaving(onSave);
  const [draft, setDraft] = useState<CriterionDraft>(() => ({
    name: initial?.name ?? "",
    description: initial?.description ?? "",
    weight: initial ? String(initial.weight) : "",
    maxScore: initial ? String(initial.maxScore) : "100",
  }));
  const set = (key: keyof CriterionDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setDraft({ ...draft, [key]: e.target.value });

  return (
    <Modal
      open
      size="md"
      title={initial ? "Edit Grading Criterion" : "Add Grading Criterion"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={initial ? "Update Criterion" : "Add Criterion"}
        />
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          void save({
            name: draft.name.trim(),
            description: draft.description.trim(),
            weight: Number(draft.weight) || 0,
            maxScore: Number(draft.maxScore) || 0,
          });
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={error} />
        <RubricSummary total={otherWeight + (Number(draft.weight) || 0)} />
        <Field label="Criterion Name" required>
          {(id) => (
            <TextInput id={id} required value={draft.name} onChange={set("name")} placeholder="e.g., Code Quality" />
          )}
        </Field>
        <Field label="Description">
          {(id) => (
            <TextArea
              id={id}
              value={draft.description}
              onChange={set("description")}
              placeholder="Describe what this criterion evaluates..."
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Weight (%)" required hint="Share of the total grade">
            {(id) => (
              <TextInput
                id={id}
                type="number"
                min={1}
                max={100}
                required
                value={draft.weight}
                onChange={set("weight")}
                placeholder="25"
              />
            )}
          </Field>
          <Field label="Maximum Score" required hint="Maximum points possible">
            {(id) => (
              <TextInput id={id} type="number" min={1} required value={draft.maxScore} onChange={set("maxScore")} />
            )}
          </Field>
        </div>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

export type MiniProjectInput = Omit<MiniProject, "id">;

/** Graded with the program's Mini Project rubric (its own tab) — no rubric step here. */
export function MiniProjectModal({ initial, onClose, onSave }: ModalBase<MiniProject, MiniProjectInput>) {
  const formId = useId();
  const { pending, error, save } = useSaving(onSave);

  return (
    <Modal
      open
      size="md"
      title={initial ? "Edit Mini Project" : "Add Mini Project"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={initial ? "Update Mini Project" : "Save Mini Project"}
        />
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save({
            title: read(f, "title"),
            description: read(f, "description"),
            totalScore: Number(read(f, "totalScore")),
            passPercentage: Number(read(f, "passPercentage")),
          });
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={error} />
        <Field label="Project Title" required>
          {(id) => (
            <TextInput
              id={id}
              name="title"
              required
              defaultValue={initial?.title}
              placeholder="e.g., Build a Landing Page"
            />
          )}
        </Field>
        <Field label="Description" required>
          {(id) => (
            <TextArea
              id={id}
              name="description"
              required
              defaultValue={initial?.description}
              placeholder="Describe the project requirements and objectives"
            />
          )}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Total Score" required>
            {(id) => (
              <TextInput
                id={id}
                name="totalScore"
                type="number"
                min={1}
                required
                defaultValue={initial?.totalScore ?? 100}
              />
            )}
          </Field>
          <Field label="Pass Percentage" required>
            {(id) => (
              <TextInput
                id={id}
                name="passPercentage"
                type="number"
                min={1}
                max={100}
                required
                defaultValue={initial?.passPercentage ?? 70}
              />
            )}
          </Field>
        </div>
        <p className="text-xs leading-4 text-gray-500">
          Graded with this program&apos;s Mini Project rubric (see the &quot;Mini Project Grading Rubrics&quot; tab).
        </p>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

export type SchoolInput = Pick<School, "type" | "name" | "description" | "status">;

export function SchoolModal({ initial, onClose, onSave }: ModalBase<School, SchoolInput>) {
  const formId = useId();
  const { pending, error, save } = useSaving(onSave);
  const [status, setStatus] = useState<SchoolStatus>(initial?.status ?? "Active");

  return (
    <Modal
      open
      size="sm"
      title={initial ? "Edit School" : "Create New School"}
      titleClassName="text-lg leading-7 text-gray-900"
      subtitle={
        <p className="text-xs leading-4 text-gray-500">
          {initial ? "Update school details" : "Set up a new academic school"}
        </p>
      }
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form={formId}
            disabled={pending}
            className="h-11 rounded-lg bg-primary px-6 text-sm leading-5 font-medium text-white hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Saving…" : initial ? "Save Changes" : "Create School"}
          </button>
        </div>
      }
    >
      <form
        id={formId}
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void save({
            type: read(f, "type") as SchoolType,
            name: read(f, "name"),
            description: read(f, "description"),
            status,
          });
        }}
        className="flex flex-col gap-4"
      >
        <FormError message={error} />
        <Field label="Type">
          {(id) => (
            <Select
              id={id}
              name="type"
              required
              options={["For Individuals", "For Business(es)"]}
              defaultValue={initial?.type ?? "For Individuals"}
            />
          )}
        </Field>
        <Field label="School Name" required>
          {(id) => (
            <TextInput
              id={id}
              name="name"
              required
              defaultValue={initial?.name}
              placeholder="e.g. School of Engineering"
            />
          )}
        </Field>
        <Field label="Description">
          {(id) => (
            <TextArea
              id={id}
              name="description"
              defaultValue={initial?.description}
              placeholder="Briefly describe this school's focus and programs..."
            />
          )}
        </Field>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-sm leading-5 font-medium text-gray-700">Status</legend>
          <div className="flex gap-3">
            {(["Active", "Inactive"] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={status === s}
                onClick={() => setStatus(s)}
                className={cn(
                  "h-[42px] w-[106px] rounded-lg border text-sm leading-5 font-medium",
                  status === s
                    ? s === "Active"
                      ? "border-green-500 bg-green-50 text-green-700"
                      : "border-gray-400 bg-gray-100 text-gray-700"
                    : "border-gray-200 text-gray-500 hover:bg-gray-50",
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
      </form>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */

/** Small confirmation before removing anything (not in the design, but deletes need a guard). */
export function ConfirmDeleteModal({
  name,
  onClose,
  onConfirm,
}: {
  name: string;
  onClose: () => void;
  /** May be async; a rejection keeps the dialog open with the error. */
  onConfirm: () => unknown;
}) {
  const { pending, error, save } = useSaving(onConfirm);

  return (
    <Modal
      open
      size="sm"
      title="Delete item?"
      titleClassName="text-lg leading-7 text-gray-900"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void save(undefined)}
            className="h-11 rounded-lg bg-danger px-6 text-sm leading-5 font-semibold text-white hover:bg-danger/90 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        <FormError message={error} />
        <p className="text-sm leading-5 text-slate-700">
          <strong className="text-gray-900">{name}</strong> will be removed. This can&apos;t be undone.
        </p>
      </div>
    </Modal>
  );
}
