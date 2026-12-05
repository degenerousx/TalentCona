"use client";

import { useState } from "react";
import { CircleX, Clock3, Plus, RotateCcw, Ban, Search } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, QueryState } from "@/components/ui/States";
import { TabPanel, Tabs } from "@/components/ui/Tabs";
import { FilterChips, SearchInput } from "@/components/ui/Toolbar";
import { useCurrentAdmin } from "@/lib/currentAdmin";
import { useCan } from "@/lib/permissions";
import { useSession } from "@/lib/session";
import { cn } from "@/lib/cn";
import {
  PAGE_SIZE,
  clearMemberMfa,
  deactivateMember,
  inviteAdmin,
  reactivateMember,
  resendInvitation,
  revokeInvitation,
  updateMember,
  useAdminMutation,
  usePendingInvitations,
  usePrivilegeCatalog,
  useTeamMembers,
} from "./api";
import { AdminDialog } from "./AdminDialog";
import type { Invitation, PrivilegeOption, TeamMember } from "./data";
import { ConfirmModal, StepUpCancelled, useStepUp } from "./Dialogs";

type Tab = "pending" | "admins";
type InviteFilter = "all" | "pending" | "expired";
type MemberFilter = "all" | "active" | "inactive";

/** Name or email contains the search text. */
const matches = (q: string, row: { name: string; email: string }) =>
  !q || row.name.toLowerCase().includes(q) || row.email.toLowerCase().includes(q);

/** What's open on top of the page. */
type Overlay =
  | { kind: "invite" }
  | { kind: "edit"; member: TeamMember }
  | { kind: "revoke"; invitation: Invitation }
  | { kind: "deactivate" | "reactivate"; member: TeamMember };

