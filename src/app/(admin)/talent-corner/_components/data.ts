/** Talent Corner UI types and date helpers. Talent requests and profiles come from ./api.ts. */

export type TalentStatus = string;

export type TalentLink = { label: string; url: string };

export type Talent = {
  id: string;
  name: string;
  initials: string;
  program: string;
  targetRole: string;
  location: string;
  status: TalentStatus;
  /** Final grade in percent. */
  grade: number;
  skills: string[];
  certifications: string[];
  email: string;
  phone?: string;
  links: TalentLink[];
  projectsCompleted?: number;
  job?: { company: string; role: string; date: string };
};

export type RequestStatus = "pending" | "fulfilled";

export type RoleRequirement = {
  title: string;
  level: string;
  employment: string;
  positions: number;
  requiredSkills: string[];
  niceToHaveSkills: string[];
};

export type TalentRequest = {
  id: string;
  code: string;
  company: string;
  contact: string;
  email: string;
  phone: string;
  location: string;
  website?: string;
  /** ISO dates. */
  requestedOn: string;
  deadline: string;
  employmentType: string;
  description: string;
  status: RequestStatus;
  roles: RoleRequirement[];
};

const fmt = (iso: string, month: "short" | "long") =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", { month, day: "numeric", year: "numeric" });

/** "Apr 15, 2026" (cards) */
export const shortDate = (iso: string) => fmt(iso, "short");
/** "April 15, 2026" (details modal) */
export const longDate = (iso: string) => fmt(iso, "long");

export const totalPositions = (r: TalentRequest) => r.roles.reduce((sum, role) => sum + role.positions, 0);
