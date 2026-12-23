"use client";

import type { HostHome } from "@tarry/api-client";
import { Field } from "@tarry/ui";
import { type ReactElement, useState } from "react";
import { PhotoEditor } from "./PhotoEditor.tsx";
import { StepForm } from "./StepForm.tsx";

interface StepProps {
  home: HostHome;
}

const MAX_TITLE = 50;

export function PhotosStep({ home }: StepProps): ReactElement {
  const [length, setLength] = useState(home.title.length);
  return (
    <div className="space-y-8">
      <PhotoEditor home={home} />
      <StepForm
        home={home}
        step="photos"
        read={(form) => ({
          title: String(form.get("title")),
          description: String(form.get("description")),
        })}
      >
        <Field
          label="Title"
          name="title"
          defaultValue={home.title}
          minLength={5}
          maxLength={MAX_TITLE}
          hint={`${length} of ${MAX_TITLE} characters`}
          onChange={(event) => setLength(event.target.value.length)}
          required
        />
        <Field
          multiline
          rows={6}
          label="Description"
          name="description"
          defaultValue={home.description}
          minLength={20}
          maxLength={2000}
          hint="What is it like to stay, and what is close by?"
          required
        />
      </StepForm>
    </div>
  );
}
