import { describe, expect, it } from "vitest";
import { zennFreshness } from "../scripts/zenn-freshness.mjs";

const now = new Date("2026-12-28T00:00:00.000Z");
const daysAgo = (days) =>
  new Date(now.getTime() - days * 24 * 60 * 60 * 1000).toISOString();

describe("Zenn同期データの鮮度判定", () => {
  it("14日以内はfresh、15〜45日はstale（警告）、46日以上はexpired（失敗）", () => {
    expect(zennFreshness(daysAgo(0), now)).toEqual({
      status: "fresh",
      ageDays: 0,
    });
    expect(zennFreshness(daysAgo(14), now).status).toBe("fresh");
    expect(zennFreshness(daysAgo(15), now).status).toBe("stale");
    expect(zennFreshness(daysAgo(45), now).status).toBe("stale");
    expect(zennFreshness(daysAgo(46), now).status).toBe("expired");
  });
  it("日時が欠けている・不正な場合はinvalidになる", () => {
    expect(zennFreshness(undefined, now).status).toBe("invalid");
    expect(zennFreshness("not-a-date", now).status).toBe("invalid");
  });
});
