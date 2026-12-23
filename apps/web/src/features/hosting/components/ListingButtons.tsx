"use client";

import type { HostHome } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import { type ReactElement, useState, useTransition } from "react";
import { deleteDraft, type HostState, setListed } from "../actions.ts";

interface ListingButtonsProps {
  home: Pick<HostHome, "id" | "status" | "missing">;
}

export function ListingButtons({ home }: ListingButtonsProps): ReactElement {
  const [{ problem }, setState] = useState<HostState>({});
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();

  function run(action: () => Promise<HostState>): void {
    startTransition(async () => {
      const result = await action();
      startTransition(() => setState(result ?? {}));
    });
  }

  if (isDeleting) {
    return (
      <div className="flex flex-wrap items-center gap-2" role="alert">
        <span className="label">Delete this draft and its photos?</span>
        <Button size="sm" disabled={isPending} onClick={() => run(() => deleteDraft(home.id))}>
          Delete
        </Button>
        <Button size="sm" variant="quiet" onClick={() => setIsDeleting(false)}>
          Keep it
        </Button>
      </div>
    );
  }
  const isListed = home.status === "listed";
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-2">
        {home.status === "draft" && (
          <Button variant="quiet" disabled={isPending} onClick={() => setIsDeleting(true)}>
            Delete draft
          </Button>
        )}
        <Button
          variant={isListed ? "secondary" : "primary"}
          disabled={isPending || (!isListed && home.missing.length > 0)}
          onClick={() => run(() => setListed(home.id, !isListed))}
        >
          {isListed ? "Pause" : home.status === "paused" ? "List again" : "List this home"}
        </Button>
      </div>
      {problem && (
        <p className="label text-danger-text" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}
