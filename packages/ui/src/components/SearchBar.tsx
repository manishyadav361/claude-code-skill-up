import type { ReactElement } from "react";
import { joinClasses } from "../lib.ts";
import { Button } from "./Button.tsx";
import { Icon, type IconName } from "./Icon.tsx";

export type SearchPart = "where" | "dates" | "guests";

export interface SearchBarProps {
  where: string;
  dates: string;
  guests: string;
  compact?: boolean;
  /** The part whose panel is open. */
  editing?: SearchPart;
  onEdit: (part: SearchPart) => void;
  onSearch: () => void;
}

const parts: { key: SearchPart; label: string; icon: IconName }[] = [
  { key: "where", label: "Where", icon: "pin" },
  { key: "dates", label: "Dates", icon: "calendar" },
  { key: "guests", label: "Guests", icon: "guests" },
];

export function SearchBar({
  compact = false,
  editing,
  onEdit,
  onSearch,
  ...values
}: SearchBarProps): ReactElement {
  return (
    <search className={joinClasses("ty-search", compact && "ty-search--compact")}>
      {parts.map(({ key, label, icon }) => (
        <button
          key={key}
          type="button"
          className="ty-search__part"
          aria-haspopup="dialog"
          aria-expanded={editing === key}
          onClick={() => onEdit(key)}
        >
          <Icon name={icon} />
          <span>
            <small>{label}</small>
            <b>{values[key]}</b>
          </span>
        </button>
      ))}
      {compact ? (
        <button type="button" className="ty-button ty-button--primary" onClick={onSearch}>
          <Icon name="search" label="Search" />
        </button>
      ) : (
        <Button icon="search" onClick={onSearch}>
          Search
        </Button>
      )}
    </search>
  );
}
