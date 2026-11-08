import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { RequestStatus, TalentRequest } from "./data";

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
  requests: ["talent-corner", "requests"] as const,
};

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
