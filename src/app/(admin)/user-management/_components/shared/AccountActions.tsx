"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { BanIcon, SendIcon } from "@/components/icons";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { describeError } from "@/components/ui/States";
import { useUserMutation } from "../api";
import { NotifyModal, SuspendModal } from "./ActionModals";
import hero from "../students/StudentHero.module.css";

type Calls = {
  notify: (v: { id: string; subject: string; message: string }) => Promise<unknown>;
  suspend: (v: { id: string; reason: string }) => Promise<unknown>;
  reinstate: (v: { id: string }) => Promise<unknown>;
};

/**
 * The Notify and Suspend / Reactivate buttons of a student or mentor header,
 * with their pop-ups. Every User Management query refreshes after a change.
 */
export default function AccountActions({ id, name, suspended, calls }: { id: string; name: string; suspended: boolean; calls: Calls }) {
  const [modal, setModal] = useState<"notify" | "suspend" | "reinstate" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const notify = useUserMutation(calls.notify);
  const suspend = useUserMutation(calls.suspend);
  const reinstate = useUserMutation(calls.reinstate);
  const close = useCallback(() => {
    setModal(null);
    setError(null);
  }, []);

  /** Runs a save; on success closes the pop-up and confirms with a toast, on failure keeps it open with the error. */
  const run = async (save: () => Promise<unknown>, done: string) => {
    setError(null);
    try {
      await save();
      setModal(null);
      toast.success(done);
    } catch (err) {
      setError(describeError(err).message);
    }
  };

  return (
    <>
      <button type="button" className={hero.action} onClick={() => setModal("notify")} aria-haspopup="dialog">
        <SendIcon size={16} className="text-gray-700" strokeWidth={2} />
        Notify
      </button>
      {suspended ? (
        <button type="button" className={hero.action} onClick={() => setModal("reinstate")} aria-haspopup="dialog">
          <BanIcon size={16} className="text-gray-700" strokeWidth={2} />
          Reactivate
        </button>
      ) : (
        <button type="button" className={`${hero.action} ${hero.actionDanger}`} onClick={() => setModal("suspend")} aria-haspopup="dialog">
          <BanIcon size={16} className="text-red-700" strokeWidth={2} />
          Suspend
        </button>
      )}

      {modal === "notify" && (
        <NotifyModal
          pending={notify.isPending}
          error={error}
          onClose={close}
          onSend={(subject, message) => run(() => notify.mutateAsync({ id, subject, message }), `Notification sent to ${name}.`)}
        />
      )}
      {modal === "suspend" && (
        <SuspendModal
          name={name}
          pending={suspend.isPending}
          error={error}
          onClose={close}
          onConfirm={(reason) => run(() => suspend.mutateAsync({ id, reason }), `${name} has been suspended.`)}
        />
      )}
      {modal === "reinstate" && (
        <ConfirmModal
          title="Reactivate User"
          confirmLabel="Reactivate"
          onClose={close}
          onConfirm={async () => {
            await reinstate.mutateAsync({ id });
            setModal(null);
            toast.success(`${name} has been reactivated.`);
          }}
        >
          Give {name} access to the platform again?
        </ConfirmModal>
      )}
    </>
  );
}
