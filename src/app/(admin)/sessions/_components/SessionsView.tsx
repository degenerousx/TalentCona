"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, Calendar, Clock, Star } from "lucide-react";
import { cn } from "@/lib/cn";
import { EmptyState, LoadingState, QueryState } from "@/components/ui/States";
import {
  joinOpensAt,
  joinSession,
  joinOpensLabel,
  useApproveRequest,
  useCancelSession,
  useDeclineRequest,
  usePendingRequests,
  useRecentSessions,
  useRescheduleSession,
  useUpcomingSessions,
} from "./api";
import type { Session, SessionRequest, SessionStatus } from "./data";
import {
  CancelModal,
  RateModal,
  RequestModal,
  RescheduleModal,
  SuccessModal,
  type RequestOutcome,
} from "./SessionModals";

/** Mentorship Sessions page (Figma 293:35929). */

type Dialog =
  | { kind: "reschedule" | "cancel" | "rate"; session: Session }
  | { kind: "request"; request: SessionRequest }
  | { kind: "success"; message: string };

const requestTags: Record<SessionRequest["kind"], { label: string; className: string }> = {
  reschedule: { label: "Reschedule Request", className: "bg-blue-50 text-primary" },
  session: { label: "Session Request", className: "bg-[#e6fbf7] text-success" },
  cancellation: { label: "Cancellation Request", className: "bg-[#fff1f0] text-[#d72836]" },
};

const successMessages: Record<SessionRequest["kind"], Record<RequestOutcome, string>> = {
  reschedule: { approved: "Reschedule Approved Successfully !", declined: "Reschedule Declined Successfully !" },
  session: { approved: "Session Approved Successfully !", declined: "Session Declined Successfully !" },
  cancellation: {
    approved: "Cancellation Approved Successfully !",
    declined: "You Have Successfully Kept This Session !",
  },
};

const statusBadge: Record<SessionStatus, string> = {
  Confirmed: "border-success bg-[#b9f6ca] text-[#009624]",
  Pending: "border-[#ffc107] bg-[#fff4d1] text-[#c1610e]",
  Completed: "border-gray-200 bg-[#eceef2] text-slate-900",
  Cancelled: "border-[#ffccc7] bg-[#fff1f0] text-[#d72836]",
  Declined: "border-[#ffccc7] bg-[#fff1f0] text-[#d72836]",
};

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-[30px] rounded-[14px] border border-gray-200 bg-white p-6">
      <h2 className="text-base leading-4 text-slate-900">{title}</h2>
      {children}
    </section>
  );
}

