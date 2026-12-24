import styles from "./Header.module.css";
import { Off } from "./Off";

export function Header() {
  return (
    <header className={styles.header} id="top">
      <a className={styles.logo} href="#top">
        {/* biome-ignore lint/performance/noImgElement: the captured file is shown as it is. */}
        <img src="/reference/logo.png" alt="KodoNorth" />
      </a>
      <nav className={styles.audience} aria-label="Audience">
        <Off>For Companies</Off>
        <a href="#top" aria-current="page">
          For Individuals
        </a>
      </nav>
      <div className={styles.actions}>
        <Off className={styles.signIn}>Sign in</Off>
        <Off className={styles.signUp}>Sign up</Off>
      </div>
    </header>
  );
}
