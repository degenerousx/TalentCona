"use client";

import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { describeError } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { FormError } from "./FormFields";

/** `ids` with `id` moved to index `to`. */
function move(ids: string[], id: string, to: number) {
  const rest = ids.filter((x) => x !== id);
  return [...rest.slice(0, to), id, ...rest.slice(to)];
}

/**
 * A list the admin can put in a new order: drag an item by its handle, or focus
 * the handle and press ↑ / ↓. The new order shows straight away and is saved
 * with `onReorder`; if the save fails, the list goes back and says why.
 * Native drag and drop, no library — it doesn't work on touch screens, which is
 * fine for a desktop admin tool.
 */
export function SortableList<T extends { id: string }>({
  items,
  itemLabel,
  onReorder,
  children,
}: {
  items: T[];
  /** Names the item for screen readers, e.g. its title. */
  itemLabel: (item: T) => string;
  /** Resolves once the list on screen has the saved order. */
  onReorder: (orderedIds: string[]) => Promise<unknown>;
  children: (item: T) => React.ReactNode;
}) {
  const ids = items.map((i) => i.id);
  /** The order on screen while dragging or saving; null = the saved order. */
  const [order, setOrder] = useState<string[] | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  /** Whether the current drag ended with a drop on this list. */
  const dropped = useRef(false);

  // Items added or deleted mid-drag are left out of / appended to the order.
  const shownIds = order ? [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))] : ids;
  const shown = shownIds.map((id) => items.find((i) => i.id === id)!);

  /** Keyboard moves re-render the list; keep focus on the handle that moved. */
  const handles = useRef(new Map<string, HTMLButtonElement>());
  const refocus = useRef<string | null>(null);
  useEffect(() => {
    if (refocus.current) handles.current.get(refocus.current)?.focus();
    refocus.current = null;
  });

  const commit = async (next: string[], movedId: string) => {
    if (next.join() === ids.join()) {
      setOrder(null);
      return;
    }
    setOrder(next);
    setSaving(true);
    setError(null);
    const item = items.find((i) => i.id === movedId);
    setAnnouncement(`${item ? itemLabel(item) : "Item"} moved to position ${next.indexOf(movedId) + 1} of ${next.length}.`);
    try {
      await onReorder(next);
    } catch (err) {
      setError(`The new order wasn't saved: ${describeError(err).message}`);
    } finally {
      setOrder(null);
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <FormError message={error} />
      <ul className="flex flex-col gap-2">
        {shown.map((item, index) => (
          <li
            key={item.id}
            onDragOver={(e) => {
              if (!dragging) return;
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
              if (item.id !== dragging) setOrder((o) => move(o ?? ids, dragging, index));
            }}
            onDrop={(e) => {
              e.preventDefault();
              dropped.current = true;
            }}
            className={cn("flex items-stretch gap-1", dragging === item.id && "opacity-50")}
          >
            {items.length > 1 && (
              <button
                type="button"
                ref={(el) => {
                  if (el) handles.current.set(item.id, el);
                  else handles.current.delete(item.id);
                }}
                // Not `disabled` while saving: that would drop keyboard focus.
                draggable={!saving}
                aria-disabled={saving}
                aria-label={`Reorder ${itemLabel(item)}, position ${index + 1} of ${items.length}. Drag, or press the up or down arrow.`}
                title="Drag to reorder"
                onDragStart={(e) => {
                  e.dataTransfer.effectAllowed = "move";
                  e.dataTransfer.setData("text/plain", item.id); // Firefox won't drag without data
                  const row = e.currentTarget.closest("li");
                  if (row) e.dataTransfer.setDragImage(row, 16, 16);
                  dropped.current = false;
                  setDragging(item.id);
                  setOrder(ids);
                }}
                onDragEnd={() => {
                  setDragging(null);
                  // Dropped outside the list, or Esc: put it back. (Not judged by
                  // dataTransfer.dropEffect — some browsers report "none" after a real drop.)
                  if (dropped.current) void commit(shownIds, item.id);
                  else setOrder(null);
                }}
                onKeyDown={(e) => {
                  const to = e.key === "ArrowUp" ? index - 1 : e.key === "ArrowDown" ? index + 1 : null;
                  if (to === null) return;
                  e.preventDefault();
                  if (saving || to < 0 || to >= shownIds.length) return;
                  refocus.current = item.id;
                  void commit(move(shownIds, item.id, to), item.id);
                }}
                className="grid w-6 shrink-0 cursor-grab place-items-center rounded text-gray-400 hover:bg-gray-100 hover:text-gray-600 active:cursor-grabbing aria-disabled:cursor-wait aria-disabled:opacity-50"
              >
                <GripVertical aria-hidden className="size-4" />
              </button>
            )}
            <div className="min-w-0 flex-1">{children(item)}</div>
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
