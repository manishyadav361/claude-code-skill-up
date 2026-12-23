import type { Meta, StoryObj } from "@storybook/react-vite";
import { FilterButton } from "./FilterButton.tsx";

const meta = {
  component: FilterButton,
  args: { children: "Wifi" },
} satisfies Meta<typeof FilterButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {};
export const On: Story = { args: { selected: true } };
export const Menu: Story = { args: { menu: true, icon: "filter", children: "All filters" } };
