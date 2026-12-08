"use client";

import { useId, useState } from "react";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { ErrorState } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { Initial } from "./shared";
import type { CommunityInput } from "./api";
import type { Member } from "./data";

/*
 * Same modal anatomy as the other modules (see manage-programs FormFields):
 * shared <Modal>, 14px labels with " *", gray-300 inputs with a primary focus
 * ring, and a Cancel + primary action footer.
 */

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

function TextInput({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(control, "h-10.5", className)} {...props} />;
}

function TextArea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} className={cn(control, "resize-y py-2 leading-6", className)} {...props} />;
}

/** Picks the community icon. Shows the chosen file name, or "current icon" when editing one that has one. */
function ImageDrop({ id, file, hasCurrent, onChange }: { id: string; file?: File; hasCurrent: boolean; onChange: (file?: File) => void }) {
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-6 py-10 text-center text-slate-700 focus-within:border-primary hover:bg-gray-50"
    >
      <ImageIcon aria-hidden className="size-10" />
      <span className="text-base leading-6 font-medium">
        {file?.name ?? (hasCurrent ? "Current icon kept — click to replace it" : "Click to upload an icon")}
      </span>
      <span className="text-sm leading-5 font-medium">PNG, JPG or WebP</span>
      <input
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => onChange(e.target.files?.[0] ?? undefined)}
      />
    </label>
  );
}

function ModalActions({
  formId,
  submitLabel,
  onCancel,
  pending = false,
}: {
  formId: string;
  submitLabel: string;
  onCancel: () => void;
  pending?: boolean;
}) {
  return (
    <div className="flex justify-end gap-3">
      <Button variant="secondary" size="md" disabled={pending} onClick={onCancel}>
        Cancel
      </Button>
      <Button type="submit" form={formId} size="md" loading={pending} loadingText="Saving…">
        {submitLabel}
      </Button>
    </div>
  );
}

/** Create / Edit Community (Figma 293:33615, 293:33555). Mount only while open. */
export function CommunityFormModal({
  initial,
  categories,
  pending = false,
  error,
  onClose,
  onSave,
}: {
  /** The community being edited; leave out to create one. */
  initial?: { name: string; description: string; category: string; hasIcon: boolean };
  /** Existing categories, offered as suggestions. */
  categories: string[];
  pending?: boolean;
  error?: unknown;
  onClose: () => void;
  onSave: (input: CommunityInput) => void;
}) {
  const formId = useId();
  const listId = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [icon, setIcon] = useState<File>();
  const editing = Boolean(initial);

  return (
    <Modal
      open
      size="md"
      title={editing ? "Edit Community" : "Create Community"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions
          formId={formId}
          onCancel={onClose}
          pending={pending}
          submitLabel={editing ? "Update Community" : "Create Community"}
        />
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: name.trim(), description: description.trim(), category: category.trim(), icon });
        }}
      >
        <Field label="Community Name" required>
          {(id) => (
            <TextInput id={id} required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full-Stack Development" />
          )}
        </Field>
        <Field label="Description" required>
          {(id) => (
            <TextArea id={id} required value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief description of the community" />
          )}
        </Field>
        <Field label="Category" required>
          {(id) => (
            <>
              <TextInput id={id} required list={listId} value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Programming" />
              <datalist id={listId}>
                {categories.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </>
          )}
        </Field>
        <Field label="Icon">
          {(id) => <ImageDrop id={id} file={icon} hasCurrent={!!initial?.hasIcon} onChange={setIcon} />}
        </Field>
      </form>
      {error ? <ErrorState error={error} title={editing ? "Couldn't update the community" : "Couldn't create the community"} /> : null}
    </Modal>
  );
}

export type ChannelDraft = { name: string; description: string };

