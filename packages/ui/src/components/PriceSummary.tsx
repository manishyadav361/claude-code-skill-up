import type { ReactElement } from "react";

export interface PriceLine {
  label: string;
  amount: string;
}

export interface PriceSummaryProps {
  /** Amounts arrive formatted from the API. Nothing is added up here. */
  lines: PriceLine[];
  total: string;
  totalLabel?: string;
}

export function PriceSummary({
  lines,
  total,
  totalLabel = "Total",
}: PriceSummaryProps): ReactElement {
  return (
    <dl className="ty-price">
      {lines.map(({ label, amount }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{amount}</dd>
        </div>
      ))}
      <div className="ty-price__total">
        <dt>{totalLabel}</dt>
        <dd>{total}</dd>
      </div>
    </dl>
  );
}
