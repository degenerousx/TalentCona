"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { describeError } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { WEEKDAYS, emptySlots, updateAvailability, useUserMutation, type Availability, type WeeklySlots } from "../api";

/**
 * Admin sets a mentor's weekly availability and student capacity
 * (POST /mentorship/admin/mentors/:mentorUserId/availability). No Figma frame.
 *
 * The backend stores 6 slots a day (index 0–5); the docs don't say which
 * hours each covers, so they're labelled Slot 1–6 until the backend confirms.
 */
const SLOTS = [0, 1, 2, 3, 4, 5];
const DAY_LABEL = (d: string) => d.charAt(0) + d.slice(1, 3).toLowerCase();

export default function AvailabilityModal({
  mentorUserId,
  name,
  current,
  onClose,
  onSaved,
}: {
  mentorUserId: string;
  name: string;
  current: Availability | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [slots, setSlots] = useState<WeeklySlots>(() => current?.slots ?? emptySlots());
  const [max, setMax] = useState(current?.maxStudents != null ? String(current.maxStudents) : "");
  const [error, setError] = useState<string | null>(null);
  const save = useUserMutation(updateAvailability);

  const toggle = (day: (typeof WEEKDAYS)[number], slot: number) =>
    setSlots((s) => ({
      ...s,
      [day]: s[day].includes(slot) ? s[day].filter((x) => x !== slot) : [...s[day], slot].sort((a, b) => a - b),
    }));
  const total = WEEKDAYS.reduce((n, d) => n + slots[d].length, 0);

  return (
    <Modal
      open
      size="md"
      title="Mentor Availability"
      titleClassName="text-xl leading-7 font-semibold text-heading"
      subtitle={<p className="mt-1 text-sm text-slate-600">{name}</p>}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-slate-600">{total} slot{total === 1 ? "" : "s"} a week</p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-lg border border-gray-300 px-5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="availability-form"
              disabled={save.isPending}
              className="h-11 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60"
            >
              {save.isPending ? "Saving…" : "Save Availability"}
            </button>
          </div>
        </div>
      }
    >
      <form
        id="availability-form"
        className="flex flex-col gap-5"
        noValidate
        onSubmit={async (e) => {
          e.preventDefault();
          const maxStudents = max.trim() === "" ? null : Number(max);
          if (maxStudents != null && (!Number.isInteger(maxStudents) || maxStudents < 1)) {
            return setError("Maximum students must be a whole number of at least 1.");
          }
          if (maxStudents != null && current && maxStudents < current.currentStudents) {
            return setError(`This mentor already has ${current.currentStudents} students — the maximum can't be lower.`);
          }
          setError(null);
          try {
            await save.mutateAsync({ mentorUserId, slots, maxStudents });
            onSaved();
          } catch (err) {
            setError(describeError(err).message);
          }
        }}
      >
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-danger">
            {error}
          </p>
        )}

        <div className="grid gap-2">
          <label htmlFor="max-students" className="text-sm text-ink">
            Maximum students
          </label>
          <input
            id="max-students"
            inputMode="numeric"
            value={max}
            onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))}
            placeholder="e.g. 20"
            className="h-[42px] w-40 rounded-lg border border-gray-300 px-3 text-sm outline-none focus:border-primary"
          />
          {current && <p className="text-xs text-slate-500">Currently mentoring {current.currentStudents}.</p>}
        </div>

        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm text-ink">Weekly slots</legend>
          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-1 text-center text-sm">
              <thead>
                <tr>
                  <th className="w-14" />
                  {SLOTS.map((s) => (
                    <th key={s} scope="col" className="px-1 text-xs font-normal text-slate-500">
                      Slot {s + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {WEEKDAYS.map((day) => (
                  <tr key={day}>
                    <th scope="row" className="text-left text-sm font-medium text-heading">
                      {DAY_LABEL(day)}
                    </th>
                    {SLOTS.map((s) => {
                      const on = slots[day].includes(s);
                      return (
                        <td key={s}>
                          <button
                            type="button"
                            aria-pressed={on}
                            aria-label={`${DAY_LABEL(day)} slot ${s + 1}`}
                            onClick={() => toggle(day, s)}
                            className={cn(
                              "h-9 w-full min-w-11 rounded-md border text-xs transition-colors",
                              on ? "border-primary bg-primary text-white" : "border-gray-200 bg-white text-slate-400 hover:bg-slate-50",
                            )}
                          >
                            {on ? "✓" : ""}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">
            Each day has 6 slots. Their times aren&apos;t in the API docs yet; students book from the slots set here.
          </p>
        </fieldset>
      </form>
    </Modal>
  );
}
