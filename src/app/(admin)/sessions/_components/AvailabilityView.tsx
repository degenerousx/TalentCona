"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button, ButtonLink } from "@/components/ui/Button";
import { LoadingState, QueryState } from "@/components/ui/States";
import { SLOT_BLOCKS, useMyAvailability, useSaveAvailability } from "./api";
import { WEEK_DAYS, type WeekDay, type WeeklyAvailability } from "./data";

/**
 * "My availability": the weekly times a program advisor can take sessions.
 * Students book, and the admin reschedules, within these times. No Figma
 * design yet — a plain day × time-block grid.
 */

const dayLabel = (day: WeekDay) => day[0].toUpperCase() + day.slice(1);

const same = (a: WeeklyAvailability, b: WeeklyAvailability) =>
  WEEK_DAYS.every((d) => a[d].length === b[d].length && a[d].every((s, i) => s === b[d][i]));

function Editor({ saved, save }: { saved: WeeklyAvailability; save: ReturnType<typeof useSaveAvailability> }) {
  const [week, setWeek] = useState(saved);
  const changed = !same(week, saved);

  const toggle = (day: WeekDay, slot: number) => {
    save.reset();
    setWeek((w) => ({
      ...w,
      [day]: w[day].includes(slot) ? w[day].filter((s) => s !== slot) : [...w[day], slot].sort((a, b) => a - b),
    }));
  };

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate(week);
      }}
    >
      <section className="flex flex-col gap-5 rounded-[14px] border border-gray-200 bg-white p-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-base leading-6 text-slate-900">Weekly availability</h2>
          <p className="text-sm leading-5 text-slate-600">
            Pick the times you can take sessions. Students book, and you reschedule, within these times.
          </p>
        </div>
        <ul className="flex flex-col divide-y divide-gray-100">
          {WEEK_DAYS.map((day) => (
            <li key={day} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 md:flex-row md:items-center">
              <p id={`day-${day}`} className="w-28 shrink-0 text-sm leading-5 font-medium text-slate-900">
                {dayLabel(day)}
              </p>
              <div role="group" aria-labelledby={`day-${day}`} className="flex flex-wrap gap-2">
                {SLOT_BLOCKS.map((label, slot) => {
                  const on = week[day].includes(slot);
                  return (
                    <button
                      key={label}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(day, slot)}
                      className={cn(
                        "flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs leading-4",
                        on
                          ? "border-primary bg-primary text-white"
                          : "border-gray-300 bg-white text-slate-700 hover:bg-primary-soft",
                      )}
                    >
                      {on && <Check aria-hidden className="size-3.5" />}
                      {label}
                    </button>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {save.error && (
          <p role="alert" className="mr-auto text-sm leading-5 text-[#d72836]">
            Couldn&apos;t save your availability. {save.error.message}
          </p>
        )}
        {save.isSuccess && !changed && (
          <p role="status" className="mr-auto text-sm leading-5 text-success">
            Availability saved.
          </p>
        )}
        <Button variant="outline" disabled={!changed || save.isPending} onClick={() => setWeek(saved)}>
          Undo changes
        </Button>
        <Button type="submit" disabled={!changed || save.isPending}>
          {save.isPending ? "Saving…" : "Save availability"}
        </Button>
      </div>
    </form>
  );
}

export function AvailabilityView() {
  const availability = useMyAvailability();
  // Up here so "Availability saved." survives the form starting over.
  const save = useSaveAvailability();
  return (
    <div className="flex flex-col gap-6">
      <ButtonLink href="/sessions" variant="outline" className="self-start">
        Back to sessions
      </ButtonLink>
      <QueryState
        query={availability}
        loading={<LoadingState variant="block" label="Loading your availability…" />}
        errorTitle="Couldn't load your availability"
      >
        {/* Keyed on the saved week so the form starts over from what the server has after a save. */}
        {(saved) => <Editor key={JSON.stringify(saved)} saved={saved} save={save} />}
      </QueryState>
    </div>
  );
}