export default function AdminManagementContent() {
  const [tab, setTab] = useState<Tab>("pending");
  // Filters live in the browser: the backend lists take no filters (see api.ts).
  const [search, setSearch] = useState("");
  const [inviteFilter, setInviteFilter] = useState<InviteFilter>("all");
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("all");
  const [page, setPage] = useState(1);
  const [overlay, setOverlay] = useState<Overlay | null>(null);

  const invitations = usePendingInvitations();
  const members = useTeamMembers();
  const catalog = usePrivilegeCatalog();
  const me = useCurrentAdmin();
  const canGrant = useGrantRule();
  const canPickPrograms = useCan("MANAGE_PROGRAMS");
  const { withStepUp, prompt } = useStepUp();

  const invite = useAdminMutation(inviteAdmin);
  const update = useAdminMutation(updateMember);
  const resend = useAdminMutation(resendInvitation);
  const revoke = useAdminMutation(revokeInvitation);
  const deactivate = useAdminMutation(deactivateMember);
  const reactivate = useAdminMutation(reactivateMember);
  const clearMfa = useAdminMutation(clearMemberMfa);

  const close = () => setOverlay(null);
  /** Runs a write (asking for an authenticator code if the backend wants one), then closes and confirms. */
  const act = async (fn: () => Promise<unknown>, done: string) => {
    await withStepUp(fn);
    close();
    toast.success(done);
  };

  const labels = new Map((catalog.data ?? []).map((p) => [p.id, p.label]));

  const q = search.trim().toLowerCase();
  const allInvites = invitations.data ?? [];
  const allMembers = members.data ?? [];
  const shownInvites = allInvites.filter(
    (i) => matches(q, i) && (inviteFilter === "all" || (inviteFilter === "expired") === i.isExpired),
  );
  const shownMembers = allMembers.filter(
    (m) => matches(q, m) && (memberFilter === "all" || (memberFilter === "active") === (m.status === "Active")),
  );
  const rows = tab === "pending" ? shownInvites.length : shownMembers.length;
  const totalPages = Math.max(1, Math.ceil(rows / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const pageOf = <T,>(list: T[]) => list.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);
  /** Any change to what is shown starts again at page 1. */
  const resetting = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };
  const count = (n: number, label: string) => `${label} (${n})`;
  const noMatches = (
    <EmptyState icon={Search} title="No results" description="Try a different search or filter." />
  );

  return (
    <div className="text-foreground">
      <div className="mx-auto max-w-[1280px]">
        <div className="mb-6">
          <PageHeader title="Admin Management" description="Invite and manage administrative team members" />
        </div>

        <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
          <Tabs
            idBase="admins"
            label="Admin views"
            value={tab}
            onChange={resetting(setTab)}
            tabs={[
              { id: "pending", label: "Pending Invitations", count: invitations.data?.length },
              { id: "admins", label: "Admins", count: members.data?.length },
            ]}
          />

          <div className="flex flex-col items-stretch justify-between gap-4 px-6 py-6 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-600">
              {tab === "pending"
                ? "Manage invitation links and track acceptance status"
                : "Change what each admin can access, or deactivate their account"}
            </p>
            <Button
              size="sm"
              icon={<Plus aria-hidden className="size-4" />}
              disabled={!catalog.data}
              onClick={() => setOverlay({ kind: "invite" })}
            >
              Create New Admin
            </Button>
          </div>

          <div className="flex flex-col gap-4 px-6 pb-6 lg:flex-row lg:items-center">
            <SearchInput
              label={tab === "pending" ? "Search invitations" : "Search admins"}
              placeholder="Search by name or email"
              value={search}
              onChange={resetting(setSearch)}
            />
            {tab === "pending" ? (
              <FilterChips
                label="Invitation status"
                value={inviteFilter}
                onChange={resetting(setInviteFilter)}
                options={[
                  { id: "all", label: count(allInvites.length, "All") },
                  { id: "pending", label: count(allInvites.filter((i) => !i.isExpired).length, "Pending") },
                  { id: "expired", label: count(allInvites.filter((i) => i.isExpired).length, "Expired") },
                ]}
              />
            ) : (
              <FilterChips
                label="Admin status"
                value={memberFilter}
                onChange={resetting(setMemberFilter)}
                options={[
                  { id: "all", label: count(allMembers.length, "All") },
                  { id: "active", label: count(allMembers.filter((m) => m.status === "Active").length, "Active") },
                  { id: "inactive", label: count(allMembers.filter((m) => m.status !== "Active").length, "Deactivated") },
                ]}
              />
            )}
          </div>

          {catalog.isError && (
            <ErrorState className="mx-6 mb-6" title="Couldn't load the privilege list" error={catalog.error}
              onRetry={() => catalog.refetch()} retrying={catalog.isFetching} />
          )}

          <TabPanel idBase="admins" id={tab}>
            {tab === "pending" ? (
              <QueryState
                query={invitations}
                isEmpty={(d) => d.length === 0}
                errorTitle="Couldn't load invitations"
                empty={<EmptyState title="No pending invitations" description="Invite an admin to get started." />}
              >
                {() =>
                  shownInvites.length === 0 ? noMatches : (
                  <>
                    <PendingTable
                      invitations={pageOf(shownInvites)}
                      labels={labels}
                      resending={resend.isPending ? resend.variables?.id : undefined}
                      onResend={(i) =>
                        resend.mutate(i, {
                          onSuccess: () => toast.success(`Invitation resent to ${i.email}`),
                          onError: (err) => toast.error(err.message),
                        })
                      }
                      onRevoke={(invitation) => setOverlay({ kind: "revoke", invitation })}
                    />
                    <Pager page={current} totalPages={totalPages} onChange={setPage} />
                  </>
                )}
              </QueryState>
            ) : (
              <QueryState
                query={members}
                isEmpty={(d) => d.length === 0}
                errorTitle="Couldn't load admins"
                empty={<EmptyState title="No admins yet" description="Invite an admin to get started." />}
              >
                {() =>
                  shownMembers.length === 0 ? noMatches : (
                  <>
                    <MembersTable
                      members={pageOf(shownMembers)}
                      labels={labels}
                      myId={me.id}
                      canEdit={!!catalog.data}
                      onEdit={(member) => setOverlay({ kind: "edit", member })}
                      onSetActive={(member, active) =>
                        setOverlay({ kind: active ? "reactivate" : "deactivate", member })
                      }
                    />
                    <Pager page={current} totalPages={totalPages} onChange={setPage} />
                  </>
                )}
              </QueryState>
            )}
          </TabPanel>
        </section>
      </div>

      {overlay?.kind === "invite" && catalog.data && (
        <AdminDialog
          catalog={catalog.data}
          canGrant={canGrant}
          canPickPrograms={canPickPrograms}
          onClose={close}
          onSave={(draft) =>
            act(async () => {
              await invite.mutateAsync(draft);
              setTab("pending");
            }, `Invitation sent to ${draft.email.trim().toLowerCase()}`)
          }
        />
      )}

      {overlay?.kind === "edit" && catalog.data && (
        <AdminDialog
          member={overlay.member}
          catalog={withUnknown(catalog.data, overlay.member.privileges)}
          canGrant={canGrant}
          canPickPrograms={canPickPrograms}
          onClose={close}
          onSave={(draft) =>
            act(() => update.mutateAsync({ id: overlay.member.id, draft }), `${overlay.member.name}'s access was updated`)
          }
          footerExtra={
            overlay.member.mfaEnabled && <ResetMfa name={overlay.member.name} onReset={() => withStepUp(() => clearMfa.mutateAsync(overlay.member.id))} />
          }
        />
      )}

      {overlay?.kind === "revoke" && (
        <ConfirmModal
          title="Revoke invitation?"
          confirmLabel="Revoke"
          pendingLabel="Revoking…"
          danger
          onClose={close}
          onConfirm={() => act(() => revoke.mutateAsync(overlay.invitation), `Invitation to ${overlay.invitation.email} was revoked`)}
        >
          The link sent to <strong className="text-gray-900">{overlay.invitation.email}</strong> will stop working. You
          can invite them again later.
        </ConfirmModal>
      )}

      {overlay?.kind === "deactivate" && (
        <ConfirmModal
          title="Deactivate admin?"
          confirmLabel="Deactivate"
          pendingLabel="Deactivating…"
          danger
          onClose={close}
          onConfirm={() => act(() => deactivate.mutateAsync(overlay.member.id), `${overlay.member.name} was deactivated`)}
        >
          <strong className="text-gray-900">{overlay.member.name}</strong> won&apos;t be able to sign in to the admin
          portal. You can reactivate them at any time.
        </ConfirmModal>
      )}

      {overlay?.kind === "reactivate" && (
        <ConfirmModal
          title="Reactivate admin?"
          confirmLabel="Reactivate"
          pendingLabel="Reactivating…"
          onClose={close}
          onConfirm={() => act(() => reactivate.mutateAsync(overlay.member.id), `${overlay.member.name} was reactivated`)}
        >
          <strong className="text-gray-900">{overlay.member.name}</strong> will be able to sign in again with the same
          access as before.
        </ConfirmModal>
      )}

      {prompt}
    </div>
  );
}

