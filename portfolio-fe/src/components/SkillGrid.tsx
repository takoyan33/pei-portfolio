// スキル一覧。カテゴリ別にsortOrder順で並べ、カードをクリックすると説明が開く。
// 経験年数は説明文から分離して常時表示し、残りは展開時の詳細パネルに出す。
import { useState } from "react";
import {
  type PublicSkill,
  skillResources,
  splitSkillDescription,
} from "../lib/skills";

const iconBase = "/images/skill/";

export default function SkillGrid({ skills }: { skills: PublicSkill[] }) {
  const [openSkill, setOpenSkill] = useState<string | null>(null);
  const groups = skillResources.map((resource) => ({
    resource,
    skills: skills
      .filter((skill) => skill.category === resource.category)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  }));

  return (
    <div className="skill-groups">
      {groups.map((group) => (
        <section className="skill-group" key={group.resource.path}>
          <h3>{group.resource.label}</h3>
          {group.skills.length === 0 ? (
            <p className="content-state">公開中のスキルはありません。</p>
          ) : (
            <div className="skill-grid">
              {group.skills.map((skill) => {
                // description先頭の「経験年数：◯年」行を見出し側へ分離する。
                const { experience, detail } = splitSkillDescription(
                  skill.description,
                );
                return (
                  <article className="skill-card" key={skill.id}>
                    <button
                      className="skill-card-toggle"
                      type="button"
                      aria-expanded={openSkill === skill.id}
                      onClick={() =>
                        setOpenSkill(openSkill === skill.id ? null : skill.id)
                      }
                    >
                      <img
                        className="skill-icon"
                        src={`${iconBase}${skill.icon}`}
                        alt=""
                        width="40"
                        height="40"
                        loading="lazy"
                      />
                      <span>
                        <strong>{skill.name}</strong>
                        <span
                          className="skill-rating"
                          role="img"
                          aria-label={`${skill.rating} / 4`}
                        >
                          {"★".repeat(skill.rating)}
                          <span>{"★".repeat(4 - skill.rating)}</span>
                        </span>
                        {experience && (
                          <span className="skill-experience">
                            経験年数：{experience}
                          </span>
                        )}
                      </span>
                      <span className="skill-expand-icon" aria-hidden="true">
                        {openSkill === skill.id ? "−" : "+"}
                      </span>
                    </button>
                    <div
                      className="skill-detail-panel"
                      aria-hidden={openSkill !== skill.id}
                    >
                      <div className="skill-detail-clip">
                        {(skill.workExperience || skill.personalExperience) && (
                          <span className="skill-experience-labels">
                            {skill.workExperience && (
                              <span className="skill-experience-label skill-experience-label-work">
                                実務経験有
                              </span>
                            )}
                            {skill.personalExperience && (
                              <span className="skill-experience-label skill-experience-label-personal">
                                個人開発経験有
                              </span>
                            )}
                          </span>
                        )}
                        <p className="skill-detail">{detail}</p>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
