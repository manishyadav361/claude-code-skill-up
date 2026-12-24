import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "./Button.tsx";
import { PhotoCarousel } from "./PhotoCarousel.tsx";

const photos = [
  ["canal-house", "Yellow house beside a canal"],
  ["living-room", "Living room"],
  ["bedroom-balcony", "Bedroom with a balcony"],
  ["attic-bedroom", "Attic bedroom"],
  ["bedroom-lake", "Bedroom facing the lake"],
  ["kitchen", "Kitchen"],
] as const;

const meta = {
  component: PhotoCarousel,
  args: {
    label: "Photos of the canal house",
    count: 6,
    renderPhoto: (index) => {
      const [name, alt] = photos[index % photos.length] ?? photos[0];
      return <img src={`/assets/photos/${name}.jpg`} alt={alt} draggable={false} />;
    },
    children: (
      <Button variant="secondary" size="sm" icon="photos">
        All 6 photos
      </Button>
    ),
  },
} satisfies Meta<typeof PhotoCarousel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Wide: Story = {};
export const PhoneWidth: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 360 }}>{Story()}</div>],
};
export const TwentyPhotos: Story = { ...PhoneWidth, args: { count: 20, children: undefined } };
export const OnePhoto: Story = { ...PhoneWidth, args: { count: 1, children: undefined } };
export const Empty: Story = { ...PhoneWidth, args: { count: 0, children: undefined } };
export const LongText: Story = {
  ...PhoneWidth,
  args: {
    label: "Photos of the yellow canal house with a private deck, two balconies and a lake view",
    count: 200,
    children: (
      <Button variant="secondary" size="sm" icon="photos">
        All 200 photos
      </Button>
    ),
  },
};