function SessionRow({
  session,
  muted,
  children,
}: {
  session: Session;
  muted?: boolean;
  children?: React.ReactNode;
}) {
  const past = session.status !== "Confirmed" && session.status !== "Pending";
  return (
    <li className={cn("flex flex-col gap-3 rounded-[10px] border border-gray-200 p-4", muted && "bg-gray-50")}>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="grid size-10 shrink-0 place-items-center rounded-full bg-[#ececf0] text-base text-slate-900"
        >
          {session.initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base leading-6 text-slate-900">{session.mentee}</p>
          <p className="text-sm leading-5 text-slate-700">{session.topic}</p>
        </div>
        <span
          className={cn(
            "rounded-lg border px-2 py-0.5 text-xs leading-4",
            statusBadge[session.status] ?? statusBadge.Completed,
          )}
        >
          {session.status}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm leading-5 text-slate-700">
          {past ? <Clock aria-hidden className="size-4" /> : <Calendar aria-hidden className="size-4" />}
          {session.when}
        </p>
        {children}
      </div>
    </li>
  );
}

const pill = "flex h-10 items-center justify-center rounded-lg border px-5 text-xs leading-5 sm:px-[30px]";

export function SessionsView() {
  const router = useRouter();
  const upcoming = useUpcomingSessions();
  const requests = usePendingRequests();
  const recent = useRecentSessions();

  const approve = useApproveRequest();
  const decline = useDeclineRequest();
  const reschedule = useRescheduleSession();
  const cancel = useCancelSession();

  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [joining, setJoining] = useState<{ id: string; error?: string } | null>(null);
  const [inMeeting, setInMeeting] = useState<string | null>(null);
  // Re-checked every 30 s so "You can join from …" goes away once joining opens.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

  // The call runs in the meeting tab, which the portal can't see into. When the admin comes back to this
  // tab, the session is treated as over and the "you left" page asks for the rating (backend's call).
  useEffect(() => {
    if (!inMeeting) return;
    let away = document.hidden || !document.hasFocus();
    const leave = () => {
      away = true;
    };
    const back = () => {
      if (away && !document.hidden) router.push(`/sessions/${encodeURIComponent(inMeeting)}/ended`);
    };
    const onVisibility = () => (document.hidden ? leave() : back());
    window.addEventListener("blur", leave);
    window.addEventListener("focus", back);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", back);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [inMeeting, router]);

  const join = (sessionId: string) => {
    // Opened now, while the click still counts as a user action; pointed at the meeting once it's known.
    const tab = window.open("", "_blank");
    setJoining({ id: sessionId });
    joinSession(sessionId, tab).then(
      () => {
        setJoining(null);
        setInMeeting(sessionId);
      },
      (err: Error) => setJoining({ id: sessionId, error: err.message }),
    );
  };
  const close = () => {
    setDialog(null);
    // A failed attempt's message shouldn't greet the next dialog.
    [approve, decline, reschedule, cancel].forEach((m) => m.reset());
  };
  const done = (message: string) => setDialog({ kind: "success", message });

  const resolve = (request: SessionRequest, outcome: RequestOutcome) => {
    const mutation = outcome === "approved" ? approve : decline;
    (outcome === "approved" ? decline : approve).reset();
    mutation.mutate(request.id, { onSuccess: () => done(successMessages[request.kind][outcome]) });
  };

  return (
    <div className="flex flex-col gap-8">
      <Card title="Upcoming Sessions">
        <QueryState
          query={upcoming}
          isEmpty={(d) => d.length === 0}
          loading={<LoadingState rows={2} />}
          errorTitle="Couldn't load upcoming sessions"
          empty={<EmptyState icon={Calendar} title="No upcoming sessions" description="Confirmed sessions will show here." />}
        >
          {(sessions) => (
            <ul className="flex flex-col gap-4">
              {sessions.map((s, i) => (
                <SessionRow key={s.id} session={s}>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => join(s.id)}
                      disabled={joining?.id === s.id && !joining.error}
                      className={cn(
                        pill,
                        "disabled:cursor-wait disabled:opacity-70",
                        i === 0
                          ? "border-primary bg-primary text-white hover:bg-primary/90"
                          : "border-gray-300 bg-white text-heading hover:bg-gray-50",
                      )}
                    >
                      {joining?.id === s.id && !joining.error ? "Opening…" : "Join Session"}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: "reschedule", session: s })}
                      className={cn(pill, "border-primary bg-white text-primary hover:bg-primary-soft")}
                    >
                      Reschedule
                    </button>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: "cancel", session: s })}
                      className={cn(pill, "border-[#d72836] bg-white text-[#d72836] hover:bg-red-50")}
                    >
                      Cancel
                    </button>
                  </div>
                  {joining?.id === s.id && joining.error ? (
                    <p role="alert" className="w-full text-sm leading-5 text-[#d72836]">
                      {joining.error}
                    </p>
                  ) : (
                    joinOpensAt(s.startsAt).getTime() > now && (
                      <p className="w-full text-sm leading-5 text-slate-600">
                        You can join from {joinOpensLabel(s.startsAt)}.
                      </p>
                    )
                  )}
                </SessionRow>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>

      {/* Nothing at all while loading or when there are no requests — the section only exists to flag work. */}
      <QueryState
        query={requests}
        isEmpty={(d) => d.length === 0}
        empty={<></>}
        loading={<></>}
        errorTitle="Couldn't load pending requests"
      >
        {(list) => (
          <section className="flex flex-col gap-4 rounded-[14px] border-[1.6px] border-[#ffc107] bg-[#fff4d1] p-6">
            <h2 className="flex items-center gap-2 text-lg leading-[27px] font-semibold text-[#c1610e]">
              <Bell aria-hidden className="size-5" />
              Pending Requests ({list.length})
            </h2>
            <ul className="flex flex-col gap-4">
              {list.map((r) => {
                const tag = requestTags[r.kind];
                return (
                  <li
                    key={r.id}
                    className="flex flex-wrap items-start justify-between gap-3 rounded-[10px] border border-[#fde6d2] bg-white p-4"
                  >
                    <div className="flex flex-col gap-1">
                      <span className={cn("self-start rounded px-2 py-1 text-xs leading-4 font-semibold", tag.className)}>
                        {tag.label}
                      </span>
                      <p className="text-base leading-6 font-semibold text-slate-900">{r.topic}</p>
                      <p className="text-sm leading-[21px] text-[#5d5d5d]">With {r.student}</p>
                      {r.kind === "reschedule" && (
                        <p className="text-sm leading-[21px] text-[#5d5d5d]">
                          New time: {r.proposedDate} at {r.proposedTime}
                        </p>
                      )}
                      {r.kind === "session" && (
                        <p className="text-sm leading-[21px] text-[#5d5d5d]">Requested time: {r.date}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setDialog({ kind: "request", request: r })}
                      className="h-[37px] rounded-lg bg-[#ffc107] px-6 text-xs leading-[21px] font-semibold text-white hover:bg-[#ffc107]/90"
                    >
                      Review Request<span className="sr-only">: {tag.label.toLowerCase()} from {r.student}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </QueryState>

      <Card title="Recent Sessions">
        <QueryState
          query={recent}
          isEmpty={(d) => d.length === 0}
          loading={<LoadingState rows={2} />}
          errorTitle="Couldn't load recent sessions"
          empty={<EmptyState icon={Clock} title="No past sessions yet" description="Sessions you've held will show here." />}
        >
          {(sessions) => (
            <ul className="flex flex-col gap-4">
              {sessions.map((s) => (
                <SessionRow key={s.id} session={s} muted>
                  {s.status === "Completed" &&
                    (s.feedback ? (
                      <p className="flex items-center gap-1.5 text-sm leading-5 text-slate-700">
                        <Star aria-hidden className="size-4 fill-amber-400 text-amber-400" />
                        {s.feedback.rating ? `You rated the call ${s.feedback.rating}/5` : "Rated"}
                      </p>
                    ) : (
                      // `null` = not rated yet. `undefined` (feedback not in the response) shows the button
                      // too; the backend refuses a second rating with its own message.
                      <button
                        type="button"
                        onClick={() => setDialog({ kind: "rate", session: s })}
                        className={cn(pill, "border-primary bg-white text-primary hover:bg-primary-soft")}
                      >
                        Rate session<span className="sr-only">: {s.topic} with {s.mentee}</span>
                      </button>
                    ))}
                </SessionRow>
              ))}
            </ul>
          )}
        </QueryState>
      </Card>

      {dialog?.kind === "reschedule" && (
        <RescheduleModal
          session={dialog.session}
          onClose={close}
          pending={reschedule.isPending}
          error={reschedule.error}
          onSubmit={({ startsAt, reason }) =>
            reschedule.mutate(
              { session: dialog.session, startsAt, reason },
              { onSuccess: () => done("Rescheduled Saved Successfully !") },
            )
          }
        />
      )}
      {dialog?.kind === "cancel" && (
        <CancelModal
          session={dialog.session}
          onClose={close}
          pending={cancel.isPending}
          error={cancel.error}
          onSubmit={({ reason, otherText }) =>
            cancel.mutate(
              { sessionId: dialog.session.id, reason, otherText },
              { onSuccess: () => done("Cancellation Saved Successfully !") },
            )
          }
        />
      )}
      {dialog?.kind === "request" && (
        <RequestModal
          request={dialog.request}
          onClose={close}
          pending={approve.isPending || decline.isPending}
          error={approve.error ?? decline.error}
          onResolve={(outcome) => resolve(dialog.request, outcome)}
        />
      )}
      {dialog?.kind === "rate" && <RateModal session={dialog.session} onClose={close} />}
      {dialog?.kind === "success" &&<SuccessModal message={dialog.message} onClose={close} />}
    </div>
  );
}
