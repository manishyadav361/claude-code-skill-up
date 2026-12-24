import { Icon } from "./Icon";
import { Off } from "./Off";

export function Closing() {
  return (
    <section id="early-access" className="block closing">
      <div className="wrap">
        <h2>
          Ready to put your
          <br />
          <em>spare cash to work?</em>
        </h2>
        <Off className="btn">
          Sign up
          <Icon name="arrow" />
        </Off>
        <p>
          Already have an account? <Off className="signIn">Sign in</Off>
        </p>
      </div>
    </section>
  );
}
