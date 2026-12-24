"use client";

import { type CSSProperties, useId, useState } from "react";
import {
  clamp,
  gain,
  isAllowed,
  keyStop,
  nearestStop,
  position,
  RATE,
  rupees,
  STOPS,
} from "../lib/returns";
import { Icon } from "./Icon";
import { Off } from "./Off";

const MARKS = [
  [5_000, "₹5K"],
  [25_000, "₹25K"],
  [100_000, "₹1 L"],
  [500_000, "₹5 L"],
  [5_000_000, "₹50 L"],
] as const;

export function Calculator() {
  const id = useId();
  const [text, setText] = useState("100000");
  const [typing, setTyping] = useState(false);
  const amount = Number(text);
  const at = position(amount);
  const wrong = !isAllowed(amount) && !typing;
  const percent = (at / (STOPS.length - 1)) * 100;

  return (
    <section id="calculator" className="block ind-calc">
      <div className="wrap">
        <h2>
          Explore historical
          <br />
          <em>liquid fund returns</em>
        </h2>
        <div className="calculator">
          <div className="result">
            <b>Illustrative one-year gain before tax</b>
            <output htmlFor={id} aria-live="polite">
              {gain(amount)}
            </output>
            <p>
              Based on an illustrative annual range of {RATE.low}%–{RATE.high}% for liquid funds.
              Actual returns may vary. Past performance does not guarantee future results.
            </p>
          </div>
          <div className="inputs">
            <label htmlFor={id}>Amount to invest</label>
            <div>
              ₹
              <input
                id={id}
                className="ind-amt"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={wrong}
                aria-describedby={`${id}-error`}
                value={typing || !text ? text : amount.toLocaleString("en-IN")}
                onFocus={(event) => event.currentTarget.select()}
                onChange={(event) => {
                  setTyping(true);
                  setText(event.target.value.replace(/\D/g, "").slice(0, 12));
                }}
                onBlur={() => setTyping(false)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }}
              />
            </div>
          </div>
          <div id={`${id}-error`} className="ind-error" role="status">
            {wrong ? "Enter an amount between ₹5,000 and ₹50,00,000." : ""}
          </div>
          <input
            type="range"
            className="ind-slider"
            min={0}
            max={STOPS.length - 1}
            step="any"
            aria-label="Investment amount"
            aria-valuetext={rupees(clamp(amount))}
            value={at}
            style={{ "--p": `${percent}%` } as CSSProperties}
            onChange={(event) => setText(String(nearestStop(Number(event.target.value))))}
            onKeyDown={(event) => {
              const next = keyStop(event.key, at);
              if (next === undefined) return;
              event.preventDefault();
              setText(String(next));
            }}
          />
          <div className="marks">
            {MARKS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={amount === value ? "chosen" : ""}
                aria-label={`Set amount to ${rupees(value)}`}
                onClick={() => setText(String(value))}
              >
                {label}
              </button>
            ))}
          </div>
          <Off className="btn">
            Compare yields across investments
            <Icon name="trend" />
          </Off>
        </div>
      </div>
    </section>
  );
}
