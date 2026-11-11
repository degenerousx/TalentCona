/**
 * Laptops — UI types and form options for the Laptops module
 * (Figma section 293:29068). The API shapes and mapping live in `api.ts`.
 */

/** Mirrors the backend's `publicationStatus`. Only drafts can be deleted. */
export type LaptopStatus = "Published" | "Draft" | "Archived";
export type StorageType = "SSD" | "HDD";

export type Laptop = {
  id: string;
  // Step 1 — Basic Details
  brand: string;
  model: string;
  deviceName: string;
  /** URL of the uploaded cover image, if any. */
  cover?: string;
  /** Programs this laptop is suitable for. */
  programIds: string[];
  /** Price in naira. */
  amount: number;
  // Step 2 — Specifications
  processor: string;
  ram: string;
  storage: string;
  storageType: StorageType;
  screenSize: string;
  resolution: string;
  os: string;
  status: LaptopStatus;
  /** ISO date (YYYY-MM-DD). */
  updated: string;
};

/** Everything the add/edit form collects. */
export type LaptopDraft = Omit<Laptop, "id" | "status" | "updated">;

/** A program the laptop can be marked suitable for. */
export type ProgramOption = { id: string; title: string };

export const brands = ["Apple", "Dell", "HP", "Lenovo", "Asus", "Acer", "Microsoft"];

export const processors = [
  "Intel Core i5-1335U",
  "Intel Core i7-1360P",
  "Intel Core i7-1365U",
  "AMD Ryzen 5 7530U",
  "AMD Ryzen 7 7735U",
  "Apple M2",
  "Apple M3",
];

export const emptyDraft: LaptopDraft = {
  brand: "",
  model: "",
  deviceName: "",
  programIds: [],
  amount: 0,
  processor: "",
  ram: "",
  storage: "",
  storageType: "SSD",
  screenSize: "",
  resolution: "",
  os: "",
};

export const toDraft = (l: Laptop): LaptopDraft => {
  const draft: Partial<Laptop> = { ...l };
  delete draft.id;
  delete draft.status;
  delete draft.updated;
  return draft as LaptopDraft;
};

/** Short spec chips for the table: "i7-1360P", "16GB", "512GB SSD". */
export const specChips = (l: Laptop) =>
  [l.processor.replace(/^(Intel Core|AMD Ryzen \d)\s+/, ""), l.ram, l.storage && `${l.storage} ${l.storageType}`].filter(
    Boolean,
  );

export const formatNaira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
