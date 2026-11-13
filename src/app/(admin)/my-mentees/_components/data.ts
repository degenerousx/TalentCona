/**
 * My Mentees — UI types for the Figma "Mentees" section (293:34928):
 * list 293:34929 / 293:35245, profile 293:35562, chat 293:36203.
 *
 * The data comes from `api.ts`.
 */

export type FinalProjectStatus =
  | "Not Assigned"
  | "Draft"
  | "Not Started"
  | "In Progress"
  | "Pending Review"
  | "Graded";

export type SessionItem = { id: string; title: string; when: string };

export type Mentee = {
  /** The mentor assignment id — what the mentee, session and chat endpoints take. */
  id: string;
  name: string;
  firstName: string;
  initials: string;
  program: string;
  /** Card header wash and avatar gradient from the design. */
  theme: "blue" | "purple" | "teal";
  progress: number;
  sessionsCompleted: number;
  nextSession: string | null;
  finalProject: FinalProjectStatus;
  /** Enrollment status as a label, e.g. "Active", "Completed". */
  status: string;
  joined: string;
};

export type MenteeSessions = {
  upcoming: (SessionItem & { status: "Confirmed" | "Pending" })[];
  history: SessionItem[];
};

/* -------------------------------------------------------------------------- */
/* Chat (293:36203)                                                           */
/* -------------------------------------------------------------------------- */

export type ChatImage = {
  /** Uploaded file id; the image is viewed through a short-lived signed link. */
  mediaAssetId: string;
};

export type ChatMessage = {
  id: string;
  from: "mentee" | "me";
  /** "9:00 AM" */
  time: string;
  /** "Today", "Yesterday" or "Mon, Jan 5" — the separator above a new day. */
  day: string;
  text?: string;
  images?: ChatImage[];
};
