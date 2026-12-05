import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import SkillGrid from "../src/components/SkillGrid";

describe("SkillGrid", () => {
  it("renders individual skills as expandable controls", () => {
    const html = renderToStaticMarkup(<SkillGrid />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(">HTML</strong>");
    expect(html).toContain(">CSS(SCSS)</strong>");
    expect(html).toContain('class="skill-expand-icon"');
    expect(html).toContain(">+</span>");
    expect((html.match(/class="skill-card-toggle"/g) ?? []).length).toBe(24);
  });
});
