import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SkillGrid from "../src/components/SkillGrid";

describe("SkillGrid", () => {
  it("公開スキルを分類ごとに表示する", () => {
    const html = renderToStaticMarkup(
      <SkillGrid
        skills={[
          {
            id: "html",
            category: "front",
            name: "HTML",
            icon: "front/html5.svg",
            rating: 4,
            description: "HTMLを使用します。",
            sortOrder: 1,
          },
        ]}
      />,
    );
    expect(html).toContain("HTML");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("HTMLを使用します。");
  });
  it("経験年数をカードに表示し、説明文と重複させない", () => {
    const html = renderToStaticMarkup(
      <SkillGrid
        skills={[
          {
            id: "void",
            category: "front",
            name: "Void",
            icon: "front/voidzero.svg",
            rating: 2,
            description: "経験年数：半年\nポートフォリオ開発のFEで利用",
            sortOrder: 8,
          },
          {
            id: "plain",
            category: "front",
            name: "Plain",
            icon: "front/html5.svg",
            rating: 1,
            description: "経験年数の記載がない説明です。",
            sortOrder: 9,
          },
        ]}
      />,
    );
    expect(html).toContain("経験年数：半年");
    expect(html.match(/経験年数：半年/g)).toHaveLength(1);
    expect(html).toContain("ポートフォリオ開発のFEで利用");
    expect(html).toContain("経験年数の記載がない説明です。");
  });
  it("公開スキルがない場合は空の案内を表示する", () => {
    const html = renderToStaticMarkup(<SkillGrid skills={[]} />);
    expect(html).toContain("公開中のスキルはありません。");
  });
});
