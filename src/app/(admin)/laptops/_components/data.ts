/**
 * Laptops — static inventory, carried over from the original laptops screen.
 *
 * The portal has no API yet, so every module in this app ships its screen data
 * as typed constants. Swap these for fetches when the backend lands.
 */

export type LaptopStatus = "Published" | "Pending";

export type LaptopItem = {
  id: number;
  brand: string;
  model: string;
  specs: string[];
  amount: number;
  /** ISO date (YYYY-MM-DD). */
  updated: string;
  status: LaptopStatus;
};

export const laptops: LaptopItem[] = [
  {
    id: 1,
    brand: "Dell",
    model: "XPS 13 Plus",
    specs: ["i7-1360P", "16GB", "512GB SSD"],
    amount: 500,
    status: "Published",
    updated: "2024-02-16",
  },
  {
    id: 2,
    brand: "Apple",
    model: "MacBook Air M2",
    specs: ["Apple M2", "16GB", "512GB SSD"],
    amount: 500,
    status: "Published",
    updated: "2024-02-16",
  },
  {
    id: 3,
    brand: "HP",
    model: "EliteBook 840 G9",
    specs: ["i7-1360P", "16GB", "512GB SSD"],
    amount: 500,
    status: "Pending",
    updated: "2024-02-16",
  },
];
