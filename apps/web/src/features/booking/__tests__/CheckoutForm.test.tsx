import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import type { FormState } from "../actions.ts";
import { CheckoutForm } from "../index.ts";

// A plain function, because `vi.fn()` drops arguments added with `bind`.
const { paid } = vi.hoisted(() => ({ paid: [] as string[] }));
vi.mock("../actions.ts", () => ({
  reserve: vi.fn(),
  pay: async (id: string, _: FormState, form: FormData): Promise<FormState> => {
    paid.push(id);
    const values = Object.fromEntries(form) as Record<string, string>;
    return { problem: "The payment was declined.", values };
  },
}));

const trip = {
  id: "trip-1",
  total: { minor: 4_000_500, currency: "INR" as const, text: "₹40,005" },
  books_instantly: true,
  home: { host_name: "Anu Thomas" },
};

test("sends the details and keeps them when the payment is declined", async () => {
  render(<CheckoutForm trip={trip} />);
  await userEvent.type(screen.getByLabelText("Full name"), "Asha Rao");
  await userEvent.type(screen.getByLabelText("Phone"), "+91 98765 43210");
  await userEvent.click(screen.getByLabelText(/Credit or debit card/));
  await userEvent.click(screen.getByRole("button", { name: "Pay ₹40,005" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("declined");
  expect(paid).toEqual(["trip-1"]);
  expect(screen.getByLabelText("Full name")).toHaveValue("Asha Rao");
  expect(screen.getByLabelText(/Credit or debit card/)).toBeChecked();
});

test("says how a request works when the host answers first", () => {
  render(<CheckoutForm trip={{ ...trip, books_instantly: false }} />);
  expect(screen.getByText(/Anu has 24 hours to accept/)).toBeInTheDocument();
});
