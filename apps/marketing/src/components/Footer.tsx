import styles from "./Footer.module.css";
import { Off } from "./Off";

const SOLUTIONS = ["AI-native treasury", "Mutual funds for companies"];
const COMPANY = [
  "Blog",
  "About us",
  "Privacy policy",
  "Terms of service",
  "Disclaimer",
  "Investor grievances",
];

function Group({
  title,
  names,
  className,
}: {
  title: string;
  names: string[];
  className?: string;
}) {
  return (
    <nav className={className} aria-label={title}>
      <p className={styles.title}>{title}</p>
      <ul>
        {names.map((name) => (
          <li key={name}>
            <Off>{name}</Off>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.body}>
        <a className={styles.logo} href="#top">
          {/* biome-ignore lint/performance/noImgElement: the captured file is shown as it is. */}
          <img src="/reference/logo.png" alt="KodoNorth" />
        </a>
        <p className={styles.tagline}>AMFI-registered MF distributor</p>
        <div className={styles.columns}>
          <Group title="Solutions" names={SOLUTIONS} className={styles.solutions} />
          <Group title="Company" names={COMPANY} className={styles.company} />
        </div>
      </div>
      <div className={styles.legal}>
        <p>
          © 2026 Kodo Technologies Private Limited. AMFI-registered Mutual Fund Distributor,
          ARN-354182.
        </p>
        <Off className={styles.social}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" role="img">
            <title>LinkedIn</title>
            <path d="M20.45 2H3.55C2.69 2 2 2.68 2 3.52v16.96c0 .84.69 1.52 1.55 1.52h16.9c.86 0 1.55-.68 1.55-1.52V3.52C22 2.68 21.31 2 20.45 2ZM7.93 19H4.96V9.5h2.97V19ZM6.45 8.2a1.72 1.72 0 1 1 0-3.44 1.72 1.72 0 0 1 0 3.44ZM19.04 19h-2.96v-4.62c0-1.1-.02-2.52-1.54-2.52-1.54 0-1.77 1.2-1.77 2.44V19H9.8V9.5h2.85v1.3h.04c.4-.75 1.36-1.54 2.8-1.54 3 0 3.55 1.97 3.55 4.54V19Z" />
          </svg>
        </Off>
      </div>
    </footer>
  );
}
