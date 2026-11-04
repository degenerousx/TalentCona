import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { uploadMedia, type MediaAttachment } from "@/lib/media";
import type { Laptop, LaptopDraft, LaptopStatus, ProgramOption, StorageType } from "./data";

// ---- API shapes (from the Postman example responses) -----------------------

/** GET /devices/admin/laptops items, GET /devices/admin/laptops/:id and archive. */
type ApiLaptop = {
  id: string;
  brand: string;
  name: string;
  model: string;
  processor: string;
  memory: string;
  storage: string;
  storageType: string;
  screenSize: string;
  resolution: string;
  operatingSystem: string;
  /** Price in the currency's minor unit (kobo): ₦1,285,000 → 128500000. */
  priceMinor: number;
  currency: string;
  /** Minor units per major unit (100 for NGN). */
  minorUnit: number;
  suitableForProgramIds: string[];
  suitableForTitles: string[];
  image: { id: string; secureUrl: string; mimeType: string; resourceType: string } | null;
  publicationStatus: "Draft" | "Published" | "Archived";
  createdAt: string;
  updatedAt: string;
};

type ApiPage<T> = { items: T[]; page: number; pageSize: number; total: number; totalPages: number };

/** GET /programs (published programs) items — only the fields we use. */
type ApiProgram = { id: string; title: string };

/** POST /devices/admin/laptops. Specs aren't accepted here — they go in a PATCH after. */
type CreateBody = {
  brand: string;
  model: string;
  name: string;
  /** Major units (naira), unlike `priceMinor` in responses. */
  price: number;
  currency: string;
  suitableForProgramIds: string[];
};

/**
 * PATCH /devices/admin/laptops/:id. Leaving out the image fields keeps the current image.
 * Spec fields are optional, but the backend rejects `""` ("resolution should not be empty").
 */
type UpdateBody = CreateBody & {
  processor?: string;
  memory?: string;
  storage?: string;
  storageType: StorageType;
  screenSize?: string;
  resolution?: string;
  operatingSystem?: string;
  imageAttachment?: ImageAttachment;
  clearImageAttachment?: boolean;
};

/** An uploaded Cloudinary file, as PATCH …/:id expects it. */
type ImageAttachment = MediaAttachment;

/** A change to the cover image, made alongside a save. */
export type ImageChange = { file: File } | { remove: true };

// ---- Mapping ----------------------------------------------------------------

const CURRENCY = "NGN";
/** Max page size the list endpoints allow. */
const PAGE_SIZE = 100;

const STATUS: Record<ApiLaptop["publicationStatus"], LaptopStatus> = {
  Draft: "Draft",
  Published: "Published",
  Archived: "Archived",
};

function toLaptop(l: ApiLaptop): Laptop {
  return {
    id: l.id,
    brand: l.brand ?? "",
    model: l.model ?? "",
    deviceName: l.name ?? "",
    cover: l.image?.secureUrl,
    programIds: l.suitableForProgramIds ?? [],
    amount: l.priceMinor / (l.minorUnit || 100),
    processor: l.processor ?? "",
    ram: l.memory ?? "",
    storage: l.storage ?? "",
    storageType: l.storageType === "HDD" ? "HDD" : "SSD",
    screenSize: l.screenSize ?? "",
    resolution: l.resolution ?? "",
    os: l.operatingSystem ?? "",
    status: STATUS[l.publicationStatus] ?? "Draft",
    updated: l.updatedAt.slice(0, 10),
  };
}

function toCreateBody(d: LaptopDraft): CreateBody {
  return {
    brand: d.brand,
    model: d.model,
    name: d.deviceName,
    price: d.amount,
    currency: CURRENCY,
    suitableForProgramIds: d.programIds,
  };
}

/** Blank spec fields are left out — the backend refuses empty strings. */
const optional = (value: string) => value.trim() || undefined;

function toUpdateBody(d: LaptopDraft): UpdateBody {
  return {
    ...toCreateBody(d),
    processor: optional(d.processor),
    memory: optional(d.ram),
    storage: optional(d.storage),
    storageType: d.storageType,
    screenSize: optional(d.screenSize),
    resolution: optional(d.resolution),
    operatingSystem: optional(d.os),
  };
}

