import type { Meta, StoryObj } from "@storybook/react-vite";
import { StayCard } from "./StayCard.tsx";

const meta = {
  component: StayCard,
  args: {
    title: "Lake house with a private deck",
    href: "#lake-house",
    place: "Kumarakom, Kerala",
    photo: <img src="/assets/photos/lake-house.jpg" alt="Red-roofed wooden house on a lake" />,
    price: "₹5,775",
    priceNote: "a night",
    rating: { value: 4.92, count: 132 },
    onSavedChange: () => {},
  },
} satisfies Meta<typeof StayCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Column: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 290 }}>{Story()}</div>],
};
export const Saved: Story = { ...Column, args: { saved: true } };
export const Row: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 640 }}>{Story()}</div>],
  args: {
    layout: "row",
    price: "₹40,005",
    priceNote: "for 6 nights",
    facts: ["2 bedrooms", "4 guests", "Lakefront"],
    perk: "Free cancellation",
  },
};
