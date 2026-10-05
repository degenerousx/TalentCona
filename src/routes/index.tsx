import { Link, createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleSlash2,
  Clock3,
  GraduationCap,
  Grid2X2,
  LogOut,
  Network,
  Plus,
  RefreshCcw,
  Search,
  UserRoundCog,
  WalletCards,
} from "lucide-react";
import { toast } from "sonner";

import adminAvatar from "@/assets/admin-avatar.jpg";
import logoAsset from "@/assets/logo.svg.asset.json";
import logoMarkAsset from "@/assets/logo-mark.png.asset.json";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Admin Management — Talent Cona" },
      { name: "description", content: "Invite and manage Talent Cona administrative team members." },
      { property: "og:title", content: "Admin Management — Talent Cona" },
      { property: "og:description", content: "Invite and manage Talent Cona administrative team members." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminManagement,
});

const navItems = [
  { label: "Dashboard", icon: Grid2X2 },
  { label: "Admin Management", icon: UserRoundCog, to: "/" as const },
  { label: "Manage Programs", icon: GraduationCap, to: "/manage-programs" as const },
  { label: "Financial Ops", icon: WalletCards, to: "/financial-ops" as const },
  { label: "Referrals", icon: Network, to: "/referrals" as const },
];

type Admin = {
  name: string;
  email: string;
  role: string;
  advisor: "Yes" | "No";
  programs: string;
  lastLogin: string;
};

const initialPending = [
  { name: "John Smith", email: "john.smith@angt.hub", role: "Communities Moderator", status: "Pending", expires: "18 hours" },
  { name: "Sarah Johnson", email: "sarah.j@angt.hub", role: "Financial Officer", status: "Pending", expires: "18 hours" },
  { name: "Mike Chen", email: "mike.chen@angt.hub", role: "Support Agent", status: "Expired", expires: "Expired" },
];

const initialActiveAdmins: Admin[] = [
  { name: "John Smith", email: "john.smith@angt.hub", role: "Communities Moderator", advisor: "Yes", programs: "Frontend Dev & Backend Dev", lastLogin: "2024-02-16 08:30" },
  { name: "Sarah Johnson", email: "sarah.j@angt.hub", role: "Financial Officer", advisor: "Yes", programs: "Backend Dev", lastLogin: "2024-02-16 08:30" },
  { name: "Mike Chen", email: "mike.chen@angt.hub", role: "Support Agent", advisor: "No", programs: "-", lastLogin: "2024-02-16 08:30" },
];

const programOptions = [
  { name: "Frontend Engineering", category: "Web Development" },
  { name: "Backend Development", category: "Web Development" },
  { name: "Data Science", category: "Data & AI" },
  { name: "UX/UI Design", category: "Design" },
  { name: "Mobile Development", category: "Mobile" },
  { name: "DevOps Engineering", category: "Infrastructure" },
];

const roles = ["Communities Moderator", "Financial Officer", "Support Agent", "Program Manager"];

function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center" aria-label="Talent Cona">
      {compact ? (
        <img src={logoMarkAsset.url} alt="Talent Cona" className="size-9 rounded-md object-contain" />
      ) : (
        <img src={logoAsset.url} alt="Talent Cona" className="h-12 w-auto object-contain" />
      )}
    </div>
  );
}

