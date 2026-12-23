"use client";

import { Button } from "@tarry/ui";
import { type ReactElement, useState } from "react";
import { authClient } from "@/lib/auth-client";

export function SignOutButton(): ReactElement {
  const [isPending, setIsPending] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  async function handleSignOut(): Promise<void> {
    setIsPending(true);
    setHasFailed(false);
    const { error } = await authClient.signOut();
    if (error) {
      setHasFailed(true);
      setIsPending(false);
      return;
    }
    // A full load, so nothing private stays in memory for the next person.
    window.location.assign("/");
  }

  return (
    <div className="space-y-2">
      <Button variant="secondary" disabled={isPending} onClick={handleSignOut}>
        Sign out
      </Button>
      {hasFailed && (
        <p className="label text-danger-text" role="alert">
          That didn't work. Try again.
        </p>
      )}
    </div>
  );
}
