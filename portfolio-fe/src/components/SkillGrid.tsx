import { useEffect, useState } from "react";
import {
  getSkills,
  type PublicSkill,
  type SkillResource,
  skillResources,
} from "../lib/skills";

type SkillGroup = {
  resource: SkillResource;
  skills: PublicSkill[];
  error: boolean;
};

const iconBase = "https://to-you-design.vercel.app/images/skill/";
const localIcons = new Set(["front/void.svg", "other/codex.svg"]);

export default function SkillGrid() {
  const [groups, setGroups] = useState<SkillGroup[] | null>(null);
  const [busy, setBusy] = useState(true);
  const [attempt, setAttempt] = useState(0);
  const [openSkill, setOpenSkill] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    Promise.allSettled(
      skillResources.map((resource) => getSkills(resource, controller.signal)),
    ).then((results) => {
      if (controller.signal.aborted) return;
      setGroups(
        skillResources.map((resource, index) => ({
          resource,
          skills:
            results[index].status === "fulfilled" ? results[index].value : [],
          error: results[index].status === "rejected",
        })),
      );
      setBusy(false);
    });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div className="skill-groups" aria-busy={busy}>
      {busy && <p role="status">スキルを読み込み中…</p>}
      {(groups ?? []).map((group) => (
        <section className="skill-group" key={group.resource.path}>
          <h3>{group.resource.label}</h3>
          {group.error ? (
            <div className="content-state" role="alert">
              <p>読み込めませんでした。</p>
              <button
                className="button button-outline"
                type="button"
                onClick={() => setAttempt((value) => value + 1)}
              >
                再試行
              </button>
            </div>
          ) : group.skills.length === 0 ? (
            <p className="content-state">公開中のスキルはありません。</p>
          ) : (
            <div className="skill-grid">
              {group.skills.map((skill) => (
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
                      src={
                        localIcons.has(skill.icon)
                          ? `/images/skill/${skill.icon}`
                          : `${iconBase}${skill.icon}`
                      }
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
                    </span>
                    <span className="skill-expand-icon" aria-hidden="true">
                      {openSkill === skill.id ? "−" : "+"}
                    </span>
                  </button>
                  {openSkill === skill.id && (
                    <p className="skill-detail">{skill.description}</p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
