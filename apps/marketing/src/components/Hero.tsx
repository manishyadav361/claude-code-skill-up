import { Captured } from "./Captured";
import { Icon } from "./Icon";
import { Off } from "./Off";

const MONTHS = ["Jan", "Mar", "May", "Jul", "Sep", "Nov", "Dec"];

function Star({ className }: { className?: string }) {
  // biome-ignore lint/performance/noImgElement: the captured file is shown as it is.
  return <img className={className} src="/reference/star.png" alt="" />;
}

function Portfolio() {
  return (
    <div className="sheet">
      <div className="sheethead">
        <div>
          <span className="portfolioIcon">
            <Icon name="bag" />
          </span>
          My portfolio
        </div>
        <span className="sample">Illustrative view</span>
      </div>
      <div className="value">
        <div>
          <p>Current value</p>
          <strong>₹1,06,740</strong>
        </div>
        <div className="gain">
          <Icon name="trend" size={14} />
          ₹6,740 <span>(6.74%)</span>
        </div>
      </div>
      <div className="graph">
        <Captured file="graph.svg" />
        <div className="dates">
          {MONTHS.map((month) => (
            <span key={month}>{month}</span>
          ))}
        </div>
      </div>
      <div className="hlabel">
        <b>Holdings</b>
        <span>Current value</span>
      </div>
      <div className="fund">
        <span className="fundmark" />
        Liquid fund<b>₹64,050</b>
      </div>
      <div className="fund">
        <span className="fundmark second" />
        Short-duration fund<b>₹42,690</b>
      </div>
    </div>
  );
}

export function Hero() {
  return (
    <section className="hero">
      <div className="outer gridHero">
        <div className="intro">
          <h1>
            Put your spare
            <br />
            cash to work.
            <br />
            <em>Stay in control.</em>
          </h1>
          <p className="lede">
            Tell North AI how much you want to invest and when you’ll need the money. Compare debt
            mutual funds, approve your order and track your investments in one place.
          </p>
          <div className="actions">
            <Off className="btn">
              Sign up
              <Icon name="arrow" />
            </Off>
            <Off className="signIn">Sign in</Off>
          </div>
          <div className="reg">
            <Icon name="shield" size={16} />
            AMFI-registered Mutual Fund Distributor <span>·</span> ARN-354182
          </div>
          <div className="platformRow">
            Available on
            <Captured className="platforms" file="platforms.svg" />
          </div>
        </div>
        <div className="artboard">
          <div className="glow" />
          <div className="rings">
            <i />
            <i />
            <i />
          </div>
          <div className="heroart tiltable">
            <Portfolio />
            <div className="aifloat">
              <span className="aistar">
                <Star />
              </span>
              <div>
                <b>North AI</b>
                <p>Compare funds for your next investment.</p>
              </div>
            </div>
            <div className="sparkle">
              <Star />
            </div>
            <div className="sparkle gold">
              <Star />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
