// 公開画像のWebP派生を生成する。元PNGはフォールバック・拡大表示・OGP用に残し、
// カード（最大約370px）と本文（最大1160px）の表示幅に合わせた640/1280px版を作る。
// SVGに埋め込まれたラスタ画像（base64）は、表示上限1160pxに対して1600px幅の
// WebPへ差し替えてファイル自体を軽くする（SVGはテキストのまま）。
//
// WebP派生と最適化済みSVGはリポジトリへコミットせず、Viteプラグイン
// （optimizeImagesPlugin）がdev/build時に生成する。対応表
// src/data/image-variants.json だけをコミットし、PNGを追加・差し替えたら
// `pnpm optimize:images` で対応表を更新してコミットすること。
import {
  copyFile,
  mkdir,
  readdir,
  readFile,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import type { Plugin } from "vite";

const feRoot = fileURLToPath(new URL("..", import.meta.url));
const defaultPublicDir = join(feRoot, "public");
const manifestFile = join(feRoot, "src/data/image-variants.json");

// 対象と生成幅。プロフィールは表示260px（Retinaで520pxだが元が400px）のため260/400。
const targets = [
  { dir: "images/portfolio", widths: [640, 1280] },
  { file: "images/myphoto.png", widths: [260, 400] },
] as const;
// SVG内埋め込みラスタの差し替え対象。図は文字が読めるよう品質を高めにする。
const embeddedSvgs = [
  { file: "images/portfolio/new-portfolio.svg", width: 1600, quality: 82 },
  { file: "images/portfolio/pei-architecture.svg", width: 1600, quality: 88 },
] as const;

export type ImageVariant = { src: string; width: number; bytes: number };

async function exists(path: string) {
  try {
    return await stat(path);
  } catch {
    return undefined;
  }
}

// 同時実行数を絞って並列化する。sharp自体もスレッドを使うため4並列まで。
async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++;
        results[index] = await fn(items[index] as T);
      }
    }),
  );
  return results;
}

async function variantsFor(
  publicDir: string,
  relativePath: string,
  widths: readonly number[],
): Promise<ImageVariant[]> {
  const source = join(publicDir, relativePath);
  const sourceStat = await stat(source);
  const metadata = await sharp(source).metadata();
  const originalBytes = sourceStat.size;
  const variants: ImageVariant[] = [];
  for (const width of widths) {
    // 元より大きい版は作らない。ただし最大幅の版は元幅で作り、本文表示に使う。
    const actualWidth = Math.min(width, metadata.width ?? width);
    if (variants.some((variant) => variant.width === actualWidth)) continue;
    const name = relativePath.replace(/\.png$/, `-${width}.webp`);
    const destination = join(publicDir, name);
    const existing = await exists(destination);
    // 元PNGより新しい派生があれば再生成しない（ローカル再ビルドを速くする）。
    const info =
      existing && existing.mtimeMs >= sourceStat.mtimeMs
        ? {
            width: (await sharp(destination).metadata()).width ?? actualWidth,
            size: existing.size,
          }
        : await sharp(source)
            .resize({ width: actualWidth, withoutEnlargement: true })
            .webp({ quality: 82, effort: 6 })
            .toFile(destination);
    if (info.size >= originalBytes) {
      // 小さいPNGではWebPの方が重くなることがある。その場合は派生を捨て、
      // 元PNG自体をsrcsetの候補にして本文表示の画質と容量を両立させる。
      await unlink(destination).catch(() => undefined);
      if (!variants.some((variant) => variant.src === `/${relativePath}`))
        variants.push({
          src: `/${relativePath}`,
          width: metadata.width ?? actualWidth,
          bytes: originalBytes,
        });
      continue;
    }
    variants.push({ src: `/${name}`, width: info.width, bytes: info.size });
  }
  return variants.sort((a, b) => a.width - b.width);
}

/** WebP派生を publicDir 配下へ生成し、対応表を返す。 */
export async function generateImageVariants(
  publicDir: string = defaultPublicDir,
): Promise<Record<string, ImageVariant[]>> {
  const jobs: { file: string; widths: readonly number[] }[] = [];
  for (const target of targets) {
    const files =
      "file" in target
        ? [target.file]
        : (await readdir(join(publicDir, target.dir)))
            .filter((name) => name.endsWith(".png"))
            .sort()
            .map((name) => `${target.dir}/${name}`);
    for (const file of files) jobs.push({ file, widths: target.widths });
  }
  const entries = await mapLimit(jobs, 4, async (job) => {
    const variants = await variantsFor(publicDir, job.file, job.widths);
    return [`/${job.file}`, variants] as const;
  });
  return Object.fromEntries(entries);
}

