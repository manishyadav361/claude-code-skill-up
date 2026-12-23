import type { Preview } from "@storybook/react-vite";
import { themes } from "../src/themes/tokens.ts";
import "../src/styles.css";
import "./preview.css";

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Theme",
      toolbar: { title: "Theme", icon: "paintbrush", items: [...themes], dynamicTitle: true },
    },
  },
  initialGlobals: { theme: themes[0] },
  decorators: [
    (Story, { globals }) => {
      document.documentElement.dataset.theme = String(globals.theme);
      return <Story />;
    },
  ],
  parameters: { backgrounds: { disable: true } },
};

export default preview;
