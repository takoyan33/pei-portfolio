import type { Preview } from "@storybook/react-vite";
import "../src/style.css";
import "../src/collections.css";
import "../src/home-preview.css";
import "../src/profile-contact.css";

const preview: Preview = {
  parameters: {
    layout: "centered",
  },
};

export default preview;
