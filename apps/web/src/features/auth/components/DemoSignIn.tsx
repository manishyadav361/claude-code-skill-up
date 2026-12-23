import type { ReactElement } from "react";
import { demoPeople } from "@/lib/demo";
import { signInAsDemo } from "../actions.ts";

interface DemoSignInProps {
  next: string;
}

/** Shown only on this computer. */
export function DemoSignIn({ next }: DemoSignInProps): ReactElement {
  return (
    <section className="mt-10 border-border-subtle border-t pt-6">
      <h2 className="heading-sm">Try it as someone</h2>
      <p className="caption mb-3 text-text-secondary">
        Made-up people, available only on this computer.
      </p>
      <form action={signInAsDemo} className="grid gap-2 sm:grid-cols-2">
        <input type="hidden" name="next" value={next} />
        {demoPeople.map(({ id, name, note }) => (
          <button
            key={id}
            type="submit"
            name="person"
            value={id}
            className="cursor-pointer rounded-md border border-border-subtle px-3 py-2 text-left hover:border-border-control"
          >
            <span className="label block">{name}</span>
            <span className="caption text-text-secondary">{note}</span>
          </button>
        ))}
      </form>
    </section>
  );
}
