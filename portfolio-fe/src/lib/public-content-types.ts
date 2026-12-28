// virtual:public-content（ビルド時に焼き込む公開データ）の型定義。
// 実際の生成は scripts/work-content-plugin.ts が行う。
import type { Portfolio } from "./content";
import type { License, TimelineItem } from "./profile";
import type { PublicProfile } from "./public-profile";
import type { PublicSkill } from "./skills";

export type PublicContent = {
  profiles: { items: PublicProfile[] };
  skills: { items: PublicSkill[] };
  histories: { items: TimelineItem[] };
  jobs: { items: TimelineItem[] };
  licenses: { items: License[] };
  portfolios: { items: Portfolio[] };
};
