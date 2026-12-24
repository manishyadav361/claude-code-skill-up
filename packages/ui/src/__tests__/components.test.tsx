import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import {
  Button,
  ButtonLink,
  Field,
  FilterButton,
  Icon,
  MapPin,
  Notice,
  PhotoCarousel,
  PriceSummary,
  Rating,
  SearchBar,
  StatusLabel,
  StayCard,
} from "../index.ts";

const stay = {
  title: "Lake house",
  href: "/homes/1",
  place: "Kumarakom, Kerala",
  photo: <img src="/lake.jpg" alt="Red-roofed house on the lake" />,
  price: "₹40,005",
  priceNote: "for 6 nights",
};

test("a button does not submit a form unless asked", () => {
  render(<Button>Message host</Button>);
  expect(screen.getByRole("button", { name: "Message host" })).toHaveAttribute("type", "button");
});

test("a disabled button ignores clicks", async () => {
  const handleClick = vi.fn();
  render(
    <Button disabled onClick={handleClick}>
      Reserve
    </Button>,
  );
  await userEvent.click(screen.getByRole("button"));
  expect(handleClick).not.toHaveBeenCalled();
});

test("a button link navigates with the app's own link component", () => {
  render(
    <ButtonLink href="/trips" linkAs={(props) => <a data-router="" {...props} />}>
      See trips
    </ButtonLink>,
  );
  const link = screen.getByRole("link", { name: "See trips" });
  expect(link).toHaveAttribute("href", "/trips");
  expect(link).toHaveAttribute("data-router");
});

test("an icon is hidden from screen readers unless it has a label", () => {
  const { container, rerender } = render(<Icon name="wifi" />);
  expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  rerender(<Icon name="wifi" label="Has wifi" />);
  expect(screen.getByRole("img", { name: "Has wifi" })).toBeInTheDocument();
});

test("a filter reports whether it is on", () => {
  render(<FilterButton selected>Wifi</FilterButton>);
  expect(screen.getByRole("button", { name: "Wifi", pressed: true })).toBeInTheDocument();
});

test("a filter menu reports that it opens something", () => {
  render(
    <FilterButton menu expanded={false}>
      Price
    </FilterButton>,
  );
  const button = screen.getByRole("button", { name: "Price" });
  expect(button).toHaveAttribute("aria-haspopup", "dialog");
  expect(button).toHaveAttribute("aria-expanded", "false");
  expect(button).not.toHaveAttribute("aria-pressed");
});

test("a field ties its error to its input", () => {
  render(<Field label="Guests" hint="Up to 4" error="This home sleeps up to 4 people." />);
  const input = screen.getByLabelText("Guests");
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("This home sleeps up to 4 people.");
  expect(screen.queryByText("Up to 4")).not.toBeInTheDocument();
});

test("a multiline field accepts long text", async () => {
  render(<Field multiline label="Message" />);
  const box = screen.getByRole("textbox", { name: "Message" });
  await userEvent.type(box, "Line one{enter}Line two");
  expect(box).toHaveValue("Line one\nLine two");
});

test("the search bar says which part to edit", async () => {
  const handleEdit = vi.fn();
  const handleSearch = vi.fn();
  render(
    <SearchBar
      compact
      where="Kumarakom"
      dates="12-18 Mar"
      guests="2 guests"
      onEdit={handleEdit}
      onSearch={handleSearch}
    />,
  );
  await userEvent.click(screen.getByRole("button", { name: /Dates/ }));
  await userEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(handleEdit).toHaveBeenCalledExactlyOnceWith("dates");
  expect(handleSearch).toHaveBeenCalledOnce();
});

test("a rating is read as one phrase", () => {
  const { rerender } = render(<Rating value={4.9} count={132} />);
  expect(screen.getByRole("img", { name: "4.90 out of 5, 132 reviews" })).toBeInTheDocument();
  rerender(<Rating value={5} count={1} />);
  expect(screen.getByRole("img", { name: "5.00 out of 5, 1 review" })).toBeInTheDocument();
});

test("a home with no reviews says New", () => {
  render(<Rating value={0} count={0} />);
  expect(screen.getByText("New")).toBeInTheDocument();
});

