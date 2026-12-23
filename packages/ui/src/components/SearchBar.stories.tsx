import type { Meta, StoryObj } from "@storybook/react-vite";
import { SearchBar } from "./SearchBar.tsx";

const meta = {
  component: SearchBar,
  args: {
    where: "Kumarakom, Kerala",
    dates: "12 to 18 March",
    guests: "2 guests",
    onEdit: () => {},
    onSearch: () => {},
  },
} satisfies Meta<typeof SearchBar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Full: Story = {};
export const Compact: Story = { args: { compact: true, dates: "12-18 Mar" } };
