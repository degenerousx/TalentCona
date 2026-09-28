"use client";

import { useMemo, useState, type FormEvent } from "react";
import { ChevronDown, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { Pill } from "@/components/ui/Pill";
import { SearchInput } from "@/components/ui/Toolbar";
import { cn } from "@/lib/cn";
import { laptops as initialLaptops, type LaptopItem, type LaptopStatus } from "./data";

type SortKey = "updated" | "brand" | "amount";

const SORT_LABELS: Record<SortKey, string> = {
  updated: "Last updated",
  brand: "Brand",
  amount: "Amount",
};

const today = () => new Date().toISOString().slice(0, 10);

/** Figma "Dropdown": gray-300 border, 10px radius, chevron on the right. */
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
    <div className="relative min-w-[150px]">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-[42px] w-full appearance-none rounded-[10px] border border-gray-300 bg-white pr-10 pl-3 text-sm leading-5 text-slate-700"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {prefix}: {labels?.[o] ?? o}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-slate-900"
      />
    </div>
  );
}

const control =
  "h-11 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-slate-900 focus:border-accent focus:outline-none";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2 text-sm leading-5 font-semibold text-slate-900">
      {label}
      {children}
    </label>
  );
}

/** Add / edit form. Uncontrolled inputs — the modal remounts per laptop. */
function LaptopForm({
  laptop,
  onSave,
}: {
  laptop?: LaptopItem;
  onSave: (data: Omit<LaptopItem, "id" | "updated">) => void;
}) {
  const [status, setStatus] = useState<LaptopStatus>(laptop?.status ?? "Pending");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      brand: String(data.get("brand")),
      model: String(data.get("model")),
      specs: String(data.get("specs"))
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
      amount: Number(data.get("amount")),
      status,
    });
  }

  return (
    <form id="laptop-form" onSubmit={submit} className="flex flex-col gap-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Brand">
          <input required name="brand" defaultValue={laptop?.brand} placeholder="e.g. Dell" className={control} />
        </Field>
        <Field label="Model">
          <input
            required
            name="model"
            defaultValue={laptop?.model}
            placeholder="e.g. XPS 13 Plus"
            className={control}
          />
        </Field>
      </div>
      <Field label="Specifications">
        <input
          required
          name="specs"
          defaultValue={laptop?.specs.join(", ")}
          placeholder="i7-1360P, 16GB, 512GB SSD"
          className={control}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount ($)">
          <input
            required
            type="number"
            min={1}
            name="amount"
            defaultValue={laptop?.amount}
            placeholder="500"
            className={control}
          />
        </Field>
        <Field label="Status">
          <div className="relative">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as LaptopStatus)}
              className={cn(control, "appearance-none pr-10 font-normal")}
            >
              <option value="Published">Published</option>
              <option value="Pending">Pending</option>
            </select>
            <ChevronDown
              aria-hidden
              className="pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-slate-900"
            />
          </div>
        </Field>
      </div>
    </form>
  );
}

function ActionButton({
  label,
  className,
  onClick,
  children,
}: {
  label: string;
  className: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn("grid size-9 place-items-center rounded-lg transition-colors", className)}
    >
      {children}
    </button>
  );
}

