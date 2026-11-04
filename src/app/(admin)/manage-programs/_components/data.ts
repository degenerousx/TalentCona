/**
 * Manage Programs — the UI types every screen uses, from the Figma frames
 * (section "Manage Programs", 293:19524, and 293:17832–293:18221 for the
 * module assessment).
 *
 * The screens load real data through ./api.ts, which maps the backend's shapes
 * onto these types.
 */

import type { PillTone } from "@/components/ui/Pill";

/* -------------------------------------------------------------------------- */
/* Schools                                                                    */
/* -------------------------------------------------------------------------- */

export type SchoolStatus = "Active" | "Inactive";
export type SchoolType = "For Individuals" | "For Business(es)";

export type School = {
  id: string;
  name: string;
  description: string;
  type: SchoolType;
  status: SchoolStatus;
  programs: number;
  students: number;
  created: string;
};

/* -------------------------------------------------------------------------- */
/* Programs                                                                   */
/* -------------------------------------------------------------------------- */

export type ProgramStatus = "Published" | "Draft" | "Archived";

/** Pill colour per status: Published green, Draft yellow, Archived grey. */
export const programStatusTone: Record<ProgramStatus, PillTone> = {
  Published: "green",
  Draft: "yellow",
  Archived: "neutral",
};
export type DurationUnit = "Week" | "Month";

export type Program = {
  id: string;
  name: string;
  description: string;
  /** School name, for display. */
  school: string;
  schoolId: string;
  /** Display text, e.g. "6 months". */
  duration: string;
  modules: number;
  students: number;
  status: ProgramStatus;
};

/* -------------------------------------------------------------------------- */
/* Program detail: modules and their content                                  */
/* -------------------------------------------------------------------------- */

export type ModuleStatus = "Published" | "Draft";

export type Lesson = {
  id: string;
  title: string;
  /** Video length as "mm:ss", or "No video". */
  duration: string;
  description?: string;
  /** Private files — viewed through openMedia(id). */
  videoAssetId?: string;
  /** Whether the lesson has a script (transcript), and how it was given. */
  script?: "file" | "pasted";
  scriptAssetId?: string;
  /** The script's timed lines, as the backend read them from the file or pasted text. */
  scriptLines?: ScriptLine[];
};

/** One caption of a lesson script; times in seconds. */
export type ScriptLine = { start: number; end: number; text: string };

/** Content types offered by the "Add Resource" dropdown. */
export type ResourceKind = "PDF" | "LINK" | "ATTACHMENT";

export type Resource = {
  id: string;
  title: string;
  kind: ResourceKind;
  /** File size for uploads; links have none. */
  size?: string;
  note?: string;
  url?: string;
  /** Uploaded PDF / file — private, viewed through openMedia(id). */
  fileAssetId?: string;
};

export type OptionKey = "A" | "B" | "C" | "D";

export type Question = {
  id: string;
  question: string;
  options: Record<OptionKey, string>;
  answer: OptionKey;
  points: number;
  duration: number;
};

/** Graded by the program's Mini Project rubric — there is no per-project rubric. */
export type MiniProject = {
  id: string;
  title: string;
  description: string;
  totalScore: number;
  passPercentage: number;
};

export type ProgramModule = {
  id: string;
  order: number;
  title: string;
  status: ModuleStatus;
  completion: number;
  /** Pass mark of the MCQ assessment, shown as "MCQ Pass: 70%". */
  mcqPass?: number;
  miniProjectRequired?: boolean;
  /** Scripts live on lessons (their transcript), not in a list of their own. */
  lessons: Lesson[];
  resources: Resource[];
  questions: Question[];
  miniProjects: MiniProject[];
};

export type RubricCriterion = {
  id: string;
  name: string;
  weight: number;
  maxScore: number;
  description: string;
};

export type ProgramDetail = Program & {
  avgCompletion: number;
  modulesList: ProgramModule[];
  miniProjectRubric: RubricCriterion[];
  finalProjectRubric: RubricCriterion[];
  /** Everything the edit wizard needs. */
  draft: ProgramDraft;
};

/* -------------------------------------------------------------------------- */
/* Create / edit program wizard                                               */
/* -------------------------------------------------------------------------- */

export type ProgramDraft = {
  schoolId: string;
  title: string;
  description: string;
  /** Number typed by the admin, kept as text while editing. */
  durationValue: string;
  durationUnit: "" | DurationUnit;
  whatYoullGet: string[];
  whatYoullLearn: string[];
  outcomes: string[];
  /** Naira, as typed. */
  fee: string;
  discountEnabled: "" | "Yes" | "No";
  discount: string;
  /** The saved cover (read-only here — a new one is uploaded with setProgramCover). */
  coverUrl?: string;
};

/** A new program starts with one empty row per list; empty rows aren't saved. */
export const emptyDraft: ProgramDraft = {
  schoolId: "",
  title: "",
  description: "",
  durationValue: "",
  durationUnit: "",
  whatYoullGet: [""],
  whatYoullLearn: [""],
  outcomes: [""],
  fee: "",
  discountEnabled: "",
  discount: "",
};

/* -------------------------------------------------------------------------- */
/* Module assessment (preview of the learner test, frames 293:17832–18221)    */
/* -------------------------------------------------------------------------- */

export type AssessmentQuestion = {
  id: string;
  prompt: string;
  points: number;
  /** Multiple-choice options; without them the preview shows a text answer box. */
  options?: Record<OptionKey, string>;
};

export type Assessment = {
  course: string;
  title: string;
  description: string;
  /** Seconds. */
  timeLimit: number;
  passingScore: number;
  questions: AssessmentQuestion[];
};