/**
 * The backend lets a non-super admin grant (or remove) only privileges they hold
 * themselves, never MANAGE_ADMINS; it also blocks changes to yourself and to
 * super admins (team lead, 2026-10-22, backend question 30). The form mirrors it.
 */
function useGrantRule() {
  const admin = useSession()?.admin;
  return (privilege: string) =>
    !!admin && (admin.isSuperAdmin || (privilege !== "MANAGE_ADMINS" && admin.privileges.includes(privilege)));
}

/** Keeps privileges the catalog doesn't list (e.g. newer ones) so saving an edit doesn't drop them. */
function withUnknown(catalog: PrivilegeOption[], held: string[]): PrivilegeOption[] {
  const known = new Set(catalog.map((p) => p.id));
  const extra = held
    .filter((id) => !known.has(id))
    .map((id) => ({ id, label: privilegeLabel(id), group: "Other", description: null }));
  return [...catalog, ...extra];
}

/** MANAGE_USERS → "Manage users", for privileges the catalog doesn't name. */
const privilegeLabel = (id: string) => id.charAt(0) + id.slice(1).toLowerCase().replaceAll("_", " ");

// ---- Edit: reset MFA ---------------------------------------------------------------

function ResetMfa({ name, onReset }: { name: string; onReset: () => Promise<unknown> }) {
  const [state, setState] = useState<"idle" | "confirm" | "pending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  return (
    <section className="grid gap-2 rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm leading-5 font-semibold text-heading">Two-factor authentication</h3>
      <p className="text-sm leading-5 text-slate-600">
        Lost their phone? Resetting removes {name}&apos;s authenticator, and they set up a new one at their next sign-in.
      </p>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {state === "done" ? (
        <p role="status" className="text-sm text-success">Two-factor authentication was reset.</p>
      ) : (
        <div className="flex gap-3">
          <button
            type="button"
            disabled={state === "pending"}
            onClick={async () => {
              if (state === "idle") return setState("confirm");
              setState("pending");
              setError(null);
              try {
                await onReset();
                setState("done");
              } catch (err) {
                if (!(err instanceof StepUpCancelled)) setError(err instanceof Error ? err.message : "Something went wrong.");
                setState("idle");
              }
            }}
            className="h-[38px] rounded-lg border border-danger px-3 text-sm text-danger hover:bg-red-50 disabled:opacity-60"
          >
            {state === "idle" ? "Reset MFA" : state === "confirm" ? "Yes, reset MFA" : "Resetting…"}
          </button>
          {state === "confirm" && (
            <button type="button" className="text-sm text-slate-600 hover:underline" onClick={() => setState("idle")}>
              Cancel
            </button>
          )}
        </div>
      )}
    </section>
  );
}