function AdminManagement() {
  const [tab, setTab] = useState<"pending" | "active">("pending");
  const [collapsed, setCollapsed] = useState(false);
  const [pendingAdmins, setPendingAdmins] = useState(initialPending);
  const [activeAdmins, setActiveAdmins] = useState(initialActiveAdmins);
  const [dialogMode, setDialogMode] = useState<"create" | "edit" | null>(null);
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);

  const notify = (message: string) => toast.success(message);

  function openEdit(admin: Admin) {
    setSelectedAdmin(admin);
    setDialogMode("edit");
  }

  function handleAdminSave(admin: Omit<Admin, "lastLogin">) {
    if (dialogMode === "edit" && selectedAdmin) {
      setActiveAdmins((current) => current.map((item) => item.email === selectedAdmin.email ? { ...item, ...admin } : item));
      notify(`${admin.name} was updated successfully`);
    } else {
      setPendingAdmins((current) => [...current, { name: admin.name, email: admin.email, role: admin.role, status: "Pending", expires: "24 hours" }]);
      notify(`Invitation sent to ${admin.name}`);
    }
    setDialogMode(null);
    setSelectedAdmin(null);
  }

  return (
    <div className="min-h-screen bg-app-canvas text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-[76px] items-center border-b border-border bg-background px-5 sm:px-10">
        <div className={collapsed ? "w-14" : "w-[210px]"}><Brand compact={collapsed} /></div>
        <div className="flex-1" />
        <div className="ml-auto flex items-center gap-5">
          <button className="relative grid size-9 place-items-center rounded-full text-foreground hover:bg-muted" aria-label="Notifications" onClick={() => notify("You’re all caught up") }>
            <Bell className="size-5" />
            <span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-notification" />
          </button>
          <img src={adminAvatar} alt="Administrator profile" width={816} height={816} className="size-8 rounded-full border-2 border-border object-cover" />
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-[76px] z-30 flex flex-col border-r border-border bg-background transition-[width] duration-200 ${collapsed ? "w-[76px]" : "w-[224px]"}`}>
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-7">
          {navItems.map((item) => item.to ? (
            <Button key={item.label} asChild variant="ghost" className={`h-11 w-full justify-start gap-4 px-3 text-[13px] shadow-none ${item.to === "/" ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "text-nav-foreground hover:bg-muted"}`}>
              <Link to={item.to} title={collapsed ? item.label : undefined}>
                <item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            </Button>
          ) : (
            <Button key={item.label} variant="ghost" className="h-11 w-full justify-start gap-4 px-3 text-[13px] text-nav-foreground shadow-none hover:bg-muted" title={collapsed ? item.label : undefined} onClick={() => notify(`${item.label} selected`)}>
              <item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />
              {!collapsed && <span>{item.label}</span>}
            </Button>
          ))}
        </nav>
        <div className="p-4 pb-7">
          <Button variant="destructive" className="h-12 w-full justify-start gap-4 px-4 shadow-none" onClick={() => notify("Logged out successfully") }>
            <LogOut className="size-[18px]" />
            {!collapsed && <span className="hidden sm:inline">Logout</span>}
          </Button>
        </div>
        <Button
          size="icon"
          className="absolute -right-[15px] top-[184px] size-[31px] rounded-full border-2 border-background shadow-none"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </Button>
      </aside>

      <main className={`min-h-screen pt-[76px] transition-[padding] duration-200 ${collapsed ? "pl-[76px]" : "pl-[224px]"}`}>
        <div className="mx-auto max-w-[1280px] px-6 py-8 lg:px-10">
          <div className="mb-6">
            <h1 className="text-[27px] font-bold leading-tight text-heading">Admin Management</h1>
            <p className="mt-1 text-[13px] text-foreground">Invite and manage administrative team members</p>
          </div>

          <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
            <div className="flex h-[54px] items-end gap-7 border-b border-border px-6" role="tablist" aria-label="Admin views">
              <button role="tab" aria-selected={tab === "pending"} onClick={() => setTab("pending")} className={`relative flex h-full items-center gap-2 px-1 text-[13px] ${tab === "pending" ? "font-medium text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground"}`}>
                Pending Invitations <span className="grid min-w-5 place-items-center rounded-full bg-count px-1.5 py-0.5 text-[10px] text-primary">{pendingAdmins.length}</span>
              </button>
              <button role="tab" aria-selected={tab === "active"} onClick={() => setTab("active")} className={`relative flex h-full items-center gap-2 px-1 text-[13px] ${tab === "active" ? "font-medium text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground"}`}>
                Active Admins <span className="grid min-w-5 place-items-center rounded-full bg-count px-1.5 py-0.5 text-[10px] text-primary">{activeAdmins.length}</span>
              </button>
            </div>

            <div className="flex min-h-[73px] flex-col items-stretch justify-between gap-4 px-6 py-4 sm:flex-row sm:items-center">
              <p className="text-[12px] text-muted-foreground">Manage invitation links and track acceptance status</p>
              <Button className="h-9 shrink-0 px-4 text-xs shadow-none" onClick={() => { setSelectedAdmin(null); setDialogMode("create"); }}><Plus /> Create New Admin</Button>
            </div>

            <div className="overflow-x-auto" role="tabpanel">
              {tab === "pending" ? <PendingTable admins={pendingAdmins} onAction={notify} /> : <ActiveTable admins={activeAdmins} onAction={notify} onEdit={openEdit} />}
            </div>
          </section>
        </div>
      </main>

      <AdminDialog
        key={`${dialogMode}-${selectedAdmin?.email ?? "new"}`}
        mode={dialogMode}
        admin={selectedAdmin}
        onOpenChange={(open) => { if (!open) { setDialogMode(null); setSelectedAdmin(null); } }}
        onSave={handleAdminSave}
      />
    </div>
  );
}

function AdminDialog({ mode, admin, onOpenChange, onSave }: { mode: "create" | "edit" | null; admin: Admin | null; onOpenChange: (open: boolean) => void; onSave: (admin: Omit<Admin, "lastLogin">) => void }) {
  const initialPrograms = admin?.programs && admin.programs !== "-"
    ? programOptions.filter((program) => admin.programs.includes(program.name.split(" ")[0] ?? program.name)).map((program) => program.name)
    : [];
  const [role, setRole] = useState(admin?.role ?? "");
  const [advisor, setAdvisor] = useState<"Yes" | "No" | "">(admin?.advisor ?? "");
  const [programs, setPrograms] = useState<string[]>(initialPrograms);
  const [search, setSearch] = useState("");
  const filteredPrograms = programOptions.filter((program) => `${program.name} ${program.category}`.toLowerCase().includes(search.toLowerCase()));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const email = String(form.get("email") ?? "").trim();
    if (!name || !email.includes("@") || !role || !advisor) {
      toast.error("Complete all required admin details.");
      return;
    }
    if (advisor === "Yes" && programs.length === 0) {
      toast.error("Select at least one program for this advisor.");
      return;
    }
    onSave({ name, email, role, advisor, programs: advisor === "Yes" ? programs.join(", ") : "-" });
  }

  function toggleProgram(name: string) {
    setPrograms((current) => current.includes(name) ? current.filter((program) => program !== name) : [...current, name]);
  }

  return (
    <Dialog open={mode !== null} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94vh] max-w-[504px] gap-0 overflow-y-auto p-0 [&>button]:right-4 [&>button]:top-4 [&>button]:grid [&>button]:size-5 [&>button]:place-items-center [&>button]:rounded-full [&>button]:border [&>button]:border-muted-foreground [&>button]:text-muted-foreground">
        <DialogHeader className="border-b border-border px-[18px] py-[17px]">
          <DialogTitle className="text-[16px] font-bold text-heading">{mode === "edit" ? "Edit Admin" : "Create New Admin"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit}>
          <div className="space-y-[17px] px-[18px] py-[18px]">
            <div className="grid gap-1.5"><Label htmlFor="admin-name" className="text-[11px]">Name</Label><Input id="admin-name" name="name" className="h-8 text-xs" defaultValue={admin?.name ?? ""} placeholder="John Smith" required /></div>
            <div className="grid gap-1.5"><Label htmlFor="admin-email" className="text-[11px]">Work Email</Label><Input id="admin-email" name="email" type="email" className="h-8 text-xs" defaultValue={admin?.email ?? ""} placeholder="john.smith@angt.hub" required /></div>
            <div className="grid gap-1.5"><Label className="text-[11px]">Role</Label><Select value={role} onValueChange={setRole}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select role" /></SelectTrigger><SelectContent>{roles.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent></Select></div>
            <div className="grid gap-1.5"><Label className="text-[11px]">Admin would be a program advisor?</Label><Select value={advisor} onValueChange={(value) => setAdvisor(value as "Yes" | "No")}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Select an option" /></SelectTrigger><SelectContent><SelectItem value="Yes">Yes</SelectItem><SelectItem value="No">No</SelectItem></SelectContent></Select></div>
            <div className="grid gap-1.5">
              <Label className="text-[11px]">Select Program(s)</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button type="button" variant="outline" className="h-8 w-full justify-between overflow-hidden px-3 text-xs font-normal shadow-sm">
                    <span className={programs.length ? "truncate text-foreground" : "text-muted-foreground"}>{programs.length ? programs.join(", ") : "Select programs"}</span><ChevronDown className="size-4 shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="start" sideOffset={6} className="w-[var(--radix-popover-trigger-width)] space-y-2 rounded-lg p-2 shadow-lg">
                  <div className="relative"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search Programs..." className="h-8 pl-8 text-xs" /></div>
                  <div className="max-h-[330px] space-y-2 overflow-y-auto pr-0.5">
                    {filteredPrograms.map((program) => {
                      const selected = programs.includes(program.name);
                      return <button type="button" key={program.name} onClick={() => toggleProgram(program.name)} className={`flex w-full items-start gap-2 rounded-md border p-3 text-left transition-colors ${selected ? "border-primary bg-count ring-1 ring-primary" : "border-border bg-background hover:bg-muted"}`}><Checkbox checked={selected} tabIndex={-1} aria-hidden="true" className="mt-0.5" /><span><span className="block text-xs font-bold text-heading">{program.name}</span><span className="mt-0.5 block text-[10px] text-muted-foreground">{program.category}</span></span></button>;
                    })}
                    {filteredPrograms.length === 0 && <p className="py-5 text-center text-xs text-muted-foreground">No programs found</p>}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-border px-[18px] py-3"><Button type="button" variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" size="sm">Save</Button></div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PendingTable({ admins, onAction }: { admins: typeof initialPending; onAction: (message: string) => void }) {
  return (
    <table className="w-full min-w-[860px] table-fixed border-collapse text-left">
      <thead className="bg-table-head text-[10px] font-medium text-table-label"><tr><th className="w-[17%] px-6 py-3">NAME</th><th className="w-[17%] px-3 py-3">EMAIL</th><th className="w-[17%] px-3 py-3">ROLE</th><th className="w-[17%] px-3 py-3">STATUS</th><th className="w-[17%] px-3 py-3">EXPIRES</th><th className="w-[15%] px-3 py-3">ACTIONS</th></tr></thead>
      <tbody>{admins.map((person) => <tr key={person.email} className="border-t border-border text-[12px]"><td className="px-6 py-5 font-medium">{person.name}</td><td className="px-3 py-5 text-[11px]">{person.email}</td><td className="px-3 py-5"><RolePill>{person.role}</RolePill></td><td className="px-3 py-5"><span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10px] ${person.status === "Expired" ? "bg-expired text-expired-foreground" : "bg-pending text-pending-foreground"}`}><Clock3 className="size-3" />{person.status}</span></td><td className={`px-3 py-5 ${person.expires === "Expired" ? "text-destructive" : ""}`}>{person.expires}</td><td className="px-3 py-5"><div className="flex items-center gap-2"><button onClick={() => onAction(`Invitation resent to ${person.name}`)} className="inline-flex items-center gap-1 text-action hover:underline"><RefreshCcw className="size-3" /> Resend</button><button onClick={() => onAction(`${person.name}’s invitation was revoked`)} className="inline-flex items-center gap-1 text-destructive hover:underline"><CircleSlash2 className="size-3" /> Revoke</button></div></td></tr>)}</tbody>
    </table>
  );
}

