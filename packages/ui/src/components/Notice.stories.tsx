import type { Meta, StoryObj } from "@storybook/react-vite";
import { Notice } from "./Notice.tsx";

const meta = {
  component: Notice,
  args: {
    title: "Dates held for 14 minutes",
    icon: "clock",
    children: "Pay before then to keep them.",
  },
} satisfies Meta<typeof Notice>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};
export const Caution: Story = {
  args: {
    tone: "caution",
    icon: "offline",
    title: "You're offline",
    children: "Showing your trip as saved today at 9:40.",
  },
};
export const Success: Story = { args: { tone: "success", icon: "check", title: "Booked" } };
