import type { ReactElement, ReactNode } from "react";
import { Icon, type IconName } from "./Icon.tsx";

export interface NoticeProps {
  title: string;
  tone?: "info" | "caution" | "success";
  icon?: IconName;
  children?: ReactNode;
}

export function Notice({
  title,
  tone = "info",
  icon = "check",
  children,
}: NoticeProps): ReactElement {
  return (
    <div className={`ty-notice ty-notice--${tone}`} role="status">
      <Icon name={icon} />
      <div>
        <strong>{title}</strong>
        {children && <span>{children}</span>}
      </div>
    </div>
  );
}
