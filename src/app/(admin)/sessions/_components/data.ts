/**
 * Sessions — UI types and constants for the Figma "Mentees" section
 * (293:34928): sessions page 293:35929, "you left" summary 293:36544,
 * request / reschedule / cancel popups 293:36704 – 293:37169 and the success
 * popups 293:36632 – 293:37256.
 *
 * The data comes from `api.ts`.
 */

export type SessionStatus = "Pending" | "Confirmed" | "Completed" | "Cancelled" | "Declined";

export type Session = {
  id: string;
  mentee: string;
  initials: string;
  topic: string;
  /** Display text, e.g. "Tomorrow, 3:00 PM". */
  when: string;
  status: SessionStatus;
  /** The student's mentor assignment and the admin's role in it — what availability is looked up by. */
  assignmentId: string;
  facilitatorRole: "Mentor" | "Advisor";
  /** ISO times — what reschedule and the session summary work from. */
  startsAt: string;
  endsAt: string;
  durationMinutes: number;
  /** The admin's own rating: null = not rated yet, undefined = not known (not in this response). */
  feedback?: { rating: number | null } | null;
};

/* -------------------------------------------------------------------------- */
/* Pending requests                                                           */
/* -------------------------------------------------------------------------- */

type RequestBase = {
  id: string;
  student: string;
  program: string;
  topic: string;
};

export type SessionRequest =
  | (RequestBase & {
      kind: "reschedule";
      reason: string;
      currentTime: string;
      proposedDate: string;
      proposedTime: string;
    })
  | (RequestBase & {
      kind: "session";
      date: string;
      time: string;
      eventType: string;
      discuss: string;
    })
  | (RequestBase & {
      kind: "cancellation";
      when: string;
      reason: string;
    });

/* -------------------------------------------------------------------------- */
/* My availability                                                            */
/* -------------------------------------------------------------------------- */

export const WEEK_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

export type WeekDay = (typeof WEEK_DAYS)[number];

/** Weekday → the slot indexes (see `SLOT_BLOCKS` in api.ts) the advisor is free. */
export type WeeklyAvailability = Record<WeekDay, number[]>;

/** Reasons offered by the "Cancel Session" popup. */
export const cancelReasons = [
  "Unexpected scheduling conflict",
  "Personal emergency",
  "Student requested cancellation",
  "Technical difficulties",
  "Other",
];
