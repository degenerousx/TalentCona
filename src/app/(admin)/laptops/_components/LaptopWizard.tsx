"use client";

import { useEffect, useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, ImageIcon } from "lucide-react";
import { ErrorState, LoadingState } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { useProgramOptions, type DuplicateLaptop, type ImageChange } from "./api";
import { brands, processors, type LaptopDraft, type LaptopStatus, type StorageType } from "./data";

/**
 * "Add Laptop" / "Edit Laptop" — two steps with a progress bar
 * (Figma 293:29293, 293:29967 and the Edit variants 293:29630, 293:30298).
 */

const steps = ["Basic Details", "Specifications"] as const;

const control =
  "w-full rounded-lg border border-gray-300 bg-white px-4 text-base leading-5 text-ink placeholder:text-ink/50 focus:border-primary focus:ring-2 focus:ring-primary/20 focus:outline-none";

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm leading-5 text-gray-900">
        {label}
        {required && " *"}
      </label>
      {children(id)}
    </div>
  );
}

function Select({
  options,
  placeholder,
  className,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { options: string[]; placeholder: string }) {
  // A value saved through the API may not be in the preset list — keep it selectable.
  const value = typeof props.value === "string" ? props.value : "";
  if (value && !options.includes(value)) options = [value, ...options];
  return (
    <div className="relative">
      <select className={cn(control, "h-10.25 appearance-none pr-10", className)} {...props}>
        {/* Disabled so the placeholder can't be picked as if it were a value. */}
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-slate-900"
      />
    </div>
  );
}

const COVER_TYPES = ["image/png", "image/jpeg"];
const COVER_MAX_BYTES = 10 * 1024 * 1024;

/**
 * Cover image picker. The file is only uploaded when the laptop is saved
 * (the upload needs the laptop's id) — see `useSaveLaptop`.
 */
function CoverDrop({
  id,
  saved,
  change,
  onChange,
}: {
  id: string;
  /** URL of the image already on the laptop. */
  saved?: string;
  change?: ImageChange;
  onChange: (change: ImageChange | undefined) => void;
}) {
  const [problem, setProblem] = useState<string>();
  const file = change && "file" in change ? change.file : undefined;
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file]);
  useEffect(() => () => void (preview && URL.revokeObjectURL(preview)), [preview]);

  const shown = preview ?? (change ? undefined : saved);

  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-6 py-10 text-center text-slate-700 focus-within:border-primary hover:border-primary"
      >
        {shown ? (
          // eslint-disable-next-line @next/next/no-img-element -- local preview or Cloudinary URL
          <img src={shown} alt="Cover image preview" className="max-h-40 rounded-lg object-contain" />
        ) : (
          <ImageIcon aria-hidden className="size-12" strokeWidth={1.5} />
        )}
        <span className="text-base leading-6 font-medium">
          {file ? file.name : shown ? "Current cover image" : "Click to upload cover image"}
        </span>
        <span className="text-sm leading-5 font-medium">{shown ? "Click to replace" : "PNG, JPG up to 10MB"}</span>
        <input
          id={id}
          type="file"
          accept={COVER_TYPES.join(",")}
          className="sr-only"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = ""; // so picking the same file again still fires
            if (!picked) return;
            if (!COVER_TYPES.includes(picked.type)) return setProblem("Choose a PNG or JPG image.");
            if (picked.size > COVER_MAX_BYTES) return setProblem("The image must be 10MB or smaller.");
            setProblem(undefined);
            onChange({ file: picked });
          }}
        />
      </label>
      {problem && (
        <p role="alert" className="text-sm text-red-700">
          {problem}
        </p>
      )}
      {(file || (saved && !change)) && (
        <button
          type="button"
          onClick={() => onChange(file ? undefined : { remove: true })}
          className="self-start text-sm font-semibold text-primary hover:underline"
        >
          {file ? "Undo" : "Remove image"}
        </button>
      )}
      {change && "remove" in change && (
        <button
          type="button"
          onClick={() => onChange(undefined)}
          className="self-start text-sm font-semibold text-primary hover:underline"
        >
          Keep current image
        </button>
      )}
    </div>
  );
}

