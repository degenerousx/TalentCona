"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { AdminDraft, Invitation, PrivilegeOption, ProgramOption, ProgramRef, TeamMember } from "./data";

/**
 * Admin Management ↔ backend. Endpoints: Postman "Admin App / Admin Management"
 * (all need MANAGE_ADMINS or super admin, except accepting an invite).
 */

// ---- Backend shapes (from Postman examples) ---------------------------------

type Page<T> = { items: T[]; page: number; pageSize: number; total: number; totalPages: number };

type ApiCatalogEntry = { privilege: string; label: string; group: string; description?: string | null };

/**
 * Staging returns `{ id, title }` per program (2026-10-23; the Postman examples
 * only show `[]`). The other shapes are accepted in case invitations differ.
 */
type ApiProgramLink =
  | string
  | { id?: string; programId?: string; title?: string; name?: string; program?: { id: string; title?: string; name?: string } };

type ApiMember = {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  lastLoginAt: string | null;
  isSuperAdmin: boolean;
  privileges: string[];
  isProgramAdvisor: boolean;
  programs?: ApiProgramLink[];
  mfaEnabled?: boolean;
};

type ApiInvitation = {
  id: string;
  email: string;
  fullName: string | null;
  status: string;
  expiresAt: string;
  isExpired?: boolean;
  isProgramAdvisor: boolean;
  invitedBy?: { fullName: string | null; email: string } | null;
  /** Join rows: `{ privilege: "MANAGE_USERS", … }`. */
  privileges: Array<{ privilege: string } | string>;
  programs?: ApiProgramLink[];
};

type ApiProgram = { id: string; title: string; school?: { name: string } | null };

// ---- Mapping -------------------------------------------------------------------

function toProgramRef(p: ApiProgramLink): ProgramRef | null {
  if (typeof p === "string") return { id: p, title: "" };
  const id = p.program?.id ?? p.programId ?? p.id;
  if (!id) return null;
  return { id, title: p.program?.title ?? p.program?.name ?? p.title ?? p.name ?? "" };
}

const toProgramRefs = (programs: ApiProgramLink[] = []) =>
  programs.map(toProgramRef).filter((p): p is ProgramRef => p !== null);

const toMember = (m: ApiMember): TeamMember => ({
  id: m.id,
  name: m.fullName?.trim() || m.email,
  email: m.email,
  // Deactivate answers "Inactive"; anything other than Active counts as not active.
  status: m.status === "Active" ? "Active" : "Inactive",
  lastLogin: m.lastLoginAt ? new Date(m.lastLoginAt) : null,
  isSuperAdmin: m.isSuperAdmin,
  privileges: m.privileges ?? [],
  isProgramAdvisor: m.isProgramAdvisor,
  programs: toProgramRefs(m.programs),
  mfaEnabled: m.mfaEnabled ?? false,
});

const toInvitation = (i: ApiInvitation): Invitation => {
  const expiresAt = new Date(i.expiresAt);
  return {
    id: i.id,
    name: i.fullName?.trim() || i.email,
    email: i.email,
    expiresAt,
    isExpired: i.isExpired ?? expiresAt.getTime() <= Date.now(),
    privileges: i.privileges.map((p) => (typeof p === "string" ? p : p.privilege)),
    isProgramAdvisor: i.isProgramAdvisor,
    programs: toProgramRefs(i.programs),
    invitedBy: i.invitedBy?.fullName ?? i.invitedBy?.email ?? null,
  };
};

/** Stored admin emails are lowercase, and login is case-sensitive (see CLAUDE.md). */
const normaliseEmail = (email: string) => email.trim().toLowerCase();

// ---- Queries -------------------------------------------------------------------

/** Every Admin Management query key starts with this — mutations refresh them all. */
const ROOT = "admin-management";

/** Rows per page on screen. The lists are paged and filtered in the browser. */
export const PAGE_SIZE = 20;

/**
 * Every page of a list. The admin lists accept only `page` and `pageSize` —
 * `status`, `search` and `sortBy` are rejected (staging, 2026-10-23) — so the
 * screen loads the whole team (a handful of people) and filters it itself.
 */
