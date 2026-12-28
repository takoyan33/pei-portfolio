import { existsSync, statSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { generateImageVariants } from "../scripts/optimize-images.ts";
import variants from "../src/data/image-variants.json";
import { imageSrcSet } from "../src/lib/images";

const publicFile = (src: string) => new URL(`../public${src}`, import.meta.url);

describe("画像のWebP派生", () => {
  // WebP派生はコミットせずdev/build時に生成するため、ここでは対応表と
  // 元PNGの整合だけを確認し、生成自体は下のテストで実地に確かめる。
  it("対応表の元画像が存在し、派生の命名と幅が規則どおりである", () => {
    for (const [src, list] of Object.entries(variants)) {
      expect(existsSync(publicFile(src))).toBe(true);
      const widths = list.map((variant) => variant.width);
      expect(widths).toEqual([...widths].sort((a, b) => a - b));
      for (const variant of list) {
        if (variant.src === src) continue;
        expect(variant.src).toMatch(/-(260|400|640|1280)\.webp$/);
        expect(variant.src.replace(/-\d+\.webp$/, ".png")).toBe(src);
      }
    }
  });
  // sharpの実エンコードを行うため、既定の5秒では足りないことがある。
  it("生成すると対応表どおりのWebPが元画像以下に軽く作られる", async () => {
    const publicDir = await mkdtemp(join(tmpdir(), "pei-images-"));
    await mkdir(join(publicDir, "images/portfolio"), { recursive: true });
    await copyFile(
      publicFile("/images/myphoto.png"),
      join(publicDir, "images/myphoto.png"),
    );
    await copyFile(
      publicFile("/images/portfolio/portfolio_9.png"),
      join(publicDir, "images/portfolio/portfolio_9.png"),
    );
    const generated = await generateImageVariants(publicDir);
    for (const src of [
      "/images/myphoto.png",
      "/images/portfolio/portfolio_9.png",
    ]) {
      const originalBytes = statSync(publicFile(src)).size;
      const expected = (
        variants as Record<string, { src: string; width: number }[]>
      )[src];
      expect(
        generated[src]?.map(({ src: variantSrc, width }) => ({
          src: variantSrc,
          width,
        })),
      ).toEqual(expected);
      for (const variant of generated[src] ?? []) {
        expect(variant.bytes).toBeLessThanOrEqual(originalBytes);
        if (variant.src.endsWith(".webp"))
          expect((await stat(join(publicDir, variant.src))).size).toBe(
            variant.bytes,
          );
      }
    }
  }, 30_000);
  it("srcsetは幅記述子付きで返し、対応表にない画像はundefinedになる", () => {
    expect(imageSrcSet("/images/portfolio/portfolio_9.png")).toEqual({
      srcSet:
        "/images/portfolio/portfolio_9-640.webp 640w, /images/portfolio/portfolio_9-1280.webp 1280w",
      type: "image/webp",
    });
    // 元PNGの方が軽い画像は元PNGを候補に含め、typeを付けない
    expect(imageSrcSet("/images/portfolio/portfolio_7.png")).toEqual({
      srcSet:
        "/images/portfolio/portfolio_7-640.webp 640w, /images/portfolio/portfolio_7.png 1770w",
      type: undefined,
    });
    expect(imageSrcSet("/images/portfolio/unknown.png")).toBeUndefined();
    expect(imageSrcSet("https://example.com/image.png")).toBeUndefined();
  });
});
