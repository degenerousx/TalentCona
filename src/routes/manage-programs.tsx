import { Link, createFileRoute } from "@tanstack/react-router";
import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Grid2X2,
  ImagePlus,
  LogOut,
  MoreVertical,
  Network,
  Pencil,
  Plus,
  Power,
  Settings,
  Trash2,
  UserRoundCog,
  Users,
  WalletCards,
} from "lucide-react";
import { toast } from "sonner";

import adminAvatar from "@/assets/admin-avatar.jpg";
import logoAsset from "@/assets/logo.svg.asset.json";
import logoMarkAsset from "@/assets/logo-mark.png.asset.json";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/manage-programs")({
  head: () => ({
    meta: [
      { title: "Manage Programs — Talent Cona" },
      { name: "description", content: "Manage Talent Cona programs, schools, assessments, and grading configurations." },
      { property: "og:title", content: "Manage Programs — Talent Cona" },
      { property: "og:description", content: "Manage Talent Cona programs, schools, assessments, and grading configurations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ManageProgramsPage,
});

type SchoolStatus = "Active" | "Inactive";
type Audience = "For Individuals" | "For Businesses" | "All Audiences";
type School = {
  id: number;
  name: string;
  status: SchoolStatus;
  description: string;
  programs: number;
  students: number;
  created: string;
  audience: Exclude<Audience, "All Audiences">;
};

type ProgramStatus = "Active" | "Draft";
type Program = {
  id: number;
  name: string;
  description: string;
  school: string;
  duration: string;
  modules: number;
  students: number;
  status: ProgramStatus;
};

type ProgramDraft = {
  school: string;
  title: string;
  description: string;
  duration: string;
  coverName: string;
  about: string;
  benefits: string[];
  learning: string[];
  outcomes: string[];
  fee: string;
  discountEnabled: "Yes" | "No";
  discount: string;
};

const initialSchools: School[] = [
  { id: 1, name: "School of Engineering", status: "Active", description: "Technical programs covering software development, systems design, and engineering fundamentals.", programs: 5, students: 342, created: "1 Sept 2024", audience: "For Individuals" },
  { id: 2, name: "School of Design", status: "Active", description: "Creative programs spanning UI/UX, product design, brand identity, and visual communication.", programs: 3, students: 156, created: "1 Sept 2024", audience: "For Individuals" },
  { id: 3, name: "School of Business", status: "Active", description: "Business strategy, entrepreneurship, operations management, and leadership development.", programs: 4, students: 198, created: "15 Nov 2024", audience: "For Businesses" },
  { id: 4, name: "School of Data Science", status: "Active", description: "Analytics, machine learning, data engineering, and AI-driven decision making.", programs: 3, students: 289, created: "10 Jan 2025", audience: "For Individuals" },
  { id: 5, name: "School of Product", status: "Inactive", description: "Product management, roadmap strategy, user research, and go-to-market execution.", programs: 2, students: 112, created: "20 Mar 2025", audience: "For Businesses" },
];

const initialPrograms: Program[] = [
  { id: 1, name: "Full-Stack Development", description: "Complete web development from frontend to backend", school: "School of Engineering", duration: "6 months", modules: 12, students: 342, status: "Active" },
  { id: 2, name: "Data Science", description: "Advanced data analysis and machine learning", school: "School of Data Science", duration: "8 months", modules: 15, students: 289, status: "Active" },
  { id: 3, name: "UI/UX Design", description: "User interface and experience design fundamentals", school: "School of Design", duration: "4 months", modules: 9, students: 156, status: "Draft" },
];

const defaultListItems = [
  "16-24 weeks of comprehensive front-end training from beginner to advanced",
  "Hands-on labs, projects, and real-world assessments",
];

const emptyProgramDraft: ProgramDraft = {
  school: "",
  title: "",
  description: "",
  duration: "",
  coverName: "",
  about: "",
  benefits: [...defaultListItems],
  learning: [...defaultListItems],
  outcomes: [...defaultListItems],
  fee: "",
  discountEnabled: "No",
  discount: "0",
};

const navItems = [
  { label: "Dashboard", icon: Grid2X2 },
  { label: "Admin Management", icon: UserRoundCog, to: "/" as const },
  { label: "Manage Programs", icon: GraduationCap, to: "/manage-programs" as const },
  { label: "Financial Ops", icon: WalletCards, to: "/financial-ops" as const },
  { label: "Referrals", icon: Network, to: "/referrals" as const },
];

function Brand({ compact = false }: { compact?: boolean }) {
  return compact
    ? <img src={logoMarkAsset.url} alt="Talent Cona" className="size-9 rounded-md object-contain" />
    : <img src={logoAsset.url} alt="Talent Cona" className="h-12 w-auto object-contain" />;
}

function ManageProgramsPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [tab, setTab] = useState<"schools" | "programs">("schools");
  const [audience, setAudience] = useState<Audience>("All Audiences");
  const [status, setStatus] = useState<"All" | SchoolStatus>("All");
  const [schools, setSchools] = useState(initialSchools);
  const [programs, setPrograms] = useState(initialPrograms);
  const [programSchool, setProgramSchool] = useState("All Schools");
  const [programView, setProgramView] = useState<"list" | "create">("list");
  const [programStep, setProgramStep] = useState<1 | 2 | 3>(1);
  const [programDraft, setProgramDraft] = useState<ProgramDraft>(emptyProgramDraft);
  const [editing, setEditing] = useState<School | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  const visibleSchools = useMemo(() => schools.filter((school) =>
    (audience === "All Audiences" || school.audience === audience) &&
    (status === "All" || school.status === status)
  ), [audience, schools, status]);

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function saveSchool(values: Pick<School, "name" | "description" | "audience" | "status">) {
    if (editing) {
      setSchools((current) => current.map((school) => school.id === editing.id ? { ...school, ...values } : school));
      toast.success(`${values.name} was updated`);
    } else {
      setSchools((current) => [...current, { ...values, id: Date.now(), programs: 0, students: 0, created: "20 Sept 2026" }]);
      toast.success(`${values.name} was created`);
    }
    setDialogOpen(false);
    setEditing(null);
  }

  function toggleSchool(school: School) {
    const nextStatus: SchoolStatus = school.status === "Active" ? "Inactive" : "Active";
    setSchools((current) => current.map((item) => item.id === school.id ? { ...item, status: nextStatus } : item));
    toast.success(`${school.name} is now ${nextStatus.toLowerCase()}`);
  }

  function beginProgramCreation() {
    setProgramDraft({ ...emptyProgramDraft, benefits: [...defaultListItems], learning: [...defaultListItems], outcomes: [...defaultListItems] });
    setProgramStep(1);
    setProgramView("create");
  }

  function finishProgram(statusValue: ProgramStatus) {
    if (!programDraft.school || !programDraft.title.trim() || !programDraft.description.trim() || !programDraft.duration.trim()) {
      toast.error("Complete the required basic details before saving.");
      setProgramStep(1);
      return;
    }
    setPrograms((current) => [...current, {
      id: Date.now(), name: programDraft.title.trim(), description: programDraft.description.trim(),
      school: programDraft.school, duration: programDraft.duration.trim(), modules: 0, students: 0, status: statusValue,
    }]);
    setTab("programs");
    setProgramView("list");
    toast.success(statusValue === "Active" ? "Program published successfully" : "Program saved as draft");
  }

  return (
    <div className="min-h-screen bg-app-canvas text-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-[76px] items-center border-b border-border bg-background px-5 sm:px-10">
        <div className={collapsed ? "w-14" : "w-[210px]"}><Brand compact={collapsed} /></div>
        <div className="flex-1" />
        <div className="ml-auto flex items-center gap-5">
          <Button size="icon" variant="ghost" className="relative rounded-full" aria-label="Notifications" onClick={() => toast.success("You’re all caught up")}><Bell className="size-5" /><span className="absolute right-1.5 top-1.5 size-1.5 rounded-full bg-notification" /></Button>
          <img src={adminAvatar} alt="Administrator profile" width={816} height={816} className="size-8 rounded-full border-2 border-border object-cover" />
        </div>
      </header>

      <aside className={`fixed bottom-0 left-0 top-[76px] z-30 flex flex-col border-r border-border bg-background transition-[width] duration-200 ${collapsed ? "w-[76px]" : "w-[224px]"}`}>
        <nav className="flex-1 space-y-1.5 overflow-y-auto px-4 py-7">
          {navItems.map((item) => item.to ? (
            <Button key={item.label} asChild variant="ghost" className={`h-11 w-full justify-start gap-4 px-3 text-[13px] shadow-none ${item.to === "/manage-programs" ? "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground" : "text-nav-foreground hover:bg-muted"}`}>
              <Link to={item.to} title={collapsed ? item.label : undefined}><item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}</Link>
            </Button>
          ) : (
            <Button key={item.label} variant="ghost" className="h-11 w-full justify-start gap-4 px-3 text-[13px] text-nav-foreground shadow-none hover:bg-muted" title={collapsed ? item.label : undefined} onClick={() => toast.success(`${item.label} selected`)}><item.icon className="size-[19px] shrink-0" strokeWidth={1.8} />{!collapsed && <span>{item.label}</span>}</Button>
          ))}
        </nav>
        <div className="p-4 pb-7"><Button variant="destructive" className="h-12 w-full justify-start gap-4 px-4 shadow-none" onClick={() => toast.success("Logged out successfully")}><LogOut className="size-[18px]" />{!collapsed && <span>Logout</span>}</Button></div>
        <Button size="icon" className="absolute -right-[15px] top-[184px] size-[31px] rounded-full border-2 border-background shadow-none" onClick={() => setCollapsed((value) => !value)} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>{collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}</Button>
      </aside>

      <main className={`min-h-screen pt-[76px] transition-[padding] duration-200 ${collapsed ? "pl-[76px]" : "pl-[224px]"}`}>
        <div className="mx-auto max-w-[1280px] px-6 py-8 lg:px-10">
          {programView === "list" ? <div className="mb-6"><h1 className="text-[27px] font-bold leading-tight text-heading">Manage Programs</h1><p className="mt-1 text-[13px]">Manage programs, modules, assessments, and grading configurations</p></div> : null}

          {programView === "create" ? (
            <ProgramWizard
              draft={programDraft}
              schools={schools}
              step={programStep}
              onBack={() => programStep === 1 ? setProgramView("list") : setProgramStep((programStep - 1) as 1 | 2)}
              onChange={setProgramDraft}
              onContinue={() => {
                if (programStep === 1 && (!programDraft.school || !programDraft.title.trim() || !programDraft.description.trim() || !programDraft.duration.trim() || !programDraft.coverName)) {
                  toast.error("Complete all basic details and choose a cover image.");
                  return;
                }
                if (programStep === 2 && !programDraft.about.trim()) { toast.error("Add the program overview before continuing."); return; }
                setProgramStep((programStep + 1) as 2 | 3);
              }}
              onSaveDraft={() => finishProgram("Draft")}
              onPublish={() => finishProgram("Active")}
            />
          ) : <section className="overflow-hidden rounded-lg border border-border bg-card shadow-card">
            <div className="flex h-[54px] items-end gap-8 border-b border-border px-6" role="tablist" aria-label="Program management views">
              <TabButton active={tab === "schools"} onClick={() => setTab("schools")} label="Schools" count={schools.length} />
              <TabButton active={tab === "programs"} onClick={() => setTab("programs")} label="Programs" count={programs.length} />
            </div>

            {tab === "schools" ? (
              <>
                <div className="flex flex-col gap-4 border-b border-border px-6 py-4 md:flex-row md:items-center md:justify-between">
                  <div><h2 className="text-[14px] font-bold text-heading">All Schools</h2><p className="mt-0.5 text-[11px]">Schools group programs by academic discipline.</p></div>
                  <div className="flex flex-col gap-3 sm:flex-row">
                     <Select value={audience} onValueChange={(value) => setAudience(value as Audience)}><SelectTrigger aria-label="Audience filter" className="h-9 w-full text-xs sm:w-[170px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All Audiences">All Audiences</SelectItem><SelectItem value="For Individuals">For Individuals</SelectItem><SelectItem value="For Businesses">For Businesses</SelectItem></SelectContent></Select>
                    <Select value={status} onValueChange={(value) => setStatus(value as "All" | SchoolStatus)}><SelectTrigger aria-label="Status filter" className="h-9 w-full text-xs sm:w-[98px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All">All</SelectItem><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select>
                    <Button className="h-9 px-4 text-xs shadow-none" onClick={openCreate}><Plus className="size-4" /> Create School</Button>
                  </div>
                </div>
                <div className="space-y-3 p-5">
                  {visibleSchools.map((school) => <SchoolCard key={school.id} school={school} onEdit={() => { setEditing(school); setDialogOpen(true); }} onToggle={() => toggleSchool(school)} onView={() => { setTab("programs"); toast.success(`Showing programs for ${school.name}`); }} />)}
                  {visibleSchools.length === 0 && <div className="py-14 text-center text-sm text-muted-foreground">No schools match these filters.</div>}
                </div>
              </>
            ) : <ProgramsPanel programs={programs} school={programSchool} schools={schools} onSchoolChange={setProgramSchool} onCreate={beginProgramCreation} onDelete={(program) => { setPrograms((current) => current.filter((item) => item.id !== program.id)); toast.success(`${program.name} was deleted`); }} />}
          </section>}
        </div>
      </main>

      <SchoolDialog key={`${editing?.id ?? "new"}-${dialogOpen}`} open={dialogOpen} school={editing} onOpenChange={setDialogOpen} onSave={saveSchool} />
    </div>
  );
}

