"use client";

import { Button } from "@tarry/ui";
import { type ReactElement, startTransition, useActionState, useRef } from "react";
import { cancelAsHost } from "../actions.ts";

interface CancelReservationProps {
  id: string;
  guestName: string;
}

export function CancelReservation({ id, guestName }: CancelReservationProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const [{ problem }, cancel, isPending] = useActionState(() => cancelAsHost(id), {});
  return (
    <>
      <Button variant="secondary" onClick={() => dialog.current?.showModal()}>
        Cancel booking
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="cancel-title"
        className="m-auto w-[min(28rem,92vw)] rounded-lg bg-surface-raised p-6 text-text-primary backdrop:bg-black/60"
      >
        <div className="space-y-4">
          <h2 id="cancel-title" className="heading-md">
            Cancel {guestName}'s stay?
          </h2>
          <p>They get everything back and you receive nothing. This can't be undone.</p>
          {problem && (
            <p className="label text-danger-text" role="alert">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button disabled={isPending} onClick={() => startTransition(cancel)}>
              Cancel booking
            </Button>
            <Button variant="quiet" onClick={() => dialog.current?.close()}>
              Keep it
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
