"use client";

import type { Cancellation, Stage } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import { type ReactElement, useActionState, useRef } from "react";
import { cancelTrip } from "../actions.ts";

interface CancelTripProps {
  id: string;
  stage: Stage;
  cancellation: Cancellation;
}

export function CancelTrip({ id, stage, cancellation }: CancelTripProps): ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const { refund } = cancellation;
  const [{ problem }, submit, isPending] = useActionState(
    cancelTrip.bind(null, id, refund.minor),
    {},
  );
  const what = stage === "requested" ? "request" : "booking";
  return (
    <>
      <Button variant="secondary" onClick={() => dialog.current?.showModal()}>
        Cancel {what}
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby="cancel-title"
        className="m-auto w-[min(28rem,92vw)] rounded-lg bg-surface-raised p-6 text-text-primary backdrop:bg-black/60"
      >
        <form action={submit} className="space-y-4">
          <h2 id="cancel-title" className="heading-md">
            Cancel this {what}?
          </h2>
          <p>
            {refund.minor > 0 ? `You'll get ${refund.text} back.` : "You won't get any money back."}{" "}
            Someone else will be able to book these dates.
          </p>
          {problem && (
            <p className="label text-danger-text" role="alert">
              {problem}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={isPending}>
              Cancel {what}
            </Button>
            <Button variant="quiet" onClick={() => dialog.current?.close()}>
              Keep it
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
