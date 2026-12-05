import type { AssignedMentor, MentorCandidate } from "../api";

/** Filters for the Pending Reviews and Unassigned Mentors tables. */
export type CandidateFilters = {
  expertise: string;
  experienceFrom: string;
  experienceTo: string;
  systemRatings: string[];
  adminRatings: string[];
};

export const EMPTY_CANDIDATE_FILTERS: CandidateFilters = {
  expertise: "",
  experienceFrom: "",
  experienceTo: "",
  systemRatings: [],
  adminRatings: [],
};

/** Filters for the Assigned Mentors table. */
export type AssignedFilters = {
  assignedFrom: string;
  assignedTo: string;
  programs: string[];
  capacities: string[];
  menteesFrom: string;
  menteesTo: string;
  ratings: string[];
};

export const EMPTY_ASSIGNED_FILTERS: AssignedFilters = {
  assignedFrom: "",
  assignedTo: "",
  programs: [],
  capacities: [],
  menteesFrom: "",
  menteesTo: "",
  ratings: [],
};

export const RATING_OPTIONS = ["1", "2", "3", "4", "5"];

export const CAPACITIES = ["Available", "Near Full", "Full"];

export const expertiseOptions = (list: MentorCandidate[]) => [...new Set(list.flatMap((m) => m.expertise))].sort((a, b) => a.localeCompare(b));

export const programOptions = (list: AssignedMentor[]) =>
  [...new Set(list.flatMap((m) => m.programs.map((p) => p.title)))].sort((a, b) => a.localeCompare(b));

/** All mentees across the mentor's programs. */
export const menteesOf = (m: AssignedMentor) => m.programs.reduce((n, p) => n + p.mentees, 0);

const inRange = (value: number | null, from: string, to: string) =>
  (from === "" && to === "") || (value != null && (from === "" || value >= Number(from)) && (to === "" || value <= Number(to)));

const ratingMatches = (selected: string[], value: number | null) =>
  selected.length === 0 || (value != null && selected.includes(String(Math.round(value))));

/** yyyy-mm-dd in local time, to compare with date inputs. */
const day = (d: Date | null) => (d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}` : "");

export const candidateFilterCount = (f: CandidateFilters) =>
  [f.expertise.trim(), f.experienceFrom || f.experienceTo, f.systemRatings.length, f.adminRatings.length].filter(Boolean).length;

export const assignedFilterCount = (f: AssignedFilters) =>
  [f.assignedFrom || f.assignedTo, f.programs.length, f.capacities.length, f.menteesFrom || f.menteesTo, f.ratings.length].filter(Boolean).length;

export function applyCandidateFilters(list: MentorCandidate[], f: CandidateFilters) {
  const skill = f.expertise.trim().toLowerCase();
  return list.filter(
    (m) =>
      (!skill || m.expertise.some((e) => e.toLowerCase().includes(skill))) &&
      inRange(m.experience, f.experienceFrom, f.experienceTo) &&
      ratingMatches(f.systemRatings, m.systemRating) &&
      ratingMatches(f.adminRatings, m.adminRating),
  );
}

export function applyAssignedFilters(list: AssignedMentor[], f: AssignedFilters) {
  return list.filter((m) => {
    // A mentor matches the date range when any of their programs was assigned in it.
    const dates = m.programs.map((p) => day(p.assignedAt)).filter(Boolean);
    const dateOk =
      (!f.assignedFrom && !f.assignedTo) ||
      dates.some((d) => (!f.assignedFrom || d >= f.assignedFrom) && (!f.assignedTo || d <= f.assignedTo));
    return (
      dateOk &&
      (f.programs.length === 0 || m.programs.some((p) => f.programs.includes(p.title))) &&
      (f.capacities.length === 0 || (m.capacity != null && f.capacities.includes(m.capacity))) &&
      inRange(menteesOf(m), f.menteesFrom, f.menteesTo) &&
      ratingMatches(f.ratings, m.averageRating)
    );
  });
}