/** Create / Edit Channel (Figma 293:33652, 293:33591). Mount only while open. */
export function ChannelFormModal({
  initial,
  onClose,
  onSave,
  pending = false,
  error,
}: {
  initial?: ChannelDraft;
  onClose: () => void;
  onSave: (draft: ChannelDraft) => void;
  pending?: boolean;
  error?: unknown;
}) {
  const formId = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const editing = Boolean(initial);

  return (
    <Modal
      open
      size="md"
      title={editing ? "Edit Channel" : "Create Channel"}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={
        <ModalActions formId={formId} onCancel={onClose} pending={pending} submitLabel={editing ? "Update Channel" : "Create Channel"} />
      }
    >
      {error ? <ErrorState error={error} title="Couldn't save channel" /> : null}
      <form
        id={formId}
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          // Channel names are slugs: "Help Desk" → "help-desk".
          onSave({ name: name.trim().toLowerCase().replace(/\s+/g, "-"), description: description.trim() });
        }}
      >
        <Field label="Channel Name" required>
          {(id) => (
            <TextInput id={id} required value={name} onChange={(e) => setName(e.target.value)} placeholder="General" />
          )}
        </Field>
        <Field label="Description" required>
          {(id) => (
            <TextArea
              id={id}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the channel"
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

const memberAction = "h-11 w-full rounded-lg px-6 text-sm leading-5 font-semibold transition-colors";

/** Manage Member (Figma 293:33458). */
export function ManageMemberModal({
  member,
  onClose,
  onToggleMute,
  onToggleSuspend,
  onRemove,
  pending = false,
  error,
}: {
  member: Member;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleSuspend: () => void;
  onRemove: () => void;
  pending?: boolean;
  error?: unknown;
}) {
  const suspended = member.status === "suspended";
  return (
    <Modal open size="sm" title="Manage Member" titleClassName="text-lg leading-7 text-gray-900" onClose={onClose}>
      <div className="flex items-center gap-3">
        <Initial name={member.name} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-base leading-6 font-semibold text-gray-900">{member.name}</p>
          <p className="truncate text-sm leading-5 text-gray-500">{member.email}</p>
        </div>
      </div>
      {error ? <ErrorState error={error} title="Couldn't update member" /> : null}
      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={onToggleMute}
          className={cn(memberAction, "border border-[#ff8d28] text-[#ff8d28] hover:bg-orange-50")}
        >
          {member.muted ? "Unmute Member" : "Mute Member"}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={onToggleSuspend}
          className={cn(memberAction, "bg-[#ff8d28] text-white hover:bg-[#ff8d28]/90")}
        >
          {suspended ? "Reinstate Member" : "Suspend Member"}
        </button>
        <button type="button" onClick={onRemove} disabled={pending} className={cn(memberAction, "bg-danger text-white hover:bg-danger/90")}>
          Remove from Community
        </button>
      </div>
    </Modal>
  );
}

export function JoinRequestRejectModal({
  name,
  onClose,
  onReject,
  pending = false,
  error,
}: {
  name: string;
  onClose: () => void;
  onReject: (feedback: string) => void;
  pending?: boolean;
  error?: unknown;
}) {
  const formId = useId();
  const [feedback, setFeedback] = useState("");

  return (
    <Modal
      open
      size="md"
      title={`Reject ${name}'s request`}
      titleClassName="text-gray-900"
      onClose={onClose}
      footer={<ModalActions formId={formId} onCancel={onClose} pending={pending} submitLabel="Reject Request" />}
    >
      {error ? <ErrorState error={error} title="Couldn't reject join request" /> : null}
      <form
        id={formId}
        onSubmit={(event) => {
          event.preventDefault();
          onReject(feedback.trim());
        }}
        className="flex flex-col gap-2"
      >
        <label htmlFor={`${formId}-feedback`} className="text-sm text-gray-900">Feedback</label>
        <TextArea
          id={`${formId}-feedback`}
          required
          value={feedback}
          onChange={(event) => setFeedback(event.target.value)}
          placeholder="Explain why this request is being rejected"
        />
      </form>
    </Modal>
  );
}