/** "Programs suitable for" — published programs from the API; a laptop can suit several. */
function ProgramPicker({ value, onChange }: { value: string[]; onChange: (ids: string[]) => void }) {
  const programs = useProgramOptions();
  if (programs.isError) {
    return (
      <ErrorState
        error={programs.error}
        title="Couldn't load programs"
        onRetry={() => void programs.refetch()}
        retrying={programs.isFetching}
      />
    );
  }
  if (!programs.data) return <LoadingState variant="inline" label="Loading programs…" />;

  const known = new Set(programs.data.map((p) => p.id));
  // Programs saved on the laptop that aren't published any more — keep them visible so saving doesn't drop them silently.
  const unknown = value.filter((id) => !known.has(id));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);

  return (
    <div className="flex max-h-56 flex-col gap-1 overflow-y-auto rounded-lg border border-gray-300 bg-white p-2">
      {[...programs.data, ...unknown.map((id) => ({ id, title: "Unpublished program" }))].map((p) => (
        <label
          key={p.id}
          className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-base leading-5 text-ink hover:bg-slate-50"
        >
          <input
            type="checkbox"
            checked={value.includes(p.id)}
            onChange={() => toggle(p.id)}
            className="size-4 accent-primary"
          />
          {p.title}
        </label>
      ))}
      {programs.data.length === 0 && <p className="px-2 py-1.5 text-sm text-slate-500">No published programs yet.</p>}
    </div>
  );
}