/** Every page of a page-based list. Inventories are small, so the list screen filters client-side. */
async function fetchAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const res = await api<ApiPage<T>>(path, { query: { page, pageSize: PAGE_SIZE } });
    items.push(...res.items);
    if (page >= res.totalPages || res.items.length === 0) return items;
  }
}

// ---- Cover image upload -------------------------------------------------------

/**
 * Upload a cover image for `laptopId` through the shared helper (sign, then
 * straight to Cloudinary); the result is attached with the PATCH. The
 * `LAPTOP_IMAGE` purpose was confirmed on staging on 2026-10-23.
 */
const uploadLaptopImage = (laptopId: string, file: File) =>
  uploadMedia({ purpose: "LAPTOP_IMAGE", context: { laptopId }, file });

// ---- Query keys --------------------------------------------------------------

const keys = {
  all: ["laptops"] as const,
  list: () => ["laptops", "list"] as const,
  detail: (id: string) => ["laptops", "detail", id] as const,
  programs: () => ["laptops", "programs"] as const,
};

// ---- Hooks -------------------------------------------------------------------

export function useLaptopList() {
  return useQuery({
    queryKey: keys.list(),
    queryFn: async () => (await fetchAll<ApiLaptop>("/devices/admin/laptops")).map(toLaptop),
  });
}

export function useLaptop(id: string) {
  return useQuery({
    queryKey: keys.detail(id),
    queryFn: async () => toLaptop(await api<ApiLaptop>(`/devices/admin/laptops/${id}`)),
  });
}

/** Published programs for the "Programs suitable for" picker. Public endpoint — needs no extra privilege. */
export function useProgramOptions() {
  return useQuery({
    queryKey: keys.programs(),
    queryFn: async (): Promise<ProgramOption[]> =>
      (await fetchAll<ApiProgram>("/programs")).map((p) => ({ id: p.id, title: p.title })),
    staleTime: 5 * 60_000,
  });
}

/**
 * A save that failed after the laptop was created. The laptop exists as a
 * draft, so the form should carry on as an edit of `laptopId`.
 */
export class PartialSaveError extends Error {
  constructor(
    readonly laptopId: string,
    error: unknown,
  ) {
    super(error instanceof Error ? error.message : "Couldn't finish saving the laptop.");
    this.name = "PartialSaveError";
  }
}

type SaveInput = {
  /** Omit to create a new laptop. */
  id?: string;
  draft: LaptopDraft;
  /** Publish after saving (no-op if it's already published). */
  publish: boolean;
  /** Current status, so an already-published laptop isn't published again. */
  status?: LaptopStatus;
  /** New cover image to upload, or remove the current one. Omit to leave it as is. */
  image?: ImageChange;
};

/**
 * Add and Edit. Creating takes several calls — the create endpoint only takes
 * the basic details, and the upload needs the laptop's id:
 *   POST /devices/admin/laptops → (sign + upload image) → PATCH …/:id → POST …/:id/publish
 */
export function useSaveLaptop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, draft, publish, status, image }: SaveInput) => {
      const laptopId = id ?? (await api<ApiLaptop>("/devices/admin/laptops", { method: "POST", body: toCreateBody(draft) })).id;
      try {
        const body = toUpdateBody(draft);
        if (image && "file" in image) body.imageAttachment = await uploadLaptopImage(laptopId, image.file);
        else if (image) body.clearImageAttachment = true;
        await api(`/devices/admin/laptops/${laptopId}`, { method: "PATCH", body });
        if (publish && status !== "Published") {
          await api(`/devices/admin/laptops/${laptopId}/publish`, { method: "POST" });
        }
      } catch (err) {
        throw id ? err : new PartialSaveError(laptopId, err);
      }
      return laptopId;
    },
    // Refetch rather than trust mutation responses: create/update/publish examples use an older shape.
    onSettled: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}

export function useArchiveLaptop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/devices/admin/laptops/${id}/archive`, { method: "POST" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}

/** Drafts only — the backend refuses to delete published or archived laptops. */
export function useDeleteLaptop() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api(`/devices/admin/laptops/${id}`, { method: "DELETE" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: keys.all }),
  });
}
