import { Icon } from "@tarry/ui";
import { type ReactElement, useId } from "react";

interface SelectFieldProps {
  label: string;
  name: string;
  options: { value: string; label: string }[];
  defaultValue?: string;
  hint?: string;
}

/** A list of choices that matches `Field`. */
export function SelectField({
  label,
  name,
  options,
  defaultValue,
  hint,
}: SelectFieldProps): ReactElement {
  const id = useId();
  return (
    <div className="ty-field">
      <label htmlFor={id}>{label}</label>
      <span className="relative">
        <select
          id={id}
          name={name}
          defaultValue={defaultValue}
          className="ty-field__input appearance-none pr-9"
          aria-describedby={hint ? `${id}-note` : undefined}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2">
          <Icon name="down" size={16} />
        </span>
      </span>
      {hint && (
        <p id={`${id}-note`} className="ty-field__note">
          {hint}
        </p>
      )}
    </div>
  );
}
