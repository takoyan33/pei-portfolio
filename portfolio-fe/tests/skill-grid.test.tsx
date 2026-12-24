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
  it("公開スキルがない場合は空の案内を表示する", () => {
    const html = renderToStaticMarkup(<SkillGrid skills={[]} />);
    expect(html).toContain("公開中のスキルはありません。");
  });
});
