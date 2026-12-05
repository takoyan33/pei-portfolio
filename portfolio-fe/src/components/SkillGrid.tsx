type Skill = {
  name: string;
  icon: string;
  rating: number;
};

type SkillGroup = {
  label: string;
  skills: Skill[];
};

const skillGroups: SkillGroup[] = [
  {
    label: "Frontend",
    skills: [
      { name: "HTML", icon: "front/html5.svg", rating: 4 },
      { name: "CSS(SCSS)", icon: "front/css3.svg", rating: 4 },
      { name: "JavaScript", icon: "front/javascript.svg", rating: 3 },
      { name: "TypeScript", icon: "front/typescript.svg", rating: 4 },
      { name: "React/Next.js", icon: "front/react.svg", rating: 4 },
      { name: "Vue.js/Nuxt.js", icon: "front/vuejs.svg", rating: 2 },
      { name: "WordPress", icon: "front/wordpress.svg", rating: 3 },
    ],
  },
  {
    label: "Backend",
    skills: [
      { name: "Firebase", icon: "back/firebase.svg", rating: 4 },
      { name: "Ruby", icon: "back/ruby.svg", rating: 3 },
      { name: "PHP", icon: "back/php.svg", rating: 2 },
      { name: "Prisma", icon: "back/prisma.svg", rating: 3 },
      { name: "Hono", icon: "back/hono.svg", rating: 2 },
      { name: "Neon", icon: "back/neon.svg", rating: 3 },
    ],
  },
  {
    label: "Infra",
    skills: [
      { name: "AWS", icon: "infra/aws.svg", rating: 4 },
      { name: "Vercel", icon: "infra/vercel.svg", rating: 4 },
      { name: "Render", icon: "infra/server.svg", rating: 4 },
      { name: "Cloudflare", icon: "infra/cloudflare.svg", rating: 2 },
    ],
  },
  {
    label: "Other",
    skills: [
      { name: "Figma", icon: "other/figma.svg", rating: 3 },
      { name: "Github", icon: "other/github.svg", rating: 3 },
      { name: "Adobe", icon: "other/adobe.svg", rating: 3 },
      { name: "Bitbucket", icon: "other/bitbucket.svg", rating: 2 },
      { name: "Docker", icon: "other/docker.svg", rating: 2 },
      { name: "Cursor", icon: "other/cursor.svg", rating: 3 },
      { name: "Claude Code", icon: "other/claude.svg", rating: 2 },
    ],
  },
];

const iconBase = "https://to-you-design.vercel.app/images/skill/";

export default function SkillGrid() {
  const [openGroup, setOpenGroup] = useState(0);
  const [openSkill, setOpenSkill] = useState<string | null>(null);

  return (
    <div className="skill-groups">
      {skillGroups.map((group, index) => {
        const isOpen = openGroup === index;
        const panelId = `skill-panel-${group.label.toLowerCase()}`;
        return (
          <section className="skill-group" key={group.label}>
            <h3>
              <button
                className="skill-group-toggle"
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenGroup(isOpen ? -1 : index)}
              >
                <span>{group.label}</span>
                <span className="skill-chevron" aria-hidden="true">
                  {isOpen ? "−" : "+"}
                </span>
              </button>
            </h3>
            <div className="skill-panel" id={panelId} hidden={!isOpen}>
              <div className="skill-grid">
                {group.skills.map((skill) => (
                  <article className="skill-card" key={skill.name}>
                    <button
                      className="skill-card-toggle"
                      type="button"
                      aria-expanded={openSkill === skill.name}
                      onClick={() =>
                        setOpenSkill(
                          openSkill === skill.name ? null : skill.name,
                        )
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
                      </span>
                    </button>
                    {openSkill === skill.name && (
                      <p className="skill-detail">
                        {skill.name} / 評価 {skill.rating} / 4
                      </p>
                    )}
                  </article>
                ))}
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}

import { useState } from "react";
