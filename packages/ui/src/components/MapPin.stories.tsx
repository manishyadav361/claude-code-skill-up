import type { Meta, StoryObj } from "@storybook/react-vite";
import { MapPin } from "./MapPin.tsx";

const meta = {
  component: MapPin,
  args: { x: 50, y: 50, label: "Lake house, ₹40,005", price: "₹40,005" },
  decorators: [(Story) => <div style={{ position: "relative", height: 160 }}>{Story()}</div>],
} satisfies Meta<typeof MapPin>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Price: Story = {};
export const Selected: Story = { args: { selected: true } };
export const Dot: Story = { args: { price: undefined } };