test("a stay card links to the home and shows its price", () => {
  render(<StayCard {...stay} facts={["2 bedrooms", "4 guests"]} />);
  expect(screen.getByRole("link", { name: "Lake house" })).toHaveAttribute("href", "/homes/1");
  expect(screen.getByText("₹40,005")).toBeInTheDocument();
  expect(screen.getByText("2 bedrooms, 4 guests")).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("a stay card reports the new saved state", async () => {
  const handleSavedChange = vi.fn();
  render(<StayCard {...stay} saved onSavedChange={handleSavedChange} />);
  await userEvent.click(screen.getByRole("button", { name: "Save Lake house", pressed: true }));
  expect(handleSavedChange).toHaveBeenCalledExactlyOnceWith(false);
});

test("a map pin without a price still has a name", () => {
  render(<MapPin x={20} y={30} label="Canal house, ₹19,215" />);
  expect(screen.getByRole("button", { name: "Canal house, ₹19,215" })).toHaveStyle({
    left: "20%",
    top: "30%",
  });
});

test("a price summary shows each amount exactly as given", () => {
  render(
    <PriceSummary
      lines={[
        { label: "6 nights", amount: "₹36,900" },
        { label: "Cleaning", amount: "₹1,200" },
      ]}
      total="₹40,005"
    />,
  );
  expect(screen.getAllByRole("definition").map((item) => item.textContent)).toEqual([
    "₹36,900",
    "₹1,200",
    "₹40,005",
  ]);
});

test("a notice is announced", () => {
  render(
    <Notice tone="caution" icon="offline" title="You're offline">
      Showing your saved trip.
    </Notice>,
  );
  expect(screen.getByRole("status")).toHaveTextContent("You're offlineShowing your saved trip.");
});

test("a status label shows its word", () => {
  render(<StatusLabel tone="success">Confirmed</StatusLabel>);
  expect(screen.getByText("Confirmed")).toBeInTheDocument();
});

function renderPhotos(count: number) {
  render(
    <PhotoCarousel
      label="Photos of Lake house"
      count={count}
      renderPhoto={(index) => <img src={`/${index}.jpg`} alt={`Room ${index + 1}`} />}
    />,
  );
}

test("a carousel moves with its arrows, dots and the arrow keys", async () => {
  renderPhotos(6);
  await userEvent.click(screen.getByRole("button", { name: "Next photo" }));
  expect(screen.getByText("Photo 2 of 6")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Show photo 5" }));
  expect(screen.getByRole("button", { name: "Show photo 5" })).toHaveAttribute(
    "aria-current",
    "true",
  );
  await userEvent.keyboard("{ArrowLeft}");
  expect(screen.getByText("Photo 4 of 6")).toBeInTheDocument();
});

test("a carousel stops at both ends", async () => {
  renderPhotos(2);
  const previous = screen.getByRole("button", { name: "Previous photo" });
  const next = screen.getByRole("button", { name: "Next photo" });
  expect(previous).toHaveAttribute("aria-disabled", "true");
  await userEvent.click(previous);
  expect(screen.getByText("Photo 1 of 2")).toBeInTheDocument();
  await userEvent.click(next);
  await userEvent.click(next);
  expect(screen.getByText("Photo 2 of 2")).toBeInTheDocument();
  expect(next).toHaveAttribute("aria-disabled", "true");
});

test("a carousel never plays by itself", () => {
  vi.useFakeTimers();
  renderPhotos(3);
  act(() => {
    vi.advanceTimersByTime(60_000);
  });
  expect(screen.getByText("Photo 1 of 3")).toBeInTheDocument();
  vi.useRealTimers();
});

test("a carousel keeps hidden photos out of reach and loads only the next one early", async () => {
  renderPhotos(4);
  expect(screen.getByAltText("Room 1").closest("[inert]")).toBeNull();
  expect(screen.getByAltText("Room 2").closest("[inert]")).not.toBeNull();
  expect(screen.queryByAltText("Room 3")).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Next photo" }));
  expect(screen.getByAltText("Room 3")).toBeInTheDocument();
  expect(screen.queryByAltText("Room 4")).not.toBeInTheDocument();
});

test("a carousel of 20 photos keeps five dots in reach", async () => {
  renderPhotos(20);
  const reachable = () =>
    screen
      .getAllByRole("button", { name: /Show photo/ })
      .filter((dot) => dot.tabIndex === 0)
      .map((dot) => dot.getAttribute("aria-label"));
  expect(reachable()).toEqual([1, 2, 3, 4, 5].map((number) => `Show photo ${number}`));
  await userEvent.click(screen.getByRole("button", { name: "Show photo 5" }));
  expect(reachable()).toEqual([3, 4, 5, 6, 7].map((number) => `Show photo ${number}`));
});

test("a carousel with one photo has no controls", () => {
  renderPhotos(1);
  expect(screen.getByRole("img", { name: "Room 1" })).toBeInTheDocument();
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