async function fetchAll<T>(path: string): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const res = await api<Page<T>>(path, { query: { page, pageSize: 100 } });
    items.push(...res.items);
    if (res.items.length === 0 || items.length >= res.total) return items;
  }
}

export function usePrivilegeCatalog() {
  return useQuery({
    queryKey: [ROOT, "catalog"],
    queryFn: async (): Promise<PrivilegeOption[]> => {
      const data = await api<{ privileges: ApiCatalogEntry[] }>("/admin-portal/team/catalog");
      return data.privileges.map((p) => ({
        id: p.privilege,
        label: p.label,
        group: p.group,
        description: p.description ?? null,
      }));
    },
    staleTime: Infinity,
  });
}

export function useTeamMembers() {
  return useQuery({
    queryKey: [ROOT, "members"],
    queryFn: async () => (await fetchAll<ApiMember>("/admin-portal/team/members")).map(toMember),
  });
}

export function usePendingInvitations() {
  return useQuery({
    queryKey: [ROOT, "invitations"],
    queryFn: async () => (await fetchAll<ApiInvitation>("/admin-portal/team/invitations/pending")).map(toInvitation),
  });
}

/**
 * Programs for the advisor picker. Uses the Manage Programs list, which needs
 * MANAGE_PROGRAMS (team lead, 2026-10-22) — check before enabling.
 */
export function useProgramOptions(enabled: boolean) {
  return useQuery({
    queryKey: [ROOT, "programs"],
    queryFn: async (): Promise<ProgramOption[]> => {
      const res = await api<Page<ApiProgram>>("/programs/admin", { query: { page: 1, pageSize: 100 } });
      return res.items.map((p) => ({ id: p.id, title: p.title, school: p.school?.name ?? null }));
    },
    enabled,
    staleTime: 5 * 60_000,
  });
}

/** Wrap any of the write functions below: refreshes every Admin Management query on success. */
export function useAdminMutation<TVars, TResult = unknown>(fn: (vars: TVars) => Promise<TResult>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [ROOT] }),
  });
}

// ---- Writes --------------------------------------------------------------------

const access = (d: AdminDraft) => ({
  privileges: d.privileges,
  isProgramAdvisor: d.isProgramAdvisor,
  programIds: d.isProgramAdvisor ? d.programIds : [],
});

export const inviteAdmin = (d: AdminDraft) =>
  api<{ id: string; email: string; expiresAt: string }>("/admin-portal/team/invitations", {
    method: "POST",
    body: { fullName: d.name.trim(), email: normaliseEmail(d.email), ...access(d) },
  });

/** Only access can change; the backend has no way to edit a member's name or email. */
export const updateMember = ({ id, draft }: { id: string; draft: AdminDraft }) =>
  api(`/admin-portal/team/members/${id}`, { method: "PUT", body: access(draft) });

/**
 * Resend and revoke take a body (team lead, 2026-10-22). Postman shows the
 * invite's details with an old `roles` field; we send the invitation as it
 * stands, in the invite request's shape.
 */
const invitationBody = (i: Invitation) => ({
  fullName: i.name,
  email: i.email,
  privileges: i.privileges,
  isProgramAdvisor: i.isProgramAdvisor,
  programIds: i.isProgramAdvisor ? i.programs.map((p) => p.id) : [],
});

export const resendInvitation = (i: Invitation) =>
  api(`/admin-portal/team/invitations/${i.id}/resend`, { method: "PATCH", body: invitationBody(i) });
export const revokeInvitation = (i: Invitation) =>
  api(`/admin-portal/team/invitations/${i.id}/revoke`, { method: "PATCH", body: invitationBody(i) });

export const deactivateMember = (id: string) =>
  api(`/admin-portal/team/members/${id}/deactivate`, { method: "PATCH" });
export const reactivateMember = (id: string) =>
  api(`/admin-portal/team/members/${id}/reactivate`, { method: "PATCH" });

/** Lets an admin who lost their authenticator enrol again at next sign-in. Needs step-up MFA. */
export const clearMemberMfa = (id: string) => api(`/admin-portal/team/members/${id}/mfa`, { method: "DELETE" });
