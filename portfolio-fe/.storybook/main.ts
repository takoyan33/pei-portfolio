import type { StorybookConfig } from "@storybook/react-vite";

const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  framework: "@storybook/react-vite",
  staticDirs: ["../public"],
  viteFinal: async (config) => ({
    ...config,
    build: {
      ...config.build,
      // Storybook本体の生成チャンクに合わせた静的プレビュー専用の予算。
      chunkSizeWarningLimit: 1200,
    },
  }),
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
