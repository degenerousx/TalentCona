import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { RequestStatus, Talent, TalentLink, TalentRequest } from "./data";

type ApiTalentPoolItem = {
  id: string;
  studentId: string;
  fullName: string;
  email: string;
  profileAvatarUrl: string | null;
  status: string;
  seeking: string;
  targetRole: string;
  programId: string;
  programTitle: string;
  completedAt: string;
  city: string | null;
  country: string | null;
  skills: string[];
  certifications: string[];
  finalGradePercent: number;
  submittedAt: string;
  stateRegion?: string | null;
};

type ApiTalentPoolPage = {
  items: ApiTalentPoolItem[];
  limit: number;
  hasNext: boolean;
  nextCursor: string | null;
};

type ApiTalentProfile = ApiTalentPoolItem & {
  phoneNumber?: unknown;
  enrollmentId: string;
  enrollmentStatus: string;
  programSkills: string[];
  profileSkills: string[];
  portfolioUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  projectsCompleted: number;
};

type ApiTalentRequestRole = {
  id: string;
  title: string;
  sortOrder: number;
  positionCount: number;
  employmentType: string;
  seniorityLevel: string;
  requiredSkills: string[];
  niceToHaveSkills: string[];
};

type ApiTalentRequest = {
  id: string;
  companyName: string;
  status: string;
  email: string;
  phone: string;
  city: string;
  stateRegion: string;
  country: string;
  website: string;
  deadline: string;
  createdAt: string;
  roleCount: number;
  totalPositions: number;
  sequenceNumber: number;
  referenceId: string;
  description: string;
  contactFirstName: string;
  contactLastName: string;
  fulfilledAt: string | null;
  roles: ApiTalentRequestRole[];
};

type ApiTalentRequestPage = {
  items: ApiTalentRequest[];
  limit: number;
  hasNext: boolean;
  nextCursor?: string | null;
};

type ApiTalentRequestSummary = {
  total: number;
  pending: number;
  fulfilled: number;
};

export type TalentRequestsData = {
  items: TalentRequest[];
  summary: ApiTalentRequestSummary;
};

const queryKeys = {
  talents: ["talent-corner", "talents"] as const,
  talent: (interestId: string | null) => ["talent-corner", "talents", interestId] as const,
  requests: ["talent-corner", "requests"] as const,
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

function externalLink(label: string, value: string | null | undefined): TalentLink | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return { label, url: url.href };
  } catch {
    return null;
  }
}

function toTalent(item: ApiTalentPoolItem): Talent {
  return {
    id: item.id,
    name: item.fullName,
    initials: initials(item.fullName),
    program: item.programTitle,
    targetRole: item.targetRole,
    location: [item.city, item.stateRegion, item.country].filter(Boolean).join(", ") || "Location not provided",
    status: item.status,
    grade: item.finalGradePercent,
    skills: item.skills,
    certifications: item.certifications,
    email: item.email,
    links: [],
  };
}

function toTalentProfile(profile: ApiTalentProfile): Talent {
  const talent = toTalent(profile);
  return {
    ...talent,
    phone: typeof profile.phoneNumber === "string" ? profile.phoneNumber : undefined,
    links: [
      externalLink("Portfolio", profile.portfolioUrl),
      externalLink("GitHub", profile.githubUrl),
      externalLink("LinkedIn", profile.linkedinUrl),
    ].filter((link): link is TalentLink => link !== null),
    projectsCompleted: profile.projectsCompleted,
  };
}

async function fetchAllTalentPool() {
  const items: ApiTalentPoolItem[] = [];
  let cursor: string | undefined;
  do {
    const page = await api<ApiTalentPoolPage>("/talent-pool/admin", { query: { cursor } });
    items.push(...page.items);
    cursor = page.hasNext && page.nextCursor ? page.nextCursor : undefined;
  } while (cursor);
  return items;
}

export function useTalentPool() {
  return useQuery({
    queryKey: queryKeys.talents,
    queryFn: async () => (await fetchAllTalentPool()).map(toTalent),
  });
}

export function useTalentProfile(interestId: string | null) {
  return useQuery({
    queryKey: queryKeys.talent(interestId),
    enabled: interestId !== null,
    queryFn: async () => {
      if (!interestId) throw new Error("A talent interest ID is required.");
      const profile = await api<ApiTalentProfile>(`/talent-pool/admin/${encodeURIComponent(interestId)}`);
      return toTalentProfile(profile);
    },
  });
}

const STATUS: Record<"Pending" | "Fulfilled", RequestStatus> = {
  Pending: "pending",
  Fulfilled: "fulfilled",
};

/** API enum → label: "MidLevel" → "Mid-level", "PartTime" → "Part-time"; unknown codes split into words. */
const LABELS: Record<string, string> = {
  FullTime: "Full-time",
  PartTime: "Part-time",
  MidLevel: "Mid-level",
  EntryLevel: "Entry-level",
};
const label = (code: string) =>
  LABELS[code] ?? code.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/ ([A-Z])/g, (_, c: string) => ` ${c.toLowerCase()}`);

/** The website comes from a public form: only http(s) links are kept, and "techcorp.ng" gets https://. */
function toWebsite(value: string | null | undefined) {
  const v = value?.trim();
  if (!v) return undefined;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function toTalentRequest(request: ApiTalentRequest): TalentRequest | null {
  // Only Pending and Fulfilled are documented. Skip anything else rather than fail the whole list.
  if (request.status !== "Pending" && request.status !== "Fulfilled") {
    console.warn(`[talent-corner] skipped request ${request.referenceId} with unknown status "${request.status}"`);
    return null;
  }

  return {
    id: request.id,
    code: request.referenceId,
    company: request.companyName,
    contact: `${request.contactFirstName} ${request.contactLastName}`.trim(),
    email: request.email,
    phone: request.phone,
    location: [request.city, request.stateRegion, request.country].filter(Boolean).join(", "),
    website: toWebsite(request.website),
    requestedOn: request.createdAt.slice(0, 10),
    deadline: request.deadline,
    employmentType: [...new Set(request.roles.map((role) => label(role.employmentType)))].join(", "),
    description: request.description,
    status: STATUS[request.status],
    roles: request.roles.map((role) => ({
      title: role.title,
      level: label(role.seniorityLevel),
      employment: label(role.employmentType),
      positions: role.positionCount,
      requiredSkills: role.requiredSkills,
      niceToHaveSkills: role.niceToHaveSkills,
    })),
  };
}

/**
 * Every page of the list (20 per page by default), so search, the filter
 * counts and Export cover all requests. `?cursor=` is the same cursor
 * parameter as the other cursor-paged admin lists.
 */
async function fetchAllRequests() {
  const items: ApiTalentRequest[] = [];
  let cursor: string | undefined;
  do {
    const page = await api<ApiTalentRequestPage>("/talent-requests/admin", { query: { cursor } });
    items.push(...page.items);
    cursor = page.hasNext && page.nextCursor ? page.nextCursor : undefined;
  } while (cursor);
  return items;
}

export function useTalentRequests() {
  return useQuery<TalentRequestsData>({
    queryKey: queryKeys.requests,
    queryFn: async () => {
      const [items, summary] = await Promise.all([
        fetchAllRequests(),
        api<ApiTalentRequestSummary>("/talent-requests/admin/summary"),
      ]);

      return {
        items: items.map(toTalentRequest).filter((r): r is TalentRequest => r !== null),
        summary,
      };
    },
  });
}

export function useFulfillTalentRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (requestId: string) =>
      api(`/talent-requests/admin/${encodeURIComponent(requestId)}/fulfill`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.requests }),
  });
}
