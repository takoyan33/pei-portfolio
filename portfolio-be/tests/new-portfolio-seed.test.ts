import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";

describe("制作実績「新ポートフォリオサイト」の初期データ", () => {
  it("0023適用後の本文とサムネイルが公開内容と一致する", () => {
    const db = new DatabaseSync(":memory:");
    try {
      for (const name of [
        "0002_portfolios.sql",
        "0018_add_new_portfolio_site.sql",
        "0020_update_new_portfolio_site_body.sql",
        "0022_update_new_portfolio_site_result.sql",
        "0023_add_new_portfolio_advantages.sql",
      ]) {
        db.exec(
          readFileSync(
            new URL(`../migrations/${name}`, import.meta.url),
            "utf8",
          ),
        );
      }
      const row = db
        .prepare("SELECT body, thumbnail FROM portfolios WHERE id = '9'")
        .get() as { body: string; thumbnail: string };
      expect(row.body).toContain("問い合わせのボット対策にTurnstile");
      expect(row.body).toContain("運用ドキュメント整備と脆弱性対応");
      expect(row.body).toContain("公開GatewayにはDB Bindingを持たせず");
      expect(row.body).toContain("スキル27件");
      expect(row.body).toContain("トップページのLCPはPCで30.8%、SPで58.9%改善");
      expect(row.body).toContain("転送量も38.6%削減");
      expect(row.body).not.toContain("24件");
      expect(row.body).toContain("### 旧ポートフォリオとの比較");
      expect(row.body).toContain("LCPがPCで30.8%、SPで58.9%速くなり");
      expect(row.body).toContain("転送量も38.6%少なくなりました");
      expect(row.body).toContain("タップ領域44px化");
      expect(JSON.parse(row.thumbnail)).toEqual({
        src: "/images/portfolio/new-portfolio.svg",
        alt: "新ポートフォリオサイトのトップページ",
        width: 1920,
        height: 1038,
      });
    } finally {
      db.close();
    }
  });
});
