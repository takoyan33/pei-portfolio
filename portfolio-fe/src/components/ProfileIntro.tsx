// 名前とプロフィール本文の表示。variantでトップ用（趣味等を1行）と
// プロフィールページ用（定義リスト）を使い分ける。本文は空行で段落分割する。
import type { PublicProfile } from "../lib/public-profile";

export default function ProfileIntro({
  variant,
  profile,
}: {
  variant: "home" | "about";
  profile: PublicProfile | undefined;
}) {
  return (
    <div>
      <h2>阿部 舜平</h2>
      {!profile && <p className="content-state">プロフィールは準備中です。</p>}
      {profile && (
        <>
          {profile.content
            .split(/\n{2,}/)
            .filter(Boolean)
            .map((paragraph, index) => (
              <p className="plain-content" key={`${index}-${paragraph}`}>
                {paragraph}
              </p>
            ))}
          {variant === "home" ? (
            (profile.hobbies.length > 0 ||
              profile.favoriteFoods.length > 0) && (
              <p className="muted">
                {[
                  profile.hobbies.length > 0
                    ? `趣味： ${profile.hobbies.join("、")}`
                    : "",
                  profile.favoriteFoods.length > 0
                    ? `好きな食べ物： ${profile.favoriteFoods.join("、")}`
                    : "",
                ]
                  .filter(Boolean)
                  .join(" / ")}
              </p>
            )
          ) : (
            <dl className="profile-facts">
              {profile.favoriteFoods.length > 0 && (
                <div>
                  <dt>好きな食べ物</dt>
                  <dd>{profile.favoriteFoods.join("、")}</dd>
                </div>
              )}
              {profile.hobbies.length > 0 && (
                <div>
                  <dt>趣味</dt>
                  <dd>{profile.hobbies.join("、")}</dd>
                </div>
              )}
            </dl>
          )}
        </>
      )}
    </div>
  );
}