// ---- Tables ------------------------------------------------------------------------

const th = "px-3 py-3 font-normal first:pl-6";
const td = "px-3 py-5 first:pl-6";

function PendingTable({
  invitations,
  labels,
  resending,
  onResend,
  onRevoke,
}: {
  invitations: Invitation[];
  labels: Map<string, string>;
  resending?: string;
  onResend: (i: Invitation) => void;
  onRevoke: (i: Invitation) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1000px] table-fixed border-collapse text-left">
        <caption className="sr-only">Pending invitations</caption>
        <thead className="bg-table-head text-xs tracking-wide text-table-label uppercase">
          <tr>
            <th scope="col" className={cn(th, "w-[16%]")}>Name</th>
            <th scope="col" className={cn(th, "w-[20%]")}>Email</th>
            <th scope="col" className={cn(th, "w-[22%]")}>Access</th>
            <th scope="col" className={cn(th, "w-[12%]")}>Status</th>
            <th scope="col" className={cn(th, "w-[12%]")}>Expires</th>
            <th scope="col" className={cn(th, "w-[18%]")}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {invitations.map((i) => (
            <tr key={i.id} className="border-t border-border text-sm text-heading">
              <th scope="row" className={cn(td, "text-base font-normal")}>{i.name}</th>
              <td className={cn(td, "truncate")} title={i.email}>{i.email}</td>
              <td className={td}><Access privileges={i.privileges} labels={labels} /></td>
              <td className={td}>
                <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs",
                  i.isExpired ? "bg-expired text-expired-foreground" : "bg-pending/20 text-pending-foreground")}>
                  {i.isExpired ? <CircleX aria-hidden className="size-3" /> : <Clock3 aria-hidden className="size-3" />}
                  {i.isExpired ? "Expired" : "Pending"}
                </span>
              </td>
              <td className={cn(td, i.isExpired && "text-destructive")} title={i.expiresAt.toLocaleString()}>
                {i.isExpired ? "Expired" : timeLeft(i.expiresAt)}
              </td>
              <td className={td}>
                <div className="flex items-center gap-3">
                  <button type="button" disabled={resending === i.id} onClick={() => onResend(i)}
                    className="inline-flex items-center gap-1 text-base text-blue-600 hover:underline disabled:opacity-60">
                    <RotateCcw aria-hidden className="size-3.5" /> {resending === i.id ? "Resending…" : "Resend"}
                  </button>
                  <button type="button" onClick={() => onRevoke(i)}
                    className="inline-flex items-center gap-1 text-base text-red-600 hover:underline">
                    <Ban aria-hidden className="size-3.5" /> Revoke
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MembersTable({
  members,
  labels,
  myId,
  canEdit,
  onEdit,
  onSetActive,
}: {
  members: TeamMember[];
  labels: Map<string, string>;
  myId: string | null;
  canEdit: boolean;
  onEdit: (m: TeamMember) => void;
  onSetActive: (m: TeamMember, active: boolean) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1040px] table-fixed border-collapse text-left">
        <caption className="sr-only">Admins</caption>
        <thead className="bg-table-head text-xs tracking-wide text-table-label uppercase">
          <tr>
            <th scope="col" className={cn(th, "w-[15%]")}>Name</th>
            <th scope="col" className={cn(th, "w-[16%]")}>Email</th>
            <th scope="col" className={cn(th, "w-[19%]")}>Access</th>
            <th scope="col" className={cn(th, "w-[10%]")}>Program Advisor</th>
            <th scope="col" className={cn(th, "w-[14%]")}>Programs</th>
            <th scope="col" className={cn(th, "w-[12%]")}>Last Login</th>
            <th scope="col" className={cn(th, "w-[14%]")}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const isMe = m.id === myId;
            const active = m.status === "Active";
            return (
              <tr key={m.id} className={cn("border-t border-border text-sm text-heading", !active && "bg-slate-50/60")}>
                <th scope="row" className={cn(td, "text-base font-normal")}>
                  <span className={cn(!active && "text-muted-foreground")}>{m.name}</span>
                  {isMe && <span className="ml-1 text-xs text-muted-foreground">(you)</span>}
                  {m.mfaEnabled && (
                    <span title="Two-factor authentication is set up" className="ml-1.5 rounded-full bg-success-soft px-1.5 py-0.5 align-middle text-[10px] font-medium text-success">2FA</span>
                  )}
                  {!active && (
                    <span className="mt-1 block w-fit rounded-full bg-slate-200 px-2 py-0.5 text-xs text-slate-700">Deactivated</span>
                  )}
                </th>
                <td className={cn(td, "truncate")} title={m.email}>{m.email}</td>
                <td className={td}>
                  {m.isSuperAdmin ? <RolePill>Super admin</RolePill> : <Access privileges={m.privileges} labels={labels} />}
                </td>
                <td className={td}>{m.isProgramAdvisor ? "Yes" : "No"}</td>
                <td className={cn(td, "leading-5")}>
                  <Programs titles={m.programs.map((p) => p.title || "Untitled program")} />
                </td>
                <td className={cn(td, "whitespace-nowrap")}>{m.lastLogin ? formatDateTime(m.lastLogin) : "Never"}</td>
                <td className={td}>
                  {m.isSuperAdmin || isMe ? (
                    <span className="text-muted-foreground" title={isMe ? "You can't change your own access" : "Super admins can't be changed here"}>—</span>
                  ) : (
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      {active && (
                        <button type="button" disabled={!canEdit} onClick={() => onEdit(m)}
                          className="text-base text-blue-600 hover:underline disabled:opacity-60">Edit</button>
                      )}
                      {active ? (
                        <button type="button" onClick={() => onSetActive(m, false)} className="text-base text-red-600 hover:underline">Deactivate</button>
                      ) : (
                        <button type="button" onClick={() => onSetActive(m, true)} className="text-base text-blue-600 hover:underline">Reactivate</button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** First two privileges as pills, the rest as "+N" (all of them in its tooltip). */
function Access({ privileges, labels }: { privileges: string[]; labels: Map<string, string> }) {
  if (privileges.length === 0) return <span className="text-muted-foreground">No access</span>;
  const names = privileges.map((p) => labels.get(p) ?? privilegeLabel(p));
  return (
    <div className="flex flex-wrap gap-1" title={names.join(", ")}>
      {names.slice(0, 2).map((n) => <RolePill key={n}>{n}</RolePill>)}
      {names.length > 2 && <RolePill>+{names.length - 2}</RolePill>}
    </div>
  );
}

/** First two programs, the rest as "+N" (all of them in the tooltip), so a busy advisor doesn't stretch the row. */
function Programs({ titles }: { titles: string[] }) {
  if (titles.length === 0) return <span className="text-muted-foreground">-</span>;
  const extra = titles.length - 2;
  return (
    <div className="flex flex-col gap-1" title={extra > 0 ? titles.join(", ") : undefined}>
      {titles.slice(0, 2).map((t, i) => (
        <span key={`${t}-${i}`} className="truncate">
          {t}
        </span>
      ))}
      {extra > 0 && <RolePill>+{extra} more</RolePill>}
    </div>
  );
}

function RolePill({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex max-w-full truncate rounded-full bg-role px-2.5 py-1 text-xs text-role-foreground">{children}</span>;
}

function Pager({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-3 border-t border-border px-6 py-4">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Button>
      <span className="text-sm text-slate-600">Page {page} of {totalPages}</span>
      <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</Button>
    </div>
  );
}

// ---- Formatting --------------------------------------------------------------------

/** "18 hours", "6 days" — how long an invitation has left (the design shows "18 hours"). */
function timeLeft(expiresAt: Date) {
  const hours = (expiresAt.getTime() - Date.now()) / 3_600_000;
  if (hours < 1) return "Under an hour";
  if (hours < 48) return `${Math.floor(hours)} hour${Math.floor(hours) === 1 ? "" : "s"}`;
  return `${Math.floor(hours / 24)} days`;
}

/** "2024-02-16 08:30" in the admin's time zone, as in the design. */
function formatDateTime(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
