import type { HostNight } from "@tarry/api-client";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { saveNights } from "../actions.ts";
import { NightPanel } from "../components/NightPanel.tsx";

vi.mock("../actions.ts", () => ({ saveNights: vi.fn() }));

const night: HostNight = {
  day: "2027-03-18",
  price: { minor: 577_500, currency: "INR", text: "₹5,775" },
  rupees: 5775,
  has_own_price: false,
  similar: null,
  state: "free",
};

beforeEach(() => {
  vi.mocked(saveNights).mockReset().mockResolvedValue({ isSaved: true });
  render(
    <NightPanel home={{ id: "home-1", title: "Lake house" }} night={night} onClose={vi.fn()} />,
  );
});

test("saves a new price for one night", async () => {
  const price = screen.getByLabelText("Price for this night (₹)");
  await userEvent.clear(price);
  await userEvent.type(price, "6000");
  await userEvent.click(screen.getByRole("button", { name: "Save price" }));
  expect(await screen.findByText("Saved")).toBeInTheDocument();
  expect(saveNights).toHaveBeenCalledWith("home-1", {
    first_night: "2027-03-18",
    last_night: "2027-03-18",
    price: 6000,
  });
});

test("blocks several nights and explains a refusal", async () => {
  vi.mocked(saveNights).mockResolvedValue({ problem: "A guest has some of those nights." });
  // Typing into a date box depends on the browser's language, so the value is set directly.
  fireEvent.change(screen.getByLabelText("Last night to change"), {
    target: { value: "2027-03-20" },
  });
  await userEvent.click(screen.getByRole("button", { name: "Block these nights" }));
  expect(await screen.findByText("A guest has some of those nights.")).toBeInTheDocument();
  expect(saveNights).toHaveBeenCalledWith("home-1", {
    first_night: "2027-03-18",
    last_night: "2027-03-20",
    is_blocked: true,
  });
});
