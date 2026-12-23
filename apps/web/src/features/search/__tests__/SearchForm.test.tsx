import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { SearchForm } from "../index.ts";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const places = [
  { slug: "manali", name: "Manali", region: "Himachal Pradesh", homes: 44 },
  { slug: "kumarakom", name: "Kumarakom", region: "Kerala", homes: 34 },
];

beforeEach(() => push.mockClear());

test("searches a place for a number of guests", async () => {
  render(<SearchForm places={places} />);
  await userEvent.click(screen.getByRole("button", { name: /Where/ }));
  await userEvent.click(screen.getByRole("button", { name: /Kumarakom/ }));
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  await userEvent.click(screen.getByRole("button", { name: "One guest more" }));
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(push).toHaveBeenCalledWith("/search?place=kumarakom&guests=2");
});

test("a new place forgets the map area but keeps the filters", async () => {
  render(<SearchForm places={places} query={{ bounds: "1,2,3,4", amenity: ["wifi"], page: 3 }} />);
  await userEvent.click(screen.getByRole("button", { name: /Where/ }));
  await userEvent.click(screen.getByRole("button", { name: /Manali/ }));
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(push).toHaveBeenCalledWith("/search?amenity=wifi&place=manali&guests=1");
});

test("Escape closes a panel and returns to its button", async () => {
  render(<SearchForm places={places} />);
  const button = screen.getByRole("button", { name: /Guests/ });
  await userEvent.click(button);
  expect(screen.getByRole("dialog", { name: "Choose guests" })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(button).toHaveFocus();
});
