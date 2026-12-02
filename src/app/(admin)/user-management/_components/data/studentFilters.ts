import type { StudentRow } from "../api";

/**
 * The Students filter drawer. `/students/admin` only filters by search and join
 * date, so every filter here runs in the browser over the loaded list.
 * Instructor and Program Advisor filters from the design are left out: the
 * list doesn't return a student's mentor or advisor.
 */
export type StudentFilters = {
  joinFrom: string;
  joinTo: string;
  programs: string[];
  statuses: string[];
  methods: string[];
  amountFrom: string;
  amountTo: string;
  laptop: string[];
};

export const EMPTY_FILTERS: StudentFilters = {
  joinFrom: "",
  joinTo: "",
  programs: [],
  statuses: [],
  methods: [],
  amountFrom: "",
  amountTo: "",
  laptop: [],
};

export const LAPTOP_OPTIONS = ["Yes", "No"];

/** Method shown for students with no payment yet. */
export const NOT_PAID = "Not paid";

export const methodOf = (s: StudentRow) => s.payment?.method ?? NOT_PAID;

const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => a.localeCompare(b));

/** Dropdown options, taken from the students so every choice can match someone. */
export const filterOptions = (students: StudentRow[]) => ({
  programs: unique(students.flatMap((s) => s.programs.map((p) => p.title))),
  statuses: unique(students.map((s) => s.status)),
  methods: unique(students.map(methodOf)),
  laptop: LAPTOP_OPTIONS,
});

export const activeFilterCount = (f: StudentFilters) =>
  [f.joinFrom || f.joinTo, f.programs.length, f.statuses.length, f.methods.length, f.amountFrom || f.amountTo, f.laptop.length].filter(Boolean)
    .length;

const startOfDay = (iso: string) => new Date(`${iso}T00:00:00`).getTime();
const endOfDay = (iso: string) => new Date(`${iso}T23:59:59.999`).getTime();
const matchesAny = (selected: string[], value: string) => selected.length === 0 || selected.includes(value);

export function applyFilters(students: StudentRow[], f: StudentFilters) {
  const amountFrom = f.amountFrom === "" ? -Infinity : Number(f.amountFrom);
  const amountTo = f.amountTo === "" ? Infinity : Number(f.amountTo);
  const amountSet = f.amountFrom !== "" || f.amountTo !== "";

  return students.filter((s) => {
    const joined = s.joinedAt.getTime();
    if (f.joinFrom && joined < startOfDay(f.joinFrom)) return false;
    if (f.joinTo && joined > endOfDay(f.joinTo)) return false;
    if (f.programs.length && !s.programs.some((p) => f.programs.includes(p.title))) return false;
    if (!matchesAny(f.statuses, s.status)) return false;
    if (!matchesAny(f.methods, methodOf(s))) return false;
    if (amountSet) {
      const paid = s.payment?.paid?.amount ?? 0;
      if (paid < amountFrom || paid > amountTo) return false;
    }
    if (!matchesAny(f.laptop, s.payment?.laptop ? "Yes" : "No")) return false;
    return true;
  });
}