function TabButton({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count: number }) {
  return <Button type="button" variant="ghost" role="tab" aria-selected={active} onClick={onClick} className={`relative flex h-full rounded-none px-3 text-[13px] shadow-none hover:bg-transparent ${active ? "font-semibold text-primary after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-primary" : "text-muted-foreground"}`}>{label}<span className="grid min-w-5 place-items-center rounded-full bg-count px-1.5 py-0.5 text-[10px] text-primary">{count}</span></Button>;
}

function SchoolCard({ school, onEdit, onToggle, onView }: { school: School; onEdit: () => void; onToggle: () => void; onView: () => void }) {
  return (
    <article className="relative rounded-md border border-border bg-background px-6 py-5 shadow-card before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:rounded-l-md before:bg-primary">
      <div className="pr-10">
        <div className="flex flex-wrap items-center gap-2"><h3 className="text-[13px] font-bold text-heading">{school.name}</h3><span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-medium ${school.status === "Active" ? "bg-emerald-50 text-emerald-600" : "bg-muted text-muted-foreground"}`}><CheckCircle2 className="size-3" />{school.status}</span></div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">{school.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] text-muted-foreground"><span className="inline-flex items-center gap-1"><BookOpen className="size-3" /><strong className="font-semibold text-foreground">{school.programs}</strong> programs</span><span className="inline-flex items-center gap-1"><Users className="size-3" /><strong className="font-semibold text-foreground">{school.students}</strong> students</span><span>Created {school.created}</span></div>
      </div>
      <DropdownMenu><DropdownMenuTrigger asChild><Button size="icon" variant="ghost" className="absolute right-3 top-3 size-8" aria-label={`Actions for ${school.name}`}><MoreVertical className="size-4" /></Button></DropdownMenuTrigger><DropdownMenuContent align="end" className="w-44"><DropdownMenuItem onSelect={onEdit}><Pencil /> Edit School</DropdownMenuItem><DropdownMenuItem onSelect={onToggle}><Power /> {school.status === "Active" ? "Deactivate" : "Activate"}</DropdownMenuItem><DropdownMenuItem onSelect={onView}><BookOpen /> View Programs</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
    </article>
  );
}

function ProgramsPanel({ programs, school, schools, onSchoolChange, onCreate, onDelete }: { programs: Program[]; school: string; schools: School[]; onSchoolChange: (value: string) => void; onCreate: () => void; onDelete: (program: Program) => void }) {
  const visiblePrograms = programs.filter((program) => school === "All Schools" || program.school === school);
  return <div><div className="flex flex-col gap-4 border-b border-border px-6 py-4 md:flex-row md:items-center md:justify-between"><div><h2 className="text-[14px] font-bold text-heading">All Programs</h2><p className="mt-0.5 text-[11px]">Create and manage educational programs with modules, assessments, and grading</p></div><div className="flex flex-col gap-3 sm:flex-row"><Select value={school} onValueChange={onSchoolChange}><SelectTrigger aria-label="School filter" className="h-9 w-full text-xs sm:w-[170px]"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="All Schools">All Schools</SelectItem>{schools.map((item) => <SelectItem key={item.id} value={item.name}>{item.name}</SelectItem>)}</SelectContent></Select><Button className="h-9 px-4 text-xs shadow-none" onClick={onCreate}><Plus className="size-4" /> Create Program</Button></div></div><div className="overflow-x-auto"><table className="w-full min-w-[850px] border-collapse"><thead><tr className="bg-table-head">{["PROGRAM", "DURATION", "MODULES", "STUDENTS", "STATUS", "ACTIONS"].map((column) => <th key={column} className="px-6 py-4 text-left text-[9px] font-semibold text-table-label">{column}</th>)}</tr></thead><tbody>{visiblePrograms.map((program) => <tr key={program.id} className="border-t border-border"><td className="px-6 py-7"><p className="text-[11px] font-semibold text-heading">{program.name}</p><p className="mt-1 max-w-[250px] text-[10px] text-muted-foreground">{program.description}</p></td><td className="px-6 py-7 text-[10px]">{program.duration}</td><td className="px-6 py-7 text-[10px]">{program.modules}</td><td className="px-6 py-7 text-[10px]">{program.students}</td><td className="px-6 py-7"><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${program.status === "Active" ? "bg-finance-positive-soft text-finance-positive" : "bg-pending text-pending-foreground"}`}>{program.status}</span></td><td className="px-6 py-7"><div className="flex items-center gap-1"><Button size="icon" variant="ghost" className="size-8 text-primary" aria-label={`Configure ${program.name}`} onClick={() => toast.success(`${program.name} settings opened`)}><Settings className="size-4" /></Button><Button size="icon" variant="ghost" className="size-8 text-action" aria-label={`Edit ${program.name}`} onClick={() => toast.success(`${program.name} selected for editing`)}><Pencil className="size-4" /></Button><Button size="icon" variant="ghost" className="size-8 text-destructive" aria-label={`Delete ${program.name}`} onClick={() => onDelete(program)}><Trash2 className="size-4" /></Button></div></td></tr>)}</tbody></table>{visiblePrograms.length === 0 && <p className="py-12 text-center text-sm text-muted-foreground">No programs found for this school.</p>}</div></div>;
}

