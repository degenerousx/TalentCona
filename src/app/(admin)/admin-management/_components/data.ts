/** Admin Management UI types. The screen reads the backend through ./api.ts. */

/** A privilege as the catalog describes it. `id` is the backend name, e.g. MANAGE_USERS. */
export type PrivilegeOption = {
  id: string;
  label: string;
  group: string;
  description: string | null;
};

export type ProgramRef = { id: string; title: string };

/** A program the invite form can assign an advisor to. */
export type ProgramOption = ProgramRef & { school: string | null };

export type AdminStatus = "Active" | "Inactive";

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  status: AdminStatus;
  lastLogin: Date | null;
  isSuperAdmin: boolean;
  privileges: string[];
  isProgramAdvisor: boolean;
  programs: ProgramRef[];
  /** Has set up an authenticator. */
  mfaEnabled: boolean;
};

export type Invitation = {
  id: string;
  name: string;
  email: string;
  expiresAt: Date;
  isExpired: boolean;
  privileges: string[];
  isProgramAdvisor: boolean;
  programs: ProgramRef[];
  invitedBy: string | null;
};

/** What the invite and edit forms send. Name and email can't change after the invite. */
export type AdminDraft = {
  name: string;
  email: string;
  privileges: string[];
  isProgramAdvisor: boolean;
  programIds: string[];
};

