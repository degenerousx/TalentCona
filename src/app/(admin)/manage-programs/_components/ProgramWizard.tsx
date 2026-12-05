"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ImageIcon } from "lucide-react";
import { describeError } from "@/components/ui/States";
import { PageHeader } from "@/components/ui/PageHeader";
import { ApiError } from "@/lib/api";
import { cn } from "@/lib/cn";
import { createProgram, setProgramCover, updateProgram, useProgramsMutation, useSchoolProgramTitles, useSchools } from "./api";
import type { ProgramDraft } from "./data";
import { Field, FormError, ListEditor, Select, TextArea, TextInput, useSaving } from "./FormFields";

/**
 * "Create New Program" / "Edit Program" — three steps with a progress bar
 * (Figma 293:23199 – 293:24878). Saving creates or updates the program as a
 * Draft and opens its detail page; publishing happens there, once it has
 * modules and rubrics (the API refuses to publish an empty program).
 */

const steps = ["Basic Details", "More Details", "Pricing"] as const;

function Panel({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-6 rounded-lg border border-gray-200 bg-white p-6">{children}</div>;
}

/** What PROGRAM_COVER_IMAGE accepts (the backend checks again when signing). */
const COVER_TYPES = ["image/png", "image/jpeg", "image/webp"];

/**
 * Cover image: pick or drop a file, preview it, upload on save. The upload is
 * filed under the program's id, so it happens after the program is saved.
 */
function CoverPicker({
  savedUrl,
  file,
  onChange,
}: {
  savedUrl?: string;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // A local preview of the chosen file, released when the file changes.
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const choose = (picked: File | undefined) => {
    if (!picked) return;
    if (!COVER_TYPES.includes(picked.type)) return setProblem("Use a PNG, JPG or WEBP image.");
    setProblem(null);
    onChange(picked);
  };

  const shown = preview ?? savedUrl;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm leading-5 text-gray-900">
        Cover Image
      </label>
      <input
        ref={input}
        id={inputId}
        type="file"
        accept={COVER_TYPES.join(",")}
        className="sr-only"
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          choose(e.dataTransfer.files[0]);
        }}
        className={cn(
          "flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed px-6 py-8 text-center",
          dragging ? "border-primary bg-primary-soft" : "border-gray-300 bg-gray-50",
        )}
      >
        {shown ? (
          // A blob: or Cloudinary URL of unknown size; next/image would need both configured.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown} alt="Cover preview" className="max-h-48 rounded-lg object-contain" />
        ) : (
          <ImageIcon aria-hidden className="size-10 text-slate-500" />
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="h-9 rounded-lg border border-gray-300 bg-white px-4 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
          >
            {shown ? "Change image" : "Choose image"}
          </button>
          {file && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="h-9 rounded-lg px-4 text-sm leading-5 font-semibold text-danger hover:bg-red-50"
            >
              {savedUrl ? "Keep current image" : "Remove"}
            </button>
          )}
        </div>
        <span className="text-sm leading-5 text-slate-500">
          {file ? `${file.name} — uploads when you save` : "or drag it here · PNG, JPG or WEBP"}
        </span>
        {!shown && (
          <span className="text-sm leading-5 text-slate-500">
            A cover is required before the program can be published.
          </span>
        )}
      </div>
      <FormError message={problem} />
    </div>
  );
}

/** Step 1 must be complete before anything can be saved. */
const basicsMissing = (d: ProgramDraft) =>
  !d.schoolId || !d.title.trim() || !d.description.trim() || !(Number(d.durationValue) > 0) || !d.durationUnit;

