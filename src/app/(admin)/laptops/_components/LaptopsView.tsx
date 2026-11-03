"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Archive, ChevronDown, Pencil, Search, Trash2 } from "lucide-react";
import { ButtonLink } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, QueryState } from "@/components/ui/States";
import { cn } from "@/lib/cn";
import { useArchiveLaptop, useDeleteLaptop, useLaptopList } from "./api";
import { formatNaira, specChips, type Laptop, type LaptopStatus } from "./data";

type SortKey = "updated" | "brand" | "amount";

const SORT_LABELS: Record<SortKey, string> = {
  updated: "Last updated",
  brand: "Brand",
  amount: "Amount",
};

const statusStyles: Record<LaptopStatus, string> = {
  Published: "bg-green-100 text-green-800",
  Draft: "bg-gray-100 text-gray-700",
  Archived: "bg-yellow-100 text-yellow-800",
};

/** Figma "Button" filters: slate-50 fill, gray-300 border, small chevron. */
function FilterSelect({
  label,
  prefix,
  value,
  onChange,
  options,
  labels,
}: {
  label: string;
  prefix: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  labels?: Record<string, string>;
}) {
  return (
    <div className="relative">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9.5 w-full appearance-none rounded-lg border border-gray-300 bg-slate-50 pr-8 pl-3 text-sm leading-5 text-slate-700 focus:border-primary focus:outline-none"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {prefix}: {labels?.[o] ?? o}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-slate-700"
      />
    </div>
  );
}

/** Delete is for drafts only; published laptops are archived instead. */
type Confirm = { laptop: Laptop; action: "delete" | "archive" };

