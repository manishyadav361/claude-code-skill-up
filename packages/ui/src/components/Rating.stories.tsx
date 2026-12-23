import type { Meta, StoryObj } from "@storybook/react-vite";
import { Rating } from "./Rating.tsx";

const meta = {
  component: Rating,
  args: { value: 4.92, count: 132 },
} satisfies Meta<typeof Rating>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const NoReviews: Story = { args: { value: 0, count: 0 } };