/** 埋め込みラスタをWebPへ差し替えたSVG文字列を返す（元ファイルは書き換えない）。 */
export async function optimizedSvg(
  publicDir: string,
  file: string,
  width: number,
  quality: number,
): Promise<string> {
  const svg = await readFile(join(publicDir, file), "utf8");
  const match = svg.match(/data:image\/([a-z+]+);base64,([A-Za-z0-9+/=]+)/);
  if (!match) throw new Error(`${file} に埋め込み画像がありません。`);
  const embedded = Buffer.from(match[2] as string, "base64");
  const metadata = await sharp(embedded).metadata();
  // 変換済み（WebPかつ目標幅以下）なら再圧縮による劣化を避けてそのままにする。
  if (match[1] === "webp" && (metadata.width ?? 0) <= width) return svg;
  const webp = await sharp(embedded)
    .resize({ width, withoutEnlargement: true })
    .webp({ quality, effort: 6 })
    .toBuffer();
  return svg.replace(
    match[0],
    `data:image/webp;base64,${webp.toString("base64")}`,
  );
}

async function generateAll(publicDir: string) {
  const manifest = await generateImageVariants(publicDir);
  const svgs = await mapLimit(embeddedSvgs, 2, async (target) => ({
    file: target.file,
    content: await optimizedSvg(
      publicDir,
      target.file,
      target.width,
      target.quality,
    ),
  }));
  return { manifest, svgs };
}

/**
 * dev/build時にWebP派生と最適化済みSVGを生成するViteプラグイン。
 * `void deploy` はpackage.jsonのbuildスクリプトを経由しないため、
 * 生成はスクリプトではなくViteのビルド自体へ組み込む。
 */
export function optimizeImagesPlugin(): Plugin {
  let publicDir = defaultPublicDir;
  let outDir = join(feRoot, "dist");
  let command: "build" | "serve" = "serve";
  let generated: Awaited<ReturnType<typeof generateAll>> | undefined;
  const ensureGenerated = async () => {
    generated ??= await generateAll(publicDir);
    return generated;
  };
  return {
    name: "portfolio-optimize-images",
    configResolved(config) {
      command = config.command;
      if (config.publicDir) publicDir = config.publicDir;
      outDir = resolve(config.root, config.build.outDir);
    },
    async buildStart() {
      await ensureGenerated();
    },
    // devでは最適化済みSVGをミドルウェアで返し、本番と表示を揃える。
    // WebP派生はpublic配下へ生成済みのため通常の静的配信で返る。
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url?.split("?")[0]?.replace(/^\//, "");
        const target = embeddedSvgs.find((svg) => svg.file === path);
        if (!target) return next();
        const { svgs } = await ensureGenerated();
        const found = svgs.find((svg) => svg.file === target.file);
        if (!found) return next();
        res.setHeader("Content-Type", "image/svg+xml");
        res.end(found.content);
      });
    },
    // publicディレクトリのコピーがbuildStartより前に走る構成でも
    // 成果物へ派生が入るよう、ビルド完了時にoutDirへも配置する。
    async closeBundle() {
      // Voidはclient（静的アセット）とworkerの2環境でビルドするため、
      // アセット側の環境にだけ配置する。outDirは環境ごとに異なる。
      const environment = (
        this as {
          environment?: {
            name?: string;
            config?: { root?: string; build?: { outDir?: string } };
          };
        }
      ).environment;
      if (environment?.name && environment.name !== "client") return;
      const targetDir = environment?.config?.build?.outDir
        ? resolve(
            environment.config.root ?? feRoot,
            environment.config.build.outDir,
          )
        : outDir;
      if (command !== "build") return;
      const { manifest, svgs } = await ensureGenerated();
      const webpFiles = Object.values(manifest)
        .flat()
        .map((variant) => variant.src.replace(/^\//, ""))
        .filter((file) => file.endsWith(".webp"));
      for (const file of webpFiles) {
        const destination = join(targetDir, file);
        await mkdir(dirname(destination), { recursive: true });
        await copyFile(join(publicDir, file), destination);
      }
      for (const svg of svgs) {
        const destination = join(targetDir, svg.file);
        await mkdir(dirname(destination), { recursive: true });
        await writeFile(destination, svg.content);
      }
    },
  };
}

// CLI: 対応表 src/data/image-variants.json を再生成する（PNG追加・差し替え時）。
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { manifest, svgs } = await generateAll(defaultPublicDir);
  for (const [src, variants] of Object.entries(manifest)) {
    const summary = variants
      .map((variant) => `${variant.width}px/${variant.bytes}B`)
      .join(", ");
    console.log(`${src.replace(/^\//, "")}: ${summary}`);
  }
  // bytesは生成時の確認用で、実行時には使わないためマニフェストへ含めない。
  const runtimeManifest = Object.fromEntries(
    Object.entries(manifest).map(([src, variants]) => [
      src,
      variants.map(({ src: variantSrc, width }) => ({
        src: variantSrc,
        width,
      })),
    ]),
  );
  await writeFile(
    manifestFile,
    `${JSON.stringify(runtimeManifest, null, 2)}\n`,
  );
  for (const svg of svgs)
    console.log(
      `${svg.file}: 最適化済みSVGはビルド時に生成（${Buffer.byteLength(svg.content)}B）`,
    );
  console.log(
    "対応表を更新しました。image-variants.json をコミットしてください。",
  );
}
