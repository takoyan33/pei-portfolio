import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  framework: "@storybook/react-vite",
  staticDirs: ["../public"],
  core: {
    builder: {
      name: "@storybook/builder-vite",
      options: {
        // Voidのアプリ用Vite設定をStorybookへ読み込ませない。
        viteConfigPath: "./.storybook/vite.config.ts",
      },
    },
  },
};

export default config;