/** Laptop inventory table (Figma 293:29070). */
export function LaptopsView() {
  const list = useLaptopList();
  const laptops = useMemo(() => list.data ?? [], [list.data]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [brand, setBrand] = useState("All");
  const [sort, setSort] = useState<SortKey>("updated");
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const brandOptions = useMemo(() => [...new Set(laptops.map((l) => l.brand).filter(Boolean))].sort(), [laptops]);
  const filtered = Boolean(query.trim()) || status !== "All" || brand !== "All";

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return laptops
      .filter(
        (l) =>
          (!q || [l.brand, l.model, l.deviceName, ...specChips(l)].join(" ").toLowerCase().includes(q)) &&
          (status === "All" || l.status === status) &&
          (brand === "All" || l.brand === brand),
      )
      .sort((a, b) =>
        sort === "brand"
          ? a.brand.localeCompare(b.brand)
          : sort === "amount"
            ? a.amount - b.amount
            : b.updated.localeCompare(a.updated),
      );
  }, [laptops, query, status, brand, sort]);

  const columns: Column<Laptop>[] = [
    {
      key: "brand",
      header: "Brand / Model",
      rowHeader: true,
      className: "min-w-40",
      render: (l) => (
        <>
          <span className="block text-sm leading-5 font-semibold text-slate-900">{l.brand}</span>
          <span className="block pt-0.5 text-xs leading-4 text-slate-700">{l.model}</span>
        </>
      ),
    },
    {
      key: "specs",
      header: "Specs",
      className: "min-w-44",
      render: (l) => (
        <span className="flex max-w-47.5 flex-wrap gap-1.5">
          {specChips(l).map((spec) => (
            <span
              key={spec}
              className="rounded border border-gray-300 bg-slate-50 px-2 py-0.5 text-xs leading-4 text-slate-500"
            >
              {spec}
            </span>
          ))}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      render: (l) => <span className="font-semibold text-gray-900">{formatNaira(l.amount)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (l) => (
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs leading-4 font-medium", statusStyles[l.status])}>
          {l.status}
        </span>
      ),
    },
    { key: "updated", header: "Last Updated", render: (l) => <span className="text-gray-600">{l.updated}</span> },
    {
      key: "actions",
      header: "Actions",
      render: (l) => (
        <span className="flex gap-2">
          <Link
            href={`/laptops/${l.id}/edit`}
            aria-label={`Edit ${l.brand} ${l.model}`}
            title="Edit laptop"
            className="grid size-8.5 place-items-center rounded-lg text-blue-600 transition-colors hover:bg-blue-50"
          >
            <Pencil aria-hidden className="size-4.5" />
          </Link>
          {l.status === "Draft" && (
            <button
              type="button"
              aria-label={`Delete ${l.brand} ${l.model}`}
              title="Delete laptop"
              onClick={() => setConfirm({ laptop: l, action: "delete" })}
              className="grid size-8.5 place-items-center rounded-lg text-red-600 transition-colors hover:bg-red-50"
            >
              <Trash2 aria-hidden className="size-4.5" />
            </button>
          )}
          {l.status === "Published" && (
            <button
              type="button"
              aria-label={`Archive ${l.brand} ${l.model}`}
              title="Archive laptop"
              onClick={() => setConfirm({ laptop: l, action: "archive" })}
              className="grid size-8.5 place-items-center rounded-lg text-yellow-700 transition-colors hover:bg-yellow-50"
            >
              <Archive aria-hidden className="size-4.5" />
            </button>
          )}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
        <div className="relative w-full lg:max-w-127.25">
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-700"
          />
          <input
            type="search"
            aria-label="Search laptops"
            placeholder="Search brand, model, SKU..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-9.5 w-full rounded-lg border border-gray-300 bg-slate-50 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-700 focus:border-primary focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 lg:gap-6">
          <FilterSelect
            label="Filter laptops by status"
            prefix="Status"
            value={status}
            onChange={setStatus}
            options={["All", "Published", "Draft", "Archived"]}
          />
          <FilterSelect
            label="Filter laptops by brand"
            prefix="Brand"
            value={brand}
            onChange={setBrand}
            options={["All", ...brandOptions]}
          />
          <FilterSelect
            label="Sort laptops"
            prefix="Sort"
            value={sort}
            onChange={(v) => setSort(v as SortKey)}
            options={["updated", "brand", "amount"]}
            labels={SORT_LABELS}
          />
        </div>
      </div>

      <QueryState
        query={list}
        isEmpty={() => visible.length === 0}
        errorTitle="Couldn't load laptops"
        empty={
          filtered ? (
            <EmptyState icon={Search} title="No laptops found" description="Try changing your search or filters." />
          ) : (
            <EmptyState
              icon={Search}
              title="No laptops found"
              description="Add a laptop to get started."
              action={
                <ButtonLink href="/laptops/new" size="md" className="font-semibold">
                  Add Laptop
                </ButtonLink>
              }
            />
          )
        }
      >
        {() => <DataTable caption="Laptop inventory" columns={columns} rows={visible} rowKey={(l) => l.id} />}
      </QueryState>

      {confirm && <ConfirmModal {...confirm} onClose={() => setConfirm(null)} />}
    </div>
  );
}

function ConfirmModal({ laptop, action, onClose }: Confirm & { onClose: () => void }) {
  const remove = useDeleteLaptop();
  const archive = useArchiveLaptop();
  const mutation = action === "delete" ? remove : archive;
  const name = `${laptop.brand} ${laptop.model}`;

  return (
    <Modal
      open
      size="sm"
      title={action === "delete" ? `Delete ${name}?` : `Archive ${name}?`}
      titleClassName="text-lg leading-7 text-gray-900"
      subtitle={
        <p className="mt-1 text-sm leading-5 text-slate-500">
          {action === "delete"
            ? "This draft will be removed from the inventory. This action cannot be undone."
            : "Students will no longer see this laptop. It stays in the inventory as archived."}
        </p>
      }
      onClose={() => !mutation.isPending && onClose()}
      footer={
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={mutation.isPending}
            className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate(laptop.id, { onSuccess: onClose })}
            className={cn(
              "h-11 rounded-lg px-6 text-sm leading-5 font-semibold text-white disabled:opacity-60",
              action === "delete" ? "bg-danger hover:bg-danger/90" : "bg-primary hover:bg-primary/90",
            )}
          >
            {mutation.isPending
              ? action === "delete"
                ? "Deleting…"
                : "Archiving…"
              : action === "delete"
                ? "Delete Laptop"
                : "Archive Laptop"}
          </button>
        </div>
      }
    >
      <p className="text-sm leading-5 text-slate-700">
        {laptop.deviceName || name} · {formatNaira(laptop.amount)}
      </p>
      {mutation.isError && (
        <p role="alert" className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {mutation.error.message}
        </p>
      )}
    </Modal>
  );
}
