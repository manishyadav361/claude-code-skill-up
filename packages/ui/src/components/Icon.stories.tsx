import type { Meta, StoryObj } from "@storybook/react-vite";
import { iconPaths } from "../themes/icons.ts";
import { Icon, type IconName } from "./Icon.tsx";

const meta = { component: Icon, args: { name: "search" } } satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const All: Story = {
  render: () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
      {(Object.keys(iconPaths) as IconName[]).map((name) => (
        <Icon key={name} name={name} label={name} />
      ))}
    </div>
  ),
};
