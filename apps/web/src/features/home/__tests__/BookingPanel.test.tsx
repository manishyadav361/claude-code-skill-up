import type { HomeDetail, Money } from "@tarry/api-client";
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import { BookingPanel } from "../index.ts";

vi.mock("@/features/booking/actions.ts", () => ({ reserve: vi.fn(), pay: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const money = (text: string): Money => ({ minor: 0, currency: "INR", text });
const home = {
  id: "lake",
  guests: 4,
  books_instantly: false,
  price: { amount: money("₹5,775"), note: "a night" },
} as HomeDetail;
const dates = { checkIn: "2027-03-12", checkOut: "2027-03-18" };

test("shows the nightly price until dates are chosen", () => {
  render(<BookingPanel home={home} dates={{}} guests={1} />);
  expect(screen.getByText("₹5,775")).toBeInTheDocument();
  expect(screen.getAllByText("Add date")).toHaveLength(2);
});

test("shows every part of the price from the API", () => {
  const quote = {
    nights: 6,
    lines: [
      { label: "6 nights", amount: money("₹36,900") },
      { label: "Taxes (5%)", amount: money("₹1,905") },
    ],
    total: money("₹40,005"),
    free_cancellation_until: "2027-03-05",
    half_refund_until: "2027-03-10",
  };
  render(<BookingPanel home={home} dates={dates} guests={2} result={{ kind: "quote", quote }} />);
  expect(screen.getByText("₹36,900")).toBeInTheDocument();
  expect(screen.getAllByText("₹40,005")).toHaveLength(2);
  expect(screen.getByText(/Free cancellation until 5 March/)).toBeInTheDocument();
  expect(screen.getByText("Then half back until 10 March.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Request to book" })).toBeEnabled();
});

test("explains why a stay is not possible", () => {
  const result = { kind: "problem" as const, message: "Someone has booked some of these nights." };
  render(<BookingPanel home={home} dates={dates} guests={2} result={result} />);
  expect(screen.getByText("Someone has booked some of these nights.")).toBeInTheDocument();
});
