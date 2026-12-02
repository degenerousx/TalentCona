"use client";

import { Lock } from "lucide-react";
import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";
import { navItemFor } from "@/config/navigation";
import { useCan, useIsProgramAdvisor, type Privilege } from "@/lib/permissions";

/**
 * Blocks admin pages the signed-in admin has no privilege for — including
 * typing the URL directly. The required privilege comes from the matching
 * sidebar item in src/config/navigation.ts, so every page under a module is
 * covered without per-module code. Items marked `advisorsOnly` are blocked the
 * same way for admins who aren't Program Advisors.
 *
 * UX only: the backend must still answer 403 to these admins.
 */
export default function RequirePrivilege({ children }: { children: React.ReactNode }) {
  const item = navItemFor(usePathname());
  if (item?.advisorsOnly) return <AdvisorGate>{children}</AdvisorGate>;
  return item?.privilege ? <Gate privilege={item.privilege}>{children}</Gate> : children;
}

function Gate({ privilege, children }: { privilege: Privilege; children: React.ReactNode }) {
  if (useCan(privilege)) return children;
  return (
    <NoAccess description="Your admin account doesn't have permission for this section. Ask a super admin if you need it." />
  );
}

function AdvisorGate({ children }: { children: React.ReactNode }) {
  if (useIsProgramAdvisor()) return children;
  return (
    <NoAccess description="This section is for program advisors. Ask a super admin to make you a program advisor if you need it." />
  );
}

function NoAccess({ description }: { description: string }) {
  return (
    <div className="p-8">
      <EmptyState
        icon={Lock}
        title="You don't have access to this page"
        description={description}
        action={
          <ButtonLink href="/dashboard" size="md">
            Back to Dashboard
          </ButtonLink>
        }
      />
    </div>
  );
}
