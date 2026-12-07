# Storybookルール

対象: `portfolio-fe/src/**/*.stories.tsx`。React + Viteの`@storybook/react-vite`を使用する。

- CSF3の`Meta`と`StoryObj`で、コンポーネントに近い場所へストーリーを置く。
- 意味がある状態（通常、disabled、長い文言、エラーなど）を`args`で表す。架空の異常系を機械的に増やさない。
- API、D1、Turnstile、Voidのページランタイムに依存する場合は表示用の部品を分離するかMSWを使う。本番データと秘密情報は含めない。
- `src/style.css`をpreviewから読み込み、実サイトと同じトークンで表示する。
- `./pnpm-local --dir portfolio-fe storybook`で確認し、`./pnpm-local --dir portfolio-fe build:storybook`で静的ビルドを検証する。
- Storybookだけでページ遷移や本番APIの動作を保証したと扱わない。