export function LaptopsView() {
  const [items, setItems] = useState(initialLaptops);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [brand, setBrand] = useState("All");
  const [sort, setSort] = useState<SortKey>("updated");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<LaptopItem | null>(null);
  const [deleting, setDeleting] = useState<LaptopItem | null>(null);

  const brands = useMemo(() => [...new Set(items.map((i) => i.brand))], [items]);

  const visible = useMemo(
    () =>
      items
        .filter((item) => {
          const term = `${item.brand} ${item.model} ${item.specs.join(" ")}`.toLowerCase();
          return (
            term.includes(query.toLowerCase()) &&
            (status === "All" || item.status === status) &&
            (brand === "All" || item.brand === brand)
          );
        })
        .sort((a, b) =>
          sort === "brand"
            ? a.brand.localeCompare(b.brand)
            : sort === "amount"
              ? a.amount - b.amount
              : b.updated.localeCompare(a.updated),
        ),
    [items, query, status, brand, sort],
  );

  const columns: Column<LaptopItem>[] = [
    {
      key: "brand",
      header: "Brand / Model",
      rowHeader: true,
      className: "min-w-[170px]",
      render: (l) => (
        <>
          <span className="block text-sm leading-5 font-bold text-gray-900">{l.brand}</span>
          <span className="mt-1 block text-xs leading-4 text-slate-500">{l.model}</span>
        </>
      ),
    },
    {
      key: "specs",
      header: "Specs",
      className: "min-w-[190px]",
      render: (l) => (
        <span className="flex max-w-[190px] flex-wrap gap-1.5">
          {l.specs.map((spec) => (
            <span
              key={spec}
              className="rounded border border-gray-200 bg-gray-50 px-2 py-1 text-[11px] leading-none text-slate-700"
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
      render: (l) => <span className="font-bold text-gray-900">${l.amount.toLocaleString()}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (l) => <Pill tone={l.status === "Published" ? "success" : "warning"}>{l.status}</Pill>,
    },
    { key: "updated", header: "Last Updated", render: (l) => <span className="text-slate-500">{l.updated}</span> },
    {
      key: "actions",
      header: "Actions",
      render: (l) => (
        <span className="flex gap-2">
          <ActionButton label="Edit laptop" className="text-info hover:bg-info-soft" onClick={() => setEditing(l)}>
            <Pencil aria-hidden className="size-[18px]" />
          </ActionButton>
          <ActionButton label="Delete laptop" className="text-danger hover:bg-red-50" onClick={() => setDeleting(l)}>
            <Trash2 aria-hidden className="size-[18px]" />
          </ActionButton>
        </span>
      ),
    },
  ];

  const save = (data: Omit<LaptopItem, "id" | "updated">) => {
    if (editing) {
      setItems((list) => list.map((i) => (i.id === editing.id ? { ...i, ...data, updated: today() } : i)));
      setEditing(null);
    } else {
      setItems((list) => [...list, { ...data, id: Date.now(), updated: today() }]);
      setAdding(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="w-full xl:max-w-[510px]">
          <SearchInput
            label="Search laptops"
            placeholder="Search brand, model, SKU..."
            value={query}
            onChange={setQuery}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <FilterSelect
            label="Filter laptops by status"
            prefix="Status"
            value={status}
            onChange={setStatus}
            options={["All", "Published", "Pending"]}
          />
          <FilterSelect
            label="Filter laptops by brand"
            prefix="Brand"
            value={brand}
            onChange={setBrand}
            options={["All", ...brands]}
          />
          <FilterSelect
            label="Sort laptops"
            prefix="Sort"
            value={sort}
            onChange={(v) => setSort(v as SortKey)}
            options={["updated", "brand", "amount"]}
            labels={SORT_LABELS}
          />
          <Button
            size="md"
            icon={<Plus aria-hidden className="size-5" />}
            className="font-semibold"
            onClick={() => setAdding(true)}
          >
            Add Laptop
          </Button>
        </div>
      </div>

      {visible.length ? (
        <DataTable caption="Laptop inventory" columns={columns} rows={visible} rowKey={(l) => String(l.id)} />
      ) : (
        <Card className="flex min-h-48 flex-col items-center justify-center gap-1 text-center" flat>
          <Search aria-hidden className="mb-2 size-7 text-muted" />
          <p className="text-sm leading-5 font-semibold text-gray-900">No laptops found</p>
          <p className="text-sm leading-5 text-slate-500">Try changing your search or filters.</p>
        </Card>
      )}

      {(adding || editing) && (
        <Modal
          open
          size="md"
          title={editing ? "Edit Laptop" : "Add Laptop"}
          subtitle={editing ? "Update the laptop details below." : "Add a laptop to the inventory."}
          onClose={() => (editing ? setEditing(null) : setAdding(false))}
          footer={
            <div className="flex justify-end">
              <Button type="submit" form="laptop-form" size="md" className="px-6 font-semibold">
                {editing ? "Save Changes" : "Add Laptop"}
              </Button>
            </div>
          }
        >
          <LaptopForm laptop={editing ?? undefined} onSave={save} />
        </Modal>
      )}

      {deleting && (
        <Modal
          open
          size="sm"
          title={`Delete ${deleting.brand} ${deleting.model}?`}
          titleClassName="text-lg leading-7 text-gray-900"
          subtitle="This laptop will be permanently removed from the inventory. This action cannot be undone."
          onClose={() => setDeleting(null)}
          footer={
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="h-11 rounded-lg border border-gray-300 px-6 text-sm leading-5 font-semibold text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setItems((list) => list.filter((i) => i.id !== deleting.id));
                  setDeleting(null);
                }}
                className="h-11 rounded-lg bg-danger px-6 text-sm leading-5 font-semibold text-white hover:bg-danger/90"
              >
                Delete Laptop
              </button>
            </div>
          }
        >
          <span className="sr-only">Confirm deletion</span>
        </Modal>
      )}
    </div>
  );
}
