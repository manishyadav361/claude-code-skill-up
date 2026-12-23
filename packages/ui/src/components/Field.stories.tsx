import type { Meta, StoryObj } from "@storybook/react-vite";
import { Field } from "./Field.tsx";

const meta = {
  component: Field,
  args: { label: "Email", type: "email", hint: "We send your booking here." },
} satisfies Meta<typeof Field>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithHint: Story = {};
export const WithError: Story = {
  args: {
    label: "Guests",
    type: "text",
    defaultValue: "9",
    error: "This home sleeps up to 4 people.",
  },
};
export const Multiline: Story = {
  render: () => <Field multiline label="When will you arrive?" />,
};