function ProgramWizard({ draft, schools, step, onBack, onChange, onContinue, onSaveDraft, onPublish }: { draft: ProgramDraft; schools: School[]; step: 1 | 2 | 3; onBack: () => void; onChange: (draft: ProgramDraft) => void; onContinue: () => void; onSaveDraft: () => void; onPublish: () => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const update = <K extends keyof ProgramDraft>(key: K, value: ProgramDraft[K]) => onChange({ ...draft, [key]: value });
  function chooseCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 10 * 1024 * 1024) { toast.error("Choose a PNG or JPG image up to 10MB."); return; }
    update("coverName", file.name);
  }
  return <div><div className="mb-5"><Button variant="ghost" className="h-auto gap-1 p-0 text-[27px] font-bold text-heading hover:bg-transparent" onClick={onBack}><ArrowLeft className="size-6" />Create New Program</Button></div><div className="mb-6"><div className="grid h-1 grid-cols-3 overflow-hidden rounded-full bg-background">{[1, 2, 3].map((number) => <span key={number} className={number <= step ? "bg-finance-positive" : "bg-background"} />)}</div><div className="mt-2 grid grid-cols-3 text-[10px]"><span className={step === 1 ? "text-primary" : ""}>Basic Details</span><span className={`text-center ${step === 2 ? "text-primary" : ""}`}>More Details</span><span className={`text-right ${step === 3 ? "text-primary" : ""}`}>Pricing</span></div></div>
  {step === 1 && <section className="rounded-md border border-border bg-card p-6 shadow-card"><div className="grid gap-4"><FieldLabel text="School *"><Select value={draft.school} onValueChange={(value) => update("school", value)}><SelectTrigger><SelectValue placeholder="Select a school" /></SelectTrigger><SelectContent>{schools.map((school) => <SelectItem key={school.id} value={school.name}>{school.name}</SelectItem>)}</SelectContent></Select></FieldLabel><FieldLabel text="Program Title *"><Input value={draft.title} onChange={(event) => update("title", event.target.value)} placeholder="Full-Stack Development" maxLength={100} /></FieldLabel><FieldLabel text="Description *"><textarea value={draft.description} onChange={(event) => update("description", event.target.value)} placeholder="Brief description of the program" maxLength={500} className="min-h-24 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" /></FieldLabel><FieldLabel text="Duration *"><Input value={draft.duration} onChange={(event) => update("duration", event.target.value)} placeholder="6 months" maxLength={50} /></FieldLabel><FieldLabel text="Cover Image *"><input ref={fileInput} className="hidden" type="file" accept="image/png,image/jpeg" onChange={chooseCover} /><Button type="button" variant="outline" className="h-40 w-full flex-col gap-2 border-dashed text-muted-foreground" onClick={() => fileInput.current?.click()}><ImagePlus className="size-9 text-heading" /><span className="text-xs text-heading">{draft.coverName || "Click to upload cover image"}</span><span className="text-[10px]">PNG, JPG up to 10MB</span></Button></FieldLabel></div></section>}
  {step === 2 && <div className="space-y-4"><section className="rounded-md border border-border bg-card p-6 shadow-card"><FieldLabel text="About This Program *"><textarea value={draft.about} onChange={(event) => update("about", event.target.value)} placeholder="Brief description of the program" maxLength={1000} className="min-h-24 w-full resize-none rounded-md border border-input bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" /></FieldLabel></section><DynamicList title="What You’ll Get *" items={draft.benefits} onChange={(items) => update("benefits", items)} /><DynamicList title="What You’ll Learn *" items={draft.learning} onChange={(items) => update("learning", items)} /><DynamicList title="Expected Outcomes *" items={draft.outcomes} onChange={(items) => update("outcomes", items)} /></div>}
  {step === 3 && <section className="rounded-md border border-border bg-card p-6 shadow-card"><div className="grid gap-4"><FieldLabel text="Program Fee *"><Input inputMode="decimal" value={draft.fee} onChange={(event) => update("fee", event.target.value.replace(/[^0-9.]/g, ""))} placeholder="₦ 0" /></FieldLabel><FieldLabel text="Enable Discount *"><Select value={draft.discountEnabled} onValueChange={(value) => update("discountEnabled", value as "Yes" | "No")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="No">No</SelectItem><SelectItem value="Yes">Yes</SelectItem></SelectContent></Select></FieldLabel><FieldLabel text="% Discount *"><Input type="number" min="0" max="100" disabled={draft.discountEnabled === "No"} value={draft.discount} onChange={(event) => update("discount", event.target.value)} placeholder="0" /></FieldLabel></div></section>}
  <div className="mt-8 flex justify-end gap-3"><Button variant="outline" onClick={onSaveDraft}>Save as Draft</Button>{step < 3 ? <Button onClick={onContinue}>Continue</Button> : <Button onClick={onPublish}>Publish Program</Button>}</div></div>;
}