export function LaptopWizard({
  mode,
  initial,
  status,
  onSave,
  saving,
  error,
  duplicate,
}: {
  mode: "create" | "edit";
  initial: LaptopDraft;
  /** Current status when editing (or after a partly failed create). */
  status?: LaptopStatus;
  /** `publish`: the primary button; otherwise "Save as Draft" / "Save Changes". Resolves once saved. */
  onSave: (draft: LaptopDraft, publish: boolean, image?: ImageChange) => Promise<unknown>;
  saving: boolean;
  /** Backend message from the last failed save. */
  error?: string;
  /** The existing listing the last save was refused for matching exactly. */
  duplicate?: DuplicateLaptop;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(initial);
  const [draftError, setDraftError] = useState(false);
  const [coverError, setCoverError] = useState(false);
  const [image, setImage] = useState<ImageChange>();
  const last = step === steps.length - 1;
  const title = mode === "create" ? "Add Laptop" : "Edit Laptop";
  // Published laptops can't go back to draft (there's no unpublish endpoint).
  const secondaryLabel = status === "Published" ? null : status === "Archived" ? "Save Changes" : "Save as Draft";
  const primaryLabel = !last ? "Continue" : status === "Published" ? "Save Changes" : "Publish Laptop";

  const set =
    <K extends keyof LaptopDraft>(key: K) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setDraft({ ...draft, [key]: e.target.value });

  const finish = (publish: boolean) => {
    onSave(draft, publish, image).then(
      () => router.push("/laptops"),
      () => {}, // shown through `error`
    );
  };

  // The create endpoint needs every Basic Details field except the cover.
  const missing = [
    !draft.brand && "Brand",
    !draft.model && "Model",
    !draft.deviceName && "Device Name",
    !draft.amount && "Amount",
    !draft.programIds.length && "Programs suitable for",
  ].filter((f): f is string => Boolean(f));

  // Publishing also needs a cover image (staging, 2026-11-11: a laptop with every
  // spec but no image is refused with a bare "Laptop cannot be published.").
  const hasCover = image ? "file" in image : !!draft.cover;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step === 0 && missing.length) {
      setDraftError(true);
      return;
    }
    if (last && !hasCover) {
      setCoverError(true);
      return;
    }
    if (last) finish(true);
    else setStep(step + 1);
  };

  const saveDraft = () => {
    if (missing.length) {
      setDraftError(true);
      setStep(0);
      return;
    }
    finish(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[28px] leading-[1.3] font-bold text-slate-900 sm:text-[32px]">
        <Link
          href="/laptops"
          className="inline-flex items-center gap-2 rounded hover:text-primary"
          aria-label={`Back to Laptops — ${title}`}
        >
          <ArrowLeft aria-hidden className="size-7" />
          {title}
        </Link>
      </h1>

      {/* Step progress */}
      <nav aria-label="Laptop setup steps" className="flex flex-col gap-2">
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
            style={{ width: step === 0 ? "24%" : "100%" }}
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
                  i === step ? "text-primary" : i < step ? "text-slate-900 hover:underline" : "text-slate-900",
                )}
              >
                {label}
              </button>
            </li>
          ))}
        </ol>
      </nav>

      <form onSubmit={submit} className="flex flex-col gap-6">
        <div className="flex flex-col gap-5 rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          {step === 0 ? (
            <>
              <Field label="Brand" required>
                {(id) => (
                  <Select
                    id={id}
                    required
                    value={draft.brand}
                    onChange={set("brand")}
                    options={brands}
                    placeholder="Select a brand"
                  />
                )}
              </Field>
              <Field label="Model" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={draft.model}
                    onChange={set("model")}
                    placeholder="XPS 13 Plus"
                    className={cn(control, "h-10.5")}
                  />
                )}
              </Field>
              <Field label="Device Name" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={draft.deviceName}
                    onChange={set("deviceName")}
                    placeholder="e.g. XPS 13 Plus — Graphite"
                    className={cn(control, "h-10.5")}
                  />
                )}
              </Field>
              <Field label="Cover Image (required to publish)">
                {(id) => <CoverDrop id={id} saved={draft.cover} change={image} onChange={setImage} />}
              </Field>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm leading-5 text-gray-900">Programs suitable for *</legend>
                <ProgramPicker value={draft.programIds} onChange={(programIds) => setDraft({ ...draft, programIds })} />
              </fieldset>
              <Field label="Amount" required>
                {(id) => (
                  <div className="flex h-9.5 overflow-hidden rounded-lg border border-gray-300 bg-white focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
                    <span aria-hidden className="grid place-items-center border-r border-gray-300 px-3 text-sm text-slate-700">
                      ₦
                    </span>
                    <input
                      id={id}
                      required
                      inputMode="numeric"
                      aria-label="Amount in naira"
                      placeholder="1,285,000"
                      value={draft.amount ? draft.amount.toLocaleString("en-NG") : ""}
                      onChange={(e) => setDraft({ ...draft, amount: Number(e.target.value.replace(/\D/g, "")) })}
                      className="min-w-0 flex-1 px-3 text-sm text-slate-900 placeholder:text-gray-300 focus:outline-none"
                    />
                  </div>
                )}
              </Field>
            </>
          ) : (
            <>
              <Field label="Processor" required>
                {(id) => (
                  <Select
                    id={id}
                    required
                    value={draft.processor}
                    onChange={set("processor")}
                    options={processors}
                    placeholder="Select a processor"
                  />
                )}
              </Field>
              <Field label="RAM" required>
                {(id) => (
                  <input id={id} required value={draft.ram} onChange={set("ram")} placeholder="16GB" className={cn(control, "h-10.5")} />
                )}
              </Field>
              <Field label="Storage" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={draft.storage}
                    onChange={set("storage")}
                    placeholder="512GB"
                    className={cn(control, "h-10.5")}
                  />
                )}
              </Field>
              <fieldset className="flex flex-col gap-2">
                <legend className="mb-2 text-sm leading-5 text-gray-900">Storage Type *</legend>
                <div className="grid w-full max-w-143.5 grid-cols-2 overflow-hidden rounded-lg border border-gray-300">
                  {(["SSD", "HDD"] as StorageType[]).map((type) => (
                    <label
                      key={type}
                      className={cn(
                        "cursor-pointer py-2 text-center text-sm leading-5 font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-primary/40",
                        draft.storageType === type ? "bg-primary text-white" : "bg-white text-slate-700 hover:bg-slate-50",
                      )}
                    >
                      <input
                        type="radio"
                        name="storageType"
                        value={type}
                        checked={draft.storageType === type}
                        onChange={() => setDraft({ ...draft, storageType: type })}
                        className="sr-only"
                      />
                      {type}
                    </label>
                  ))}
                </div>
              </fieldset>
              {/* Required to publish ("Laptop cannot be published" otherwise); drafts may leave them blank. */}
              <Field label="Screen Size" required>
                {(id) => (
                  <input id={id} required value={draft.screenSize} onChange={set("screenSize")} placeholder='13.4"' className={cn(control, "h-10.5")} />
                )}
              </Field>
              <Field label="Resolution" required>
                {(id) => (
                  <input
                    id={id}
                    required
                    value={draft.resolution}
                    onChange={set("resolution")}
                    placeholder="1920 × 1200"
                    className={cn(control, "h-10.5")}
                  />
                )}
              </Field>
              <Field label="Operating System" required>
                {(id) => (
                  <input id={id} required value={draft.os} onChange={set("os")} placeholder="Windows 11 Pro" className={cn(control, "h-10.5")} />
                )}
              </Field>
            </>
          )}
        </div>

        {/* Next to the buttons, so it's seen where the admin clicked. Updates as fields are filled in. */}
        {draftError && missing.length > 0 && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            To save, fill in: {missing.join(", ")}.
          </p>
        )}
        {coverError && !hasCover && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            {status === "Published" ? "A published laptop needs a cover image." : "To publish, add a cover image."}{" "}
            <button type="button" onClick={() => setStep(0)} className="font-semibold underline">
              Go to Basic Details
            </button>
            {secondaryLabel && ` or use ${secondaryLabel} to keep it without one.`}
          </p>
        )}
        {duplicate && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            This laptop already exists ({duplicate.status.toLowerCase()}): every detail matches{" "}
            <Link href={`/laptops/${duplicate.id}/edit`} className="font-semibold underline">
              {duplicate.label}
            </Link>
            . Change something, or edit that listing instead.
          </p>
        )}
        {error && !duplicate && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          {secondaryLabel && (
            <button
              type="button"
              onClick={saveDraft}
              disabled={saving}
              className="h-11 rounded-lg border border-gray-300 bg-white px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
            >
              {secondaryLabel}
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="h-11 rounded-lg bg-primary px-6 text-sm leading-5 font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {saving && last ? "Saving…" : primaryLabel}
          </button>
        </div>
      </form>
    </div>
  );
}
