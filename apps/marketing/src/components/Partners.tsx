"use client";

import { useMotion } from "../lib/useMotion";

const PARTNERS = [
  "Aditya Birla Sun Life",
  "Axis",
  "Bandhan",
  "DSP",
  "Edelweiss",
  "Franklin Templeton",
  "HDFC",
  "HSBC",
  "ICICI Prudential",
  "Invesco",
  "Jio BlackRock",
  "Kotak Mahindra",
  "LIC",
  "Mirae Asset",
  "Nippon India",
  "Quantum",
  "SBI",
  "Sundaram",
];

function Logos({ hidden }: { hidden?: boolean }) {
  return PARTNERS.map((name, index) => (
    // biome-ignore lint/performance/noImgElement: the captured file is shown as it is.
    <img
      key={name}
      src={`/reference/partner-${index}.webp`}
      alt={hidden ? "" : `${name} Mutual Fund`}
      draggable={false}
    />
  ));
}

/** The logos scroll sideways for ever. Without motion they stand in a grid. */
export function Partners() {
  const motion = useMotion();
  return (
    <div className={motion ? "partners" : "partners static"}>
      <div className="kicker">Our AMC partners</div>
      <div className="clip">
        <div className="strip">
          <Logos />
          {motion && (
            <div className="repeat" aria-hidden="true">
              <Logos hidden />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
