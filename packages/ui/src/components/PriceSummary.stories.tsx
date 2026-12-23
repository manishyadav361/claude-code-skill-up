import type { Meta, StoryObj } from "@storybook/react-vite";
import { PriceSummary } from "./PriceSummary.tsx";

const meta = {
  component: PriceSummary,
  args: {
    lines: [
      { label: "6 nights", amount: "₹36,900" },
      { label: "Cleaning", amount: "₹1,200" },
      { label: "Taxes (5%)", amount: "₹1,905" },
    ],
    total: "₹40,005",
  },
} satisfies Meta<typeof PriceSummary>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
