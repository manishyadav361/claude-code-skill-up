"use client";

import type { PlaceSummary } from "@tarry/api-client";
import { Button } from "@tarry/ui";
import { type ReactElement, useActionState } from "react";
import { kindLabels } from "@/features/search";
import { startHome } from "../actions.ts";
import { SelectField } from "./SelectField.tsx";

interface NewHomeFormProps {
  places: Pick<PlaceSummary, "slug" | "name" | "region">[];
}

export function NewHomeForm({ places }: NewHomeFormProps): ReactElement {
  const [{ problem }, submit, isPending] = useActionState(startHome, {});
  return (
    <form action={submit} className="space-y-5">
      <SelectField
        label="Kind of home"
        name="kind"
        options={Object.entries(kindLabels).map(([value, label]) => ({ value, label }))}
      />
      <SelectField
        label="Nearest place"
        name="place_slug"
        options={places.map(({ slug, name, region }) => ({
          value: slug,
          label: `${name}, ${region}`,
        }))}
        hint="These are the places we cover so far"
      />
      {problem && (
        <p className="label text-danger-text" role="alert">
          {problem}
        </p>
      )}
      <Button type="submit" disabled={isPending}>
        Start
      </Button>
    </form>
  );
}
