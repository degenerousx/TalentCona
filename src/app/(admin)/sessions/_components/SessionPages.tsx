"use client";

import { LoadingState, QueryState } from "@/components/ui/States";
import { useSessionDetail } from "./api";
import { SessionEnded } from "./SessionEnded";

/** Client wrapper for the `[sessionId]/ended` route: the session loads in the browser, where the token lives. */

export function SessionEndedPage({ sessionId }: { sessionId: string }) {
  return (
    <QueryState
      query={useSessionDetail(sessionId)}
      loading={<LoadingState variant="block" label="Loading session…" />}
      errorTitle="Couldn't load this session"
    >
      {({ session }) => <SessionEnded session={session} />}
    </QueryState>
  );
}