export function ProgramWizard({
  mode,
  initial,
  programId,
}: {
  mode: "create" | "edit";
  initial: ProgramDraft;
  /** Required in edit mode. */
  programId?: string;
}) {
  const router = useRouter();
  const formId = useId();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(initial);
  const schools = useSchools();
  const [cover, setCover] = useState<File | null>(null);
  // Set once the program exists, so a retry after a failed cover upload updates it instead of creating a second one.
  const [savedId, setSavedId] = useState(programId);
  const schoolTitles = useSchoolProgramTitles(draft.schoolId);
  // Another program in this school with the same name (ignoring case and spaces) — allowed, but easy to confuse (QA, 2026-12-04).
  const normalise = (t: string) => t.trim().replace(/s+/g, " ").toLowerCase();
  const sameName = draft.title.trim()
    ? (schoolTitles.data ?? []).filter((p) => p.id !== (savedId ?? programId) && normalise(p.title) === normalise(draft.title))
    : [];
  const create = useProgramsMutation(createProgram);
  const update = useProgramsMutation(updateProgram);
  const uploadCover = useProgramsMutation(setProgramCover);
  const last = step === steps.length - 1;

  const set =
    <K extends keyof ProgramDraft>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setDraft({ ...draft, [key]: e.target.value });

  const { pending, error, save } = useSaving(async (d: ProgramDraft) => {
    const id = savedId ? await update.mutateAsync({ id: savedId, draft: d }) : await create.mutateAsync(d);
    setSavedId(id);
    if (cover) {
      try {
        await uploadCover.mutateAsync({ programId: id, file: cover });
      } catch (err) {
        throw new ApiError(400, "COVER_NOT_SAVED", `The program was saved, but the cover image wasn't. ${describeError(err).message}`);
      }
    }
    router.push(`/manage-programs/${id}`);
  });

  /** Save from any step — but only once the basic details are filled in. */
  const saveNow = (form: HTMLFormElement | null) => {
    if (basicsMissing(draft)) {
      setStep(0);
      // Let step 1 render, then show the browser's "please fill in" hints.
      requestAnimationFrame(() => form?.reportValidity());
      return;
    }
    void save(draft);
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (last) saveNow(e.currentTarget);
    else setStep(step + 1);
  };

  const title = mode === "create" ? "Create New Program" : "Edit Program";

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} backHref={programId ? `/manage-programs/${programId}` : "/manage-programs"} backLabel="Back" />

      {/* Step progress */}
      <nav aria-label="Program setup steps" className="flex flex-col gap-2">
        <div
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={1}
          aria-valuemax={steps.length}
          aria-valuenow={step + 1}
          aria-valuetext={`Step ${step + 1} of ${steps.length}: ${steps[step]}`}
          className="h-2 overflow-hidden rounded-full bg-white"
        >
          <div
            className="h-full rounded-full bg-success transition-[width]"
            style={{ width: `${((step + 1) / steps.length) * 100}%` }}
          />
        </div>
        <ol className="flex justify-between text-sm leading-5">
          {steps.map((label, i) => (
            <li key={label}>
              <button
                type="button"
                disabled={i > step}
                onClick={() => setStep(i)}
                aria-current={i === step ? "step" : undefined}
                className={cn(
                  "rounded disabled:cursor-default",
                  i === step ? "text-primary" : i < step ? "text-slate-900 hover:underline" : "text-slate-700",
                )}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <form id={formId} onSubmit={submit} className="flex flex-col gap-6">
        <FormError message={error} />

        {step === 0 && (
          <Panel>
            <Field label="School" required>
              {(id) => (
                <Select
                  id={id}
                  required
                  value={draft.schoolId}
                  onChange={set("schoolId")}
                  // The API refuses new programs in an inactive school; keep the current one when editing.
                  options={(schools.data ?? [])
                    .filter((s) => s.status === "Active" || s.id === initial.schoolId)
                    .map((s) => ({ value: s.id, label: s.name }))}
                  placeholder={schools.isPending ? "Loading schools…" : "Select a school"}
                />
              )}
            </Field>
            {schools.isError && <FormError message="Couldn't load schools. Reload the page to try again." />}
            <Field label="Program Title" required>
              {(id) => (
                <TextInput
                  id={id}
                  required
                  value={draft.title}
                  onChange={set("title")}
                  placeholder="Full-Stack Development"
                  aria-describedby={sameName.length ? `${formId}-duplicate-note` : undefined}
                />
              )}
            </Field>
            {sameName.length > 0 && (
              <p
                id={`${formId}-duplicate-note`}
                role="status"
                className="-mt-2 rounded-lg bg-warning-soft px-4 py-3 text-sm leading-5 text-heading"
              >
                {sameName.length === 1 ? "Another program" : `${sameName.length} other programs`} in this school{" "}
                {sameName.length === 1 ? "is" : "are"} already called “{draft.title.trim()}”. Students and admins won&apos;t be able
                to tell them apart — consider a more specific name.
              </p>
            )}
            <Field label="Description" required>
              {(id) => (
                <TextArea
                  id={id}
                  required
                  value={draft.description}
                  onChange={set("description")}
                  placeholder="Brief description of the program"
                />
              )}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Duration" required>
                {(id) => (
                  <TextInput
                    id={id}
                    type="number"
                    min={1}
                    required
                    value={draft.durationValue}
                    onChange={set("durationValue")}
                    placeholder="6"
                  />
                )}
              </Field>
              <Field label="Unit" required>
                {(id) => (
                  <Select
                    id={id}
                    required
                    value={draft.durationUnit}
                    onChange={set("durationUnit")}
                    options={[
                      { value: "Week", label: "Weeks" },
                      { value: "Month", label: "Months" },
                    ]}
                  />
                )}
              </Field>
            </div>
            <CoverPicker savedUrl={initial.coverUrl} file={cover} onChange={setCover} />
          </Panel>
        )}

        {step === 1 && (
          <>
            <Panel>
              <ListEditor
                label="What You'll Get"
                items={draft.whatYoullGet}
                onChange={(whatYoullGet) => setDraft({ ...draft, whatYoullGet })}
              />
            </Panel>
            <Panel>
              <ListEditor
                label="What You'll Learn"
                items={draft.whatYoullLearn}
                onChange={(whatYoullLearn) => setDraft({ ...draft, whatYoullLearn })}
              />
            </Panel>
            <Panel>
              <ListEditor
                label="Expected Outcomes"
                items={draft.outcomes}
                onChange={(outcomes) => setDraft({ ...draft, outcomes })}
              />
            </Panel>
          </>
        )}

        {step === 2 && (
          <Panel>
            <Field label="Program Fee (₦)" required>
              {(id) => (
                <TextInput
                  id={id}
                  required
                  inputMode="numeric"
                  pattern="[0-9,]*"
                  value={draft.fee}
                  onChange={set("fee")}
                  placeholder="150,000"
                />
              )}
            </Field>
            <Field label="Enable Discount" required>
              {(id) => (
                <Select
                  id={id}
                  required
                  value={draft.discountEnabled}
                  onChange={set("discountEnabled")}
                  options={["Yes", "No"]}
                />
              )}
            </Field>
            <Field label="% Discount" required={draft.discountEnabled === "Yes"}>
              {(id) => (
                <TextInput
                  id={id}
                  type="number"
                  min={1}
                  max={100}
                  required={draft.discountEnabled === "Yes"}
                  disabled={draft.discountEnabled !== "Yes"}
                  value={draft.discount}
                  onChange={set("discount")}
                  className="disabled:bg-gray-50"
                />
              )}
            </Field>
          </Panel>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            disabled={pending}
            onClick={(e) => saveNow(e.currentTarget.form)}
            className="h-11 rounded-lg border border-gray-300 bg-white px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {mode === "create" ? "Save as Draft" : "Save Changes"}
          </button>
          <button
            type="submit"
            disabled={pending}
            className="h-11 rounded-lg bg-primary px-6 text-sm leading-5 font-semibold text-white hover:bg-primary/90 disabled:cursor-wait disabled:opacity-70"
          >
            {pending ? "Saving…" : !last ? "Continue" : mode === "create" ? "Create Program" : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
