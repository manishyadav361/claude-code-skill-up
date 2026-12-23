import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./Button.tsx";

const meta = {
  component: Button,
  args: { children: "Reserve" },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {};
export const Secondary: Story = {
  args: { variant: "secondary", icon: "chat", children: "Message host" },
};
export const Quiet: Story = { args: { variant: "quiet", children: "Show all photos" } };
export const Small: Story = { args: { size: "sm", children: "Accept" } };
export const Disabled: Story = { args: { disabled: true, children: "Dates unavailable" } };
