"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";

type Step = { key: string; kind: "me" | "bot" | "ok" | "typing"; text?: string };

const STEPS: Step[] = [
  {
    key: "ask",
    kind: "me",
    text: "I have ₹1,25,000. I need ₹25,000 for expenses. What could I do with the rest for three months?",
  },
  { key: "think-1", kind: "typing" },
  {
    key: "answer",
    kind: "bot",
    text: "That leaves ₹1,00,000. One option to explore is a liquid fund. Compare risk, costs and redemption times before deciding.",
  },
  { key: "review", kind: "me", text: "I’ve reviewed the fund. Show me the order for ₹1,00,000." },
  { key: "think-2", kind: "typing" },
  {
    key: "order",
    kind: "bot",
    text: "Liquid fund · ₹1,00,000. Please review and approve before I send the order.",
  },
  { key: "approval", kind: "ok", text: "Approved by you" },
  { key: "think-3", kind: "typing" },
  { key: "done", kind: "bot", text: "Order submitted. You can follow its status in Transactions." },
];

/** How long each kind of step stays before the next, as in the original. */
const STAY = { me: 1100, typing: 1300, bot: 2400, ok: 900 };

const PILLARS = [
  [
    "It compares",
    "Explore your options",
    "Share your amount and time frame. Compare funds by risk, costs and redemption time.",
  ],
  [
    "It acts",
    "Approve each order",
    "Review the scheme and amount. KodoNorth sends your order for processing after you approve.",
  ],
  [
    "It tracks",
    "Follow your investments",
    "See your holdings, current value and order history for investments made through KodoNorth.",
  ],
] as const;

function Star({ size }: { size: number }) {
  // biome-ignore lint/performance/noImgElement: the captured file is shown as it is.
  return <img src="/reference/star.png" width={size} height={size} alt="" />;
}

function Chat() {
  // Without motion the whole conversation is shown, and there is nothing to pause.
  const [plays, setPlays] = useState(false);
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const last = STEPS.length - 1;
  const ended = step === last;

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlays(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!log.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      { threshold: 0.15 },
    );
    observer.observe(log.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const current = STEPS[step];
    if (!plays || !visible || paused || ended || !current) return;
    const timer = setTimeout(() => setStep(step + 1), STAY[current.kind]);
    return () => clearTimeout(timer);
  }, [plays, visible, paused, ended, step]);

  useEffect(() => {
    const element = log.current;
    if (!element) return;
    const follow = plays && step > 0;
    element.scrollTo({
      top: follow ? element.scrollHeight : 0,
      behavior: follow ? "smooth" : "auto",
    });
  }, [step, plays]);

  const shown = STEPS.filter((item, index) => {
    if (item.kind === "typing") return plays && index === step;
    return !plays || index <= step;
  });
  const action = ended ? "Replay" : paused ? "Play" : "Pause";

  return (
    <article className="chat">
      <div className="chathead">
        <Star size={22} />
        <b>North AI</b>
        <span>Illustrative example</span>
        {plays && (
          <button
            className="ind-playback"
            type="button"
            aria-label={`${action} conversation`}
            onClick={() => {
              if (ended) setStep(0);
              setPaused(ended ? false : !paused);
            }}
          >
            <Icon name={ended ? "restart" : paused ? "play" : "pause"} size={16} />
          </button>
        )}
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: a scrolling log, not a set of form fields. */}
      <div
        className="ind-log"
        ref={log}
        role="group"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: lets keyboard users scroll the log.
        tabIndex={0}
        aria-label="Example conversation with North AI"
      >
        {shown.map((item) =>
          item.kind === "typing" ? (
            <div className="typing" key={item.key}>
              <div role="status" aria-label="North AI is analyzing">
                <Star size={16} />
                <span>Analyzing...</span>
              </div>
            </div>
          ) : (
            <div className={`msg ${item.kind}`} key={item.key}>
              {item.text}
              {item.kind === "ok" && <Icon name="check" size={16} />}
            </div>
          ),
        )}
      </div>
    </article>
  );
}

export function ChatDemo() {
  return (
    <section id="ai" className="block">
      <div className="wrap">
        <h2>
          North AI suggests. <em>You decide.</em>
        </h2>
        <p className="subtitle">
          Start with an amount and a time frame. North AI helps you compare funds and sends your
          order only after you approve it.
        </p>
        <div className="ai">
          <Chat />
          <div className="pillars">
            {PILLARS.map(([kicker, title, text]) => (
              <div key={title}>
                <div className="kicker">{kicker}</div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
