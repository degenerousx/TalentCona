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
  limit: number;
  hasNext: boolean;
  nextCursor?: string | null;
  summary: ApiTalentRequestSummary;
};

const queryKeys = {
  requests: ["talent-corner", "requests"] as const,
};

const STATUS: Record<"Pending" | "Fulfilled", RequestStatus> = {
  Pending: "pending",
  Fulfilled: "fulfilled",
};

function toTalentRequest(request: ApiTalentRequest): TalentRequest {
  if (request.status !== "Pending" && request.status !== "Fulfilled") {
    throw new Error(`Unsupported talent request status: ${request.status}`);
  }

  return {
    id: request.id,
    code: request.referenceId,
    company: request.companyName,
    contact: `${request.contactFirstName} ${request.contactLastName}`.trim(),
    email: request.email,
    phone: request.phone,
    location: [request.city, request.stateRegion, request.country].filter(Boolean).join(", "),
    website: request.website,
    requestedOn: request.createdAt.slice(0, 10),
    deadline: request.deadline,
    employmentType: [...new Set(request.roles.map((role) => role.employmentType))].join(", "),
    description: request.description,
    status: STATUS[request.status],
    roles: request.roles.map((role) => ({
      title: role.title,
      level: role.seniorityLevel,
      employment: role.employmentType,
      positions: role.positionCount,
      requiredSkills: role.requiredSkills,
      niceToHaveSkills: role.niceToHaveSkills,
    })),
  };
}

export function useTalentRequests() {
  return useQuery<TalentRequestsData>({
    queryKey: queryKeys.requests,
    queryFn: async () => {
      const [page, summary] = await Promise.all([
        api<ApiTalentRequestPage>("/talent-requests/admin"),
        api<ApiTalentRequestSummary>("/talent-requests/admin/summary"),
      ]);

      return {
        items: page.items.map(toTalentRequest),
        limit: page.limit,
        hasNext: page.hasNext,
        nextCursor: page.nextCursor,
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