function FieldLabel({ text, children }: { text: string; children: React.ReactNode }) {
  return <div className="grid gap-2"><Label className="text-[11px] text-heading">{text}</Label>{children}</div>;
}

function DynamicList({ title, items, onChange }: { title: string; items: string[]; onChange: (items: string[]) => void }) {
  return <section className="rounded-md border border-border bg-card p-6 shadow-card"><Label className="text-[11px] text-heading">{title}</Label><div className="mt-3 space-y-2">{items.map((item, index) => <div key={`${title}-${index}`} className="flex gap-2"><Input value={item} onChange={(event) => onChange(items.map((value, itemIndex) => itemIndex === index ? event.target.value : value))} maxLength={300} /><Button size="icon" variant="ghost" className="shrink-0 text-destructive" aria-label={`Remove item ${index + 1}`} onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}><Trash2 className="size-4" /></Button></div>)}<Button variant="outline" className="h-8 w-full text-[10px] text-heading" onClick={() => onChange([...items, ""])}><Plus className="size-3" />Add More</Button></div></section>;
}

function SchoolDialog({ open, school, onOpenChange, onSave }: { open: boolean; school: School | null; onOpenChange: (open: boolean) => void; onSave: (school: Pick<School, "name" | "description" | "audience" | "status">) => void }) {
  const [audience, setAudience] = useState<Exclude<Audience, "All Audiences">>(school?.audience ?? "For Individuals");
  const [status, setStatus] = useState<SchoolStatus>(school?.status ?? "Active");
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name") ?? "").trim();
    const description = String(form.get("description") ?? "").trim();
    if (!name || !description) { toast.error("Enter a school name and description."); return; }
    onSave({ name, description, audience, status });
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-w-[500px] gap-0 p-0"><DialogHeader className="border-b border-border px-5 py-5"><DialogTitle className="text-base text-heading">{school ? "Edit School" : "Create School"}</DialogTitle></DialogHeader><form onSubmit={submit}><div className="space-y-4 p-5"><div className="grid gap-1.5"><Label htmlFor="school-name" className="text-xs">Name</Label><Input id="school-name" name="name" defaultValue={school?.name ?? ""} placeholder="School name" required /></div><div className="grid gap-1.5"><Label htmlFor="school-description" className="text-xs">Description</Label><Input id="school-description" name="description" defaultValue={school?.description ?? ""} placeholder="Brief description" required /></div><div className="grid gap-1.5"><Label className="text-xs">Target Audience</Label><Select value={audience} onValueChange={(value) => setAudience(value as Exclude<Audience, "All Audiences">)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="For Individuals">For Individuals</SelectItem><SelectItem value="For Businesses">For Businesses</SelectItem></SelectContent></Select></div><div className="grid gap-1.5"><Label className="text-xs">Status</Label><Select value={status} onValueChange={(value) => setStatus(value as SchoolStatus)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Active">Active</SelectItem><SelectItem value="Inactive">Inactive</SelectItem></SelectContent></Select></div></div><div className="flex justify-end gap-2 border-t border-border px-5 py-4"><Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit">Save</Button></div></form></DialogContent></Dialog>;
}