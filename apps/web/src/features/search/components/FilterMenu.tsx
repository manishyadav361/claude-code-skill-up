"use client";

import { FilterButton, type IconName } from "@tarry/ui";
import { type ReactElement, useId, useRef, useState } from "react";
import { useDismiss } from "@/lib/use-dismiss";

export interface FilterOption {
  value: string;
  label: string;
}

interface FilterMenuProps {
  name: string;
  /** Shown on the button, such as "Under ₹4,000". */
  text: string;
  icon?: IconName;
  options: FilterOption[];
  selected: string[];
  isActive?: boolean;
  multiple?: boolean;
  onChange: (selected: string[]) => void;
}

export function FilterMenu({
  name,
  text,
  icon,
  options,
  selected,
  isActive = false,
  multiple = false,
  onChange,
}: FilterMenuProps): ReactElement {
  const [corner, setCorner] = useState<{ left: number; top: number }>();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useDismiss(corner && name, () => setCorner(undefined));
  const group = useId();

  function handleToggle(): void {
    const box = button.current?.getBoundingClientRect();
    // Fixed, because the row of filters scrolls sideways and would cut the panel off.
    setCorner(
      corner || !box
        ? undefined
        : { left: Math.min(box.left, window.innerWidth - 256), top: box.bottom + 8 },
    );
  }

  function handleSelect(value: string, isOn: boolean): void {
    if (!multiple) setCorner(undefined);
    const others = multiple ? selected.filter((item) => item !== value) : [];
    onChange(isOn ? [...others, value] : others);
  }

  return (
    <>
      <FilterButton
        ref={button}
        menu
        icon={icon}
        expanded={Boolean(corner)}
        selected={isActive}
        onClick={handleToggle}
      >
        {text}
      </FilterButton>
      {corner && (
        <div
          ref={panel}
          role="dialog"
          aria-label={name}
          tabIndex={-1}
          style={corner}
          className="fixed z-30 w-60 rounded-lg border border-border-subtle bg-surface-raised p-2 shadow-(--shadow-raised) focus-visible:outline-none"
        >
          {options.map(({ value, label }) => (
            <label
              key={value}
              className="label flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-surface-sunken"
            >
              <input
                className="size-5 accent-(--action-primary)"
                type={multiple ? "checkbox" : "radio"}
                name={group}
                checked={selected.includes(value)}
                onChange={(event) => handleSelect(value, event.target.checked)}
              />
              {label}
            </label>
          ))}
        </div>
      )}
    </>
  );
}
