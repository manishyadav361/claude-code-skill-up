"use client";

import type { HomeChanges, HostHome, Section } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import { type FormEvent, type ReactElement, type ReactNode, useState, useTransition } from "react";
import { type HostState, saveHome } from "../actions.ts";
import { stepAfter } from "../steps.ts";

interface StepFormProps {
  home: Pick<HostHome, "id" | "status">;
  step: Section;
  /** Turns the form into the fields to save. */
  read: (form: FormData) => HomeChanges;
  children: ReactNode;
}

/** One step of a home. A draft moves on after saving, and a finished home stays put. */
export function StepForm({ home, step, read, children }: StepFormProps): ReactElement {
  const [{ problem, isSaved }, setState] = useState<HostState>({});
  const [isPending, startTransition] = useTransition();
  const next = home.status === "draft" ? stepAfter(step) : undefined;

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    // Not a form action, because those clear what was typed when something goes wrong.
    event.preventDefault();
    const changes = read(new FormData(event.currentTarget));
    setState({});
    startTransition(async () => {
      const result = await saveHome(home.id, changes, next);
      startTransition(() => setState(result ?? {}));
    });
  }

  return (
    <form className="space-y-6" onSubmit={handleSubmit} onChange={() => setState({})}>
      {children}
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={isPending}>
          {next ? "Save and continue" : "Save"}
        </Button>
        <p role="status" className={`label ${problem ? "text-danger-text" : "text-success-text"}`}>
          {problem ?? (isSaved ? "Saved" : "")}
        </p>
      </div>
    </form>
  );
}
