import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("void/env", () => ({
  env: { VITE_API_BASE_URL: "https://api.example", VITE_ENABLE_MSW: "false" },
}));

import SkillGrid from "../src/components/SkillGrid";

describe("SkillGrid", () => {
  it("API取得前は読み込み状態を示す", () => {
    const html = renderToStaticMarkup(<SkillGrid />);
    expect(html).toContain("スキルを読み込み中");
    expect(html).toContain('aria-busy="true"');
  });
});
