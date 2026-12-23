import { type ComponentPropsWithRef, type ReactElement, useId } from "react";
import { joinClasses } from "../lib.ts";

interface FieldText {
  label: string;
  hint?: string;
  /** Replaces the hint. Say what is wrong and what would work. */
  error?: string;
}
type InputField = FieldText & { multiline?: false } & ComponentPropsWithRef<"input">;
type TextareaField = FieldText & { multiline: true } & ComponentPropsWithRef<"textarea">;

export type FieldProps = InputField | TextareaField;

export function Field({ label, hint, error, ...control }: FieldProps): ReactElement {
  const fallbackId = useId();
  const id = control.id ?? fallbackId;
  const note = error ?? hint;
  const shared = {
    id,
    className: joinClasses("ty-field__input", control.className),
    "aria-invalid": error ? true : undefined,
    "aria-describedby": note ? `${id}-note` : undefined,
  };
  return (
    <div className={joinClasses("ty-field", Boolean(error) && "ty-field--error")}>
      <label htmlFor={id}>{label}</label>
      {renderControl(control, shared)}
      {note && (
        <p id={`${id}-note`} className="ty-field__note">
          {note}
        </p>
      )}
    </div>
  );
}

type Control = Omit<InputField, keyof FieldText> | Omit<TextareaField, keyof FieldText>;

function renderControl(control: Control, shared: object): ReactElement {
  if (control.multiline) {
    const { multiline: _, ...rest } = control;
    return <textarea rows={4} {...rest} {...shared} />;
  }
  const { multiline: _, ...rest } = control;
  return <input type="text" {...rest} {...shared} />;
}
