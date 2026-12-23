import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatusLabel } from "./StatusLabel.tsx";

const meta = {
  component: StatusLabel,
  args: { children: "Completed" },
} satisfies Meta<typeof StatusLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Neutral: Story = {};
export const Caution: Story = { args: { tone: "caution", children: "Request" } };
export const Success: Story = { args: { tone: "success", children: "Confirmed" } };
export const Info: Story = { args: { tone: "info", children: "Staying now" } };
export const Danger: Story = { args: { tone: "danger", children: "Cancelled" } };
