import type { ReactNode } from "react";
import { Partners } from "./Partners";

const CARDS: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "SOC 2 Type II",
    text: "Independently audited security controls.",
    icon: (
      <>
        <path d="M12 3 19 6v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6l7-3Z" />
        <path d="m8.8 12 2.2 2.2 4.2-4.4" />
      </>
    ),
  },
  {
    title: "BSE StAR MF and MFU",
    text: "Mutual fund orders through established market infrastructure.",
    icon: (
      <>
        <circle cx="6" cy="7" r="2.2" />
        <circle cx="18" cy="7" r="2.2" />
        <circle cx="12" cy="18" r="2.2" />
        <path d="M8.2 7h7.6M7.1 9l3.8 7M16.9 9l-3.8 7" />
      </>
    ),
  },
  {
    title: "20 AMCs",
    text: "Explore funds from 20 asset management companies.",
    icon: (
      <>
        <path d="M3 9.5 12 4l9 5.5" />
        <path d="M5.5 11v7M9.8 11v7M14.2 11v7M18.5 11v7" />
        <path d="M3 20.5h18" />
      </>
    ),
  },
];

export function Trust() {
  return (
    <section id="trust" className="block">
      <div className="wrap">
        <h2>
          Built on infrastructure
          <br />
          <em>you can trust</em>
        </h2>
        <p className="subtitle">
          KodoNorth connects to India’s mutual fund infrastructure through BSE StAR MF and MFU.
        </p>
        <div className="trustcards">
          {CARDS.map((card) => (
            <div key={card.title}>
              <span className="badge" aria-hidden="true">
                <svg
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {card.icon}
                </svg>
              </span>
              <h3>{card.title}</h3>
              <p>{card.text}</p>
            </div>
          ))}
        </div>
        <Partners />
      </div>
    </section>
  );
}
