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
