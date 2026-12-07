# StorybookでUIを確認する

`portfolio-fe/`の独立したReactコンポーネントを、実サイトと同じCSSトークンで確認する環境です。Voidのページ全体、API通信、Turnstileの動作確認は開発サーバーで行います。

```bash
./pnpm-local --dir portfolio-fe storybook
# http://localhost:6006
./pnpm-local --dir portfolio-fe build:storybook
```

設定は`portfolio-fe/.storybook/`、ストーリーは対象コンポーネントの隣に`*.stories.tsx`として置きます。最初の例は`src/components/ui/button.stories.tsx`です。通常・輪郭線・無効・長い文言を切り替えられます。

新しい共通UIでは実際に使う状態を`args`で表現し、デスクトップとモバイルの表示、キーボード操作、フォーカスを確認します。APIが必要な画面は[MSW開発手順](../frontend/content-development.md)を使います。基準は[Storybookルール](../../.codex/rules/storybook.md)と[デザインハーネス](../design/design-harness.md)を参照してください。

CIではFEのStorybook静的ビルドを検証します。`storybook-static/`はGit管理せず、本番サイトへ公開しません。
