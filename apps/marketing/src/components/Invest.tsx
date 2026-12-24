import { Icon } from "./Icon";

const STAGES = [
  ["Order reviewed", "10:42"],
  ["Approved by you", "10:51"],
  ["Order submitted", "10:58"],
] as const;

export function Invest() {
  return (
    <section className="block" id="product">
      <div className="wrap">
        <h2>
          Invest, track, decide
          <br />
          <em>all in one place</em>
        </h2>
        <p className="subtitle">
          Explore funds, review each order and follow the investments you make through KodoNorth.
        </p>
        <div className="tiles">
          <article className="tile">
            <h3>
              AI fund suggestions.{" "}
              <span>Compare options for the amount and time frame you choose.</span>
            </h3>
            <div className="well" aria-hidden="true">
              <div className="paper recommendation">
                <div className="kicker">
                  {/* biome-ignore lint/performance/noImgElement: the captured file is shown as it is. */}
                  <img src="/reference/star.png" width={16} height={16} alt="" />
                  North AI
                </div>
                <strong>₹1,00,000 · 3 months</strong>
                <p>Compare liquid funds by risk, costs and redemption time.</p>
              </div>
            </div>
          </article>
          <article className="tile approve">
            <h3>
              You approve every order.{" "}
              <span>Review the fund and amount before sending your order.</span>
            </h3>
            <div className="well" aria-hidden="true">
              <div className="paper order">
                <div className="between">
                  <b>Liquid fund · ₹1,00,000</b>
                  <span className="success">
                    <Icon name="check" size={14} /> Submitted
                  </span>
                </div>
                {STAGES.map(([stage, time]) => (
                  <div className="stage" key={stage}>
                    <i>
                      <Icon name="check" size={11} />
                    </i>
                    {stage}
                    <small>{time}</small>
                  </div>
                ))}
              </div>
            </div>
          </article>
          <article className="tile soon">
            <div>
              <div className="soonlabel">Coming soon</div>
              <h3>Import all your holdings</h3>
              <p>Bring your existing investments into one portfolio view.</p>
            </div>
            <div className="folios" aria-hidden="true">
              <div />
              <div />
              <div>
                <Icon name="bag" size={22} /> <b>My holdings</b>
                <i />
                <i />
              </div>
            </div>
          </article>
        </div>
        <p className="fine">Product views are illustrative.</p>
      </div>
    </section>
  );
}
