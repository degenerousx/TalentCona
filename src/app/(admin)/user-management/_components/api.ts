import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

type ApiMentorApplication = {
  id: string;
  mentorUserId: string;
  status: string;
  legalFullName: string;
  country: string;
  submittedAt: string;
  professionalBio: string;
  totalYearsExperience: number;
  linkedinOrPortfolioUrl: string | null;
  highestEducationalLevel: { label: string } | null;
  expertiseSelections: {
    yearsOfExperience: number;
    expertiseArea: { label: string } | null;
  }[];
  mentorUser: {
    id: string;
    email: string;
    fullName: string;
  };
};

type ApiMentorApplicationPage = {
  items: ApiMentorApplication[];
  limit: number;
  hasNext: boolean;
  nextCursor?: string | null;
};

type ApiProgram = {
  id: string;
  title: string;
  school: { name: string } | null;
};

type ApiProgramPage = {
  items: ApiProgram[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type MentorApplication = {
  id: string;
  mentorUserId: string;
  status: string;
  name: string;
  email: string;
  country: string;
  submittedAt: string;
  bio: string;
  education: string | null;
  experience: number;
  expertise: { skill: string; years: number }[];
  portfolioUrl: string | null;
};

function toMentorApplication(application: ApiMentorApplication): MentorApplication {
  return {
    id: application.id,
    mentorUserId: application.mentorUserId,
    status: application.status,
    name: application.legalFullName || application.mentorUser.fullName,
    email: application.mentorUser.email,
    country: application.country,
    submittedAt: application.submittedAt,
    bio: application.professionalBio,
    education: application.highestEducationalLevel?.label ?? null,
    experience: application.totalYearsExperience,
    expertise: application.expertiseSelections.flatMap((selection) =>
      selection.expertiseArea
        ? [{ skill: selection.expertiseArea.label, years: selection.yearsOfExperience }]
        : [],
    ),
    portfolioUrl: application.linkedinOrPortfolioUrl,
  };
}

const queryKeys = {
  applications: ["user-management", "mentor-applications"] as const,
  programs: ["user-management", "assignable-programs"] as const,
};

export function useMentorApplications(enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.applications,
    initialPageParam: undefined as string | undefined,
    queryFn: async ({ pageParam, signal }) => {
      const page = await api<ApiMentorApplicationPage>("/mentor-application/admin", {
        query: { cursor: pageParam, limit: 20 },
        signal,
      });

      return {
        ...page,
        items: page.items.map(toMentorApplication),
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasNext && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    enabled,
  });
}

type ReviewMentorApplication = {
  mentorUserId: string;
  decision: "approve" | "reject";
  feedback?: string;
};

export function useReviewMentorApplication() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mentorUserId, decision, feedback }: ReviewMentorApplication) =>
      api(
        `/mentor-application/admin/${encodeURIComponent(mentorUserId)}/${decision}`,
        {
          method: "POST",
          ...(decision === "reject" ? { body: feedback ?? "" } : {}),
        },
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.applications }),
  });
}

export function useAssignablePrograms(enabled = true) {
  return useInfiniteQuery({
    queryKey: queryKeys.programs,
    initialPageParam: 1,
    queryFn: async ({ pageParam, signal }) => {
      const page = await api<ApiProgramPage>("/programs/admin", {
        query: { page: pageParam, pageSize: 100, publicationStatus: "Published" },
        signal,
      });

      return {
        ...page,
        items: page.items.map((program) => ({
          id: program.id,
          title: program.title,
          track: program.school?.name ?? "",
        })),
      };
    },
    getNextPageParam: (lastPage) =>
      lastPage.page < lastPage.totalPages ? lastPage.page + 1 : undefined,
    enabled,
  });
}

export function useAssignMentorToProgram() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ mentorUserId, programId }: { mentorUserId: string; programId: string }) =>
      api("/mentorship/admin/programs/assign-mentor", {
        method: "POST",
        body: { mentorUserId, programId },
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.applications }),
  });
}
