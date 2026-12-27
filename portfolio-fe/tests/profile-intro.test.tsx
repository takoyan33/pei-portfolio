import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ProfileIntro from "../src/components/ProfileIntro";

describe("ProfileIntro", () => {
  it("トップとAboutの両方で表示名を阿部 舜平にする", () => {
    for (const variant of ["home", "about"] as const) {
      const html = renderToStaticMarkup(
        <ProfileIntro variant={variant} profile={undefined} />,
      );
      expect(html).toContain("<h2>阿部 舜平</h2>");
      expect(html).not.toContain("Pei");
    }
  });
});
