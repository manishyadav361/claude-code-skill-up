"use client";

import { Button } from "@tarry/ui";
import { type ReactElement, startTransition, useActionState } from "react";
import { answerRequest } from "../actions.ts";

interface RequestActionsProps {
  id: string;
  guestName: string;
}

export function RequestActions({ id, guestName }: RequestActionsProps): ReactElement {
  const [{ problem }, answer, isPending] = useActionState(answerRequest.bind(null, id), {});
  return (
    <div className="space-y-1">
      <div className="flex gap-1.5">
        <Button
          size="sm"
          disabled={isPending}
          aria-label={`Accept ${guestName}`}
          onClick={() => startTransition(() => answer("accept"))}
        >
          Accept
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={isPending}
          aria-label={`Decline ${guestName}`}
          onClick={() => startTransition(() => answer("decline"))}
        >
          Decline
        </Button>
      </div>
      {problem && (
        <p className="caption text-danger-text" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
