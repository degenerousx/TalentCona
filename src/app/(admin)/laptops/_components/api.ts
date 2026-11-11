import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api";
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
type ImageAttachment = { publicId: string; url: string; mimeType: string; bytes: number };

/** POST /media/sign-upload → everything Cloudinary needs to accept one upload. */
type SignedUpload = {
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  overwrite: boolean;
  uploadType: string;
  uploadUrl: string;
  maxBytes: number;
  allowedMimeTypes: string[];
};

/** Cloudinary's upload response — only the fields we use. */
type CloudinaryUpload = { public_id: string; secure_url: string; bytes: number };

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
 * The `/media/sign-upload` purpose for laptop images. NOT in the docs' purpose
 * list — inferred from the image path in the "update laptop" example
 * (`talentcona/laptops/<laptopId>/image/…`). If the backend rejects it, the
 * save shows its message; confirm the name with the backend team.
 */
const LAPTOP_IMAGE_PURPOSE = "LAPTOP_IMAGE";

/**
 * Upload a cover image for `laptopId`: the backend signs the upload, the file
 * goes straight to Cloudinary, and the result is attached with a PATCH.
 *
 * The Cloudinary call can't go through api() — it's a third-party URL with a
 * form-data body — so this is the module's one direct fetch.
 */
async function uploadLaptopImage(laptopId: string, file: File): Promise<ImageAttachment> {
  const signed = await api<SignedUpload>("/media/sign-upload", {
    method: "POST",
    body: { purpose: LAPTOP_IMAGE_PURPOSE, context: { laptopId }, fileName: file.name, mimeType: file.type },
  });
  if (signed.allowedMimeTypes?.length && !signed.allowedMimeTypes.includes(file.type)) {
    throw new Error(`The cover image must be one of: ${signed.allowedMimeTypes.join(", ")}.`);
  }
  if (signed.maxBytes && file.size > signed.maxBytes) {
    throw new Error(`The cover image must be ${Math.floor(signed.maxBytes / 1024 / 1024)}MB or smaller.`);
  }

  // Exactly the fields the backend signed (plus file and api_key) — anything else breaks the signature.
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signed.apiKey);
  form.append("timestamp", String(signed.timestamp));
  form.append("signature", signed.signature);
  form.append("folder", signed.folder);
  form.append("public_id", signed.publicId);
  form.append("overwrite", String(signed.overwrite));
  form.append("type", signed.uploadType);

  let res: Response;
  try {
    res = await fetch(signed.uploadUrl, { method: "POST", body: form });
  } catch {
    throw new Error("Couldn't upload the cover image. Check your connection and try again.");
  }
  const json = (await res.json().catch(() => null)) as (CloudinaryUpload & { error?: { message?: string } }) | null;
  if (!res.ok || !json?.secure_url) {
    console.error(`[upload] Cloudinary → ${res.status}: ${json?.error?.message ?? res.statusText}`);
    throw new Error(`Couldn't upload the cover image${json?.error?.message ? `: ${json.error.message}` : "."}`);
  }
  return { publicId: json.public_id, url: json.secure_url, mimeType: file.type, bytes: json.bytes };
}

// ---- Query keys --------------------------------------------------------------

const keys = {
  all: ["laptops"] as const,
  list: () => ["laptops", "list"] as const,
  detail: (id: string) => ["laptops", "detail", id] as const,
  programs: () => ["laptops", "programs"] as const,
};

// ---- Hooks -------------------------------------------------------------------

const fetchLaptops = async () => (await fetchAll<ApiLaptop>("/devices/admin/laptops")).map(toLaptop);

export function useLaptopList() {
  return useQuery({ queryKey: keys.list(), queryFn: fetchLaptops });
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

/** An existing listing that a save matched exactly. */
export type DuplicateLaptop = { id: string; label: string; status: LaptopStatus };

/** A save refused because another listing has exactly the same details. */
export class DuplicateLaptopError extends Error {
  constructor(readonly match: DuplicateLaptop) {
    super("This laptop already exists.");
    this.name = "DuplicateLaptopError";
  }
}

/** Case, extra spaces and the price format don't make a listing different. */
const same = (a: string | number, b: string | number) =>
  String(a).trim().replace(/\s+/g, " ").toLowerCase() === String(b).trim().replace(/\s+/g, " ").toLowerCase();

/**
 * The listing that matches `draft` in every detail, if any. Programs and the
 * cover image don't count: two listings for the same laptop at the same price
 * are duplicates whatever they're marked suitable for. The backend doesn't
 * check this itself (asked, 2026-11-11), so it's done here before saving.
 */
function findDuplicate(draft: LaptopDraft, laptops: Laptop[], exceptId?: string): DuplicateLaptop | undefined {
  const fields = [
    "brand",
    "model",
    "deviceName",
    "amount",
    "processor",
    "ram",
    "storage",
    "storageType",
    "screenSize",
    "resolution",
    "os",
  ] as const satisfies (keyof LaptopDraft)[];
  const match = laptops.find((l) => l.id !== exceptId && fields.every((f) => same(l[f], draft[f])));
  return match && { id: match.id, label: [match.brand, match.deviceName || match.model].join(" "), status: match.status };
}

/** The backend's bare publish refusal, with what it has been seen to need (staging, 2026-11-11). */
const PUBLISH_REFUSED =
  "The laptop was saved but couldn't be published. Publishing needs every specification and a cover image — check those and publish again.";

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
      // Always the current list, not what the inventory page loaded a while ago.
      const laptops = await queryClient.fetchQuery({ queryKey: keys.list(), queryFn: fetchLaptops, staleTime: 0 });
      const duplicate = findDuplicate(draft, laptops, id);
      if (duplicate) throw new DuplicateLaptopError(duplicate);

      const laptopId = id ?? (await api<ApiLaptop>("/devices/admin/laptops", { method: "POST", body: toCreateBody(draft) })).id;
      try {
        const body = toUpdateBody(draft);
        if (image && "file" in image) body.imageAttachment = await uploadLaptopImage(laptopId, image.file);
        else if (image) body.clearImageAttachment = true;
        await api(`/devices/admin/laptops/${laptopId}`, { method: "PATCH", body });
        if (publish && status !== "Published") {
          await api(`/devices/admin/laptops/${laptopId}/publish`, { method: "POST" }).catch((err: unknown) => {
            throw err instanceof ApiError && /cannot be published/i.test(err.message) ? new Error(PUBLISH_REFUSED) : err;
          });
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
