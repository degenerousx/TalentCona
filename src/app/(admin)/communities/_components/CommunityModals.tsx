"use client";

import { useId, useState } from "react";
import { ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Initial } from "./shared";
import type { Member } from "./data";

const inputClasses =
  "w-full rounded-lg border border-gray-300 px-4 py-2 text-base text-gray-900 placeholder:text-[rgba(58,58,58,0.5)] focus:border-primary focus:outline-none";

function Field({
  label,
  children,
}: {
  label: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm leading-5 text-gray-900">
        {label} *
      </label>
      {children(id)}
    </div>
  );
}

function FormFooter({ formId, submitLabel, onCancel }: { formId: string; submitLabel: string; onCancel: () => void }) {
  return (
    <div className="flex justify-end gap-3">
      <button
        type="button"
        onClick={onCancel}
        className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
      >
        Cancel
      </button>
      <Button type="submit" form={formId} size="md" className="px-6 font-semibold">
        {submitLabel}
      </Button>
    </div>
  );
}

export type CommunityDraft = { name: string; description: string; cover?: string };

/** Create / Edit Community (Figma 293:33615, 293:33555). Mount only while open. */
export function CommunityFormModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: CommunityDraft;
  onClose: () => void;
  onSave: (draft: CommunityDraft) => void;
}) {
  const formId = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [cover, setCover] = useState(initial?.cover);
  const editing = Boolean(initial);
  const submitLabel = editing ? "Update Community" : "Create Community";

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={editing ? "Edit Community" : "Create Community"}
      titleClassName="text-gray-900"
      footer={<FormFooter formId={formId} submitLabel={submitLabel} onCancel={onClose} />}
    >
      <form
        id={formId}
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ name: name.trim(), description: description.trim(), cover });
        }}
      >
        <Field label="Community Name">
          {(id) => (
            <input
              id={id}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full-Stack Development"
              className={`${inputClasses} h-10.5`}
            />
          )}
        </Field>
        <Field label="Description">
          {(id) => (
            <textarea
              id={id}
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the community"
              className={`${inputClasses} h-22.5 resize-none leading-6`}
            />
          )}
        </Field>
        <Field label="Cover Image">
          {(id) => (
            <label
              htmlFor={id}
              className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-gray-300 bg-white px-6 py-10 text-center text-slate-700 hover:border-primary focus-within:border-primary"
            >
              <ImageIcon aria-hidden className="size-12" strokeWidth={1.5} />
              <span className="text-base leading-6 font-medium">
                {cover ?? "Click to upload cover image"}
              </span>
              <span className="text-sm leading-5 font-medium">PNG, JPG up to 10MB</span>
              <input
                id={id}
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                onChange={(e) => setCover(e.target.files?.[0]?.name)}
              />
            </label>
          )}
        </Field>
      </form>
    </Modal>
  );
}

export type ChannelDraft = { name: string; description: string };

/** Create / Edit Channel (Figma 293:33652, 293:33591). Mount only while open. */
export function ChannelFormModal({
  initial,
  onClose,
  onSave,
}: {
  initial?: ChannelDraft;
  onClose: () => void;
  onSave: (draft: ChannelDraft) => void;
}) {
  const formId = useId();
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const editing = Boolean(initial);

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={editing ? "Edit Channel" : "Create Channel"}
      titleClassName="text-gray-900"
      footer={
        <FormFooter formId={formId} submitLabel={editing ? "Update Channel" : "Create Channel"} onCancel={onClose} />
      }
    >
      <form
        id={formId}
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          // Channel names are slugs: "Help Desk" → "help-desk".
          onSave({ name: name.trim().toLowerCase().replace(/\s+/g, "-"), description: description.trim() });
        }}
      >
        <Field label="Channel Name">
          {(id) => (
            <input
              id={id}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="General"
              className={`${inputClasses} h-10.5`}
            />
          )}
        </Field>
        <Field label="Description">
          {(id) => (
            <textarea
              id={id}
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the community"
              className={`${inputClasses} h-22.5 resize-none leading-6`}
            />
          )}
        </Field>
      </form>
    </Modal>
  );
}

/** Manage Member (Figma 293:33458). */
export function ManageMemberModal({
  member,
  onClose,
  onToggleMute,
  onToggleSuspend,
  onRemove,
}: {
  member: Member;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleSuspend: () => void;
  onRemove: () => void;
}) {
  const suspended = member.status === "suspended";
  return (
    <Modal open onClose={onClose} size="sm" title="Manage Member" titleClassName="text-xl leading-7 font-semibold text-gray-900">
      <div className="flex items-center gap-3">
        <Initial name={member.name} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-base leading-6 font-semibold text-gray-900">{member.name}</p>
          <p className="truncate text-sm leading-5 text-gray-500">{member.email}</p>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onToggleMute}
          className="h-10 rounded-lg border border-[#ff8d28] text-base font-medium text-[#ff8d28] hover:bg-orange-50"
        >
          {member.muted ? "Unmute Member" : "Mute Member"}
        </button>
        <button
          type="button"
          onClick={onToggleSuspend}
          className="h-10 rounded-lg bg-[#ff8d28] text-base font-medium text-white hover:bg-[#ff8d28]/90"
        >
          {suspended ? "Reinstate Member" : "Suspend Member"}
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="h-10 rounded-lg bg-[#ff383c] text-base font-medium text-white hover:bg-[#ff383c]/90"
        >
          Remove from Community
        </button>
      </div>
    </Modal>
  );
}
