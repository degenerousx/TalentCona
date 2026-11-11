"use client";

import { useState } from "react";
import { LoadingState, QueryState } from "@/components/ui/States";
import { DuplicateLaptopError, PartialSaveError, useLaptop, useSaveLaptop } from "./api";
import { emptyDraft, toDraft } from "./data";
import { LaptopWizard } from "./LaptopWizard";

/** /laptops/new */
export function AddLaptop() {
  const save = useSaveLaptop();
  // Set when a create succeeded but a later step (specs/publish) failed: the
  // laptop exists as a draft, so saving again updates it instead of creating a duplicate.
  const [createdId, setCreatedId] = useState<string>();

  return (
    <LaptopWizard
      mode="create"
      initial={emptyDraft}
      status={createdId ? "Draft" : undefined}
      saving={save.isPending}
      error={save.error?.message}
      duplicate={save.error instanceof DuplicateLaptopError ? save.error.match : undefined}
      onSave={(draft, publish, image) =>
        save.mutateAsync({ id: createdId, draft, publish, status: "Draft", image }).catch((err) => {
          if (err instanceof PartialSaveError) setCreatedId(err.laptopId);
          throw err;
        })
      }
    />
  );
}

/** /laptops/[laptopId]/edit */
export function EditLaptop({ id }: { id: string }) {
  const laptop = useLaptop(id);
  const save = useSaveLaptop();

  return (
    <QueryState query={laptop} errorTitle="Couldn't load this laptop" loading={<LoadingState variant="block" />}>
      {(l) => (
        <LaptopWizard
          key={l.id}
          mode="edit"
          initial={toDraft(l)}
          status={l.status}
          saving={save.isPending}
          error={save.error?.message}
          duplicate={save.error instanceof DuplicateLaptopError ? save.error.match : undefined}
          onSave={(draft, publish, image) => save.mutateAsync({ id: l.id, draft, publish, status: l.status, image })}
        />
      )}
    </QueryState>
  );
}
