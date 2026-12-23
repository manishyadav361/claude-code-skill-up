import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DateRangePicker } from "../index.ts";

const taken = [{ start: "2027-03-14", end: "2027-03-17" }];

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2027-03-05T06:00:00Z"), toFake: ["Date"] });
});
afterEach(() => {
  vi.useRealTimers();
});

test("offers a check-out after a check-in", async () => {
  const onChange = vi.fn();
  render(<DateRangePicker dates={{ checkIn: "2027-03-10" }} taken={taken} onChange={onChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Friday 12 March 2027" }));
  expect(onChange).toHaveBeenCalledWith({ checkIn: "2027-03-10", checkOut: "2027-03-12" });
});

test.each(["Thursday 4 March 2027", "Monday 15 March 2027"])(
  "%s cannot be chosen, because it is past or taken",
  async (day) => {
    const onChange = vi.fn();
    render(<DateRangePicker dates={{}} taken={taken} onChange={onChange} />);
    await userEvent.click(screen.getByRole("button", { name: `${day}, not available` }));
    expect(onChange).not.toHaveBeenCalled();
  },
);

test("arrow keys move between days, into later months", async () => {
  render(<DateRangePicker dates={{ checkIn: "2027-04-28" }} onChange={vi.fn()} />);
  screen.getByRole("button", { name: "Wednesday 28 April 2027" }).focus();
  await userEvent.keyboard("{ArrowDown}");
  await vi.waitFor(() =>
    expect(screen.getByRole("button", { name: "Wednesday 5 May 2027" })).toHaveFocus(),
  );
});
