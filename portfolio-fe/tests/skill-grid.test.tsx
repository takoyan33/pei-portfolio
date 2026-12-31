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
            workExperience: true,
            personalExperience: true,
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
            workExperience: false,
            personalExperience: true,
            sortOrder: 8,
          },
          {
            id: "plain",
            category: "front",
            name: "Plain",
            icon: "front/html5.svg",
            rating: 1,
            description: "経験年数の記載がない説明です。",
            workExperience: false,
            personalExperience: false,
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
  it("実務経験有・個人開発経験有のラベルを区分どおり表示する", () => {
    const html = renderToStaticMarkup(
      <SkillGrid
        skills={[
          {
            id: "both",
            category: "front",
            name: "Both",
            icon: "front/html5.svg",
            rating: 4,
            description: "経験年数：4年\n両方の経験がある説明です。",
            workExperience: true,
            personalExperience: true,
            sortOrder: 1,
          },
          {
            id: "work-only",
            category: "other",
            name: "WorkOnly",
            icon: "other/claude.svg",
            rating: 3,
            description: "経験年数：1年\n実務のみの説明です。",
            workExperience: true,
            personalExperience: false,
            sortOrder: 2,
          },
          {
            id: "personal-only",
            category: "back",
            name: "PersonalOnly",
            icon: "back/hono.svg",
            rating: 2,
            description: "経験年数：半年\n個人開発のみの説明です。",
            workExperience: false,
            personalExperience: true,
            sortOrder: 3,
          },
          {
            id: "neither",
            category: "infra",
            name: "Neither",
            icon: "infra/aws.svg",
            rating: 1,
            description: "区分のない説明です。",
            workExperience: false,
            personalExperience: false,
            sortOrder: 4,
          },
        ]}
      />,
    );
    expect(html.match(/実務経験有/g)).toHaveLength(2);
    expect(html.match(/個人開発経験有/g)).toHaveLength(2);
  });
  it("公開スキルがない場合は空の案内を表示する", () => {
    const html = renderToStaticMarkup(<SkillGrid skills={[]} />);
    expect(html).toContain("公開中のスキルはありません。");
  });
});
