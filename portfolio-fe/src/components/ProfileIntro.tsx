import { useEffect, useState } from "react";
import { getPublicProfile, type PublicProfile } from "../lib/public-profile";
import { LoadError } from "./ContentState";

export default function ProfileIntro({
  variant,
}: {
  variant: "home" | "about";
}) {
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setBusy(true);
    setError(false);
    getPublicProfile(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setProfile(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setBusy(false);
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <div aria-busy={busy}>
      {variant === "home" ? <h3>Pei</h3> : <h2>Pei（阿部 舜平）</h2>}
      {busy && <p role="status">プロフィールを読み込み中…</p>}
      {error && <LoadError retry={() => setAttempt((n) => n + 1)} />}
      {!busy && !error && !profile && (
        <p className="content-state">プロフィールは準備中です。</p>
      )}
      {profile && !error && !busy && (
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
                    ? `趣味: ${profile.hobbies.join("、")}`
                    : "",
                  profile.favoriteFoods.length > 0
                    ? `好きな食べ物: ${profile.favoriteFoods.join("、")}`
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