function ActiveTable({ admins, onAction, onEdit }: { admins: Admin[]; onAction: (message: string) => void; onEdit: (admin: Admin) => void }) {
  return (
    <table className="w-full min-w-[980px] table-fixed border-collapse text-left">
      <thead className="bg-table-head text-[10px] font-medium text-table-label"><tr><th className="w-[14%] px-6 py-3">NAME</th><th className="w-[15%] px-3 py-3">EMAIL</th><th className="w-[16%] px-3 py-3">ROLE</th><th className="w-[16%] px-3 py-3">IS A PROGRAM ADVISOR</th><th className="w-[15%] px-3 py-3">PROGRAMS</th><th className="w-[15%] px-3 py-3">LAST LOGIN</th><th className="w-[14%] px-3 py-3">ACTIONS</th></tr></thead>
      <tbody>{admins.map((person) => <tr key={person.email} className="border-t border-border text-[12px]"><td className="px-6 py-5 font-medium">{person.name}</td><td className="px-3 py-5 text-[11px]">{person.email}</td><td className="px-3 py-5"><RolePill>{person.role}</RolePill></td><td className="px-3 py-5 text-muted-foreground">{person.advisor}</td><td className="px-3 py-5 leading-4 text-muted-foreground">{person.programs}</td><td className="px-3 py-5 whitespace-nowrap text-muted-foreground">{person.lastLogin}</td><td className="px-3 py-5"><div className="flex items-center gap-2 whitespace-nowrap"><button onClick={() => onEdit(person)} className="text-action hover:underline">Edit Role</button><button onClick={() => onAction(`${person.name} was deactivated`)} className="text-destructive hover:underline">Deactivate</button></div></td></tr>)}</tbody>
    </table>
  );
}

function RolePill({ children }: { children: string }) {
  return <span className="inline-flex whitespace-nowrap rounded-full bg-role px-2.5 py-1 text-[10px] text-role-foreground">{children}</span>;
}