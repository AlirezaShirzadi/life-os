import { useEffect, useState } from "react";
import { Layers, ArrowRight, LockKeyhole, Languages } from "lucide-react";
import { cloud } from "./storage";
import Workspace from "./Workspace";
import { useLocale } from "./locale";
export function Logo() {
  return (
    <strong className="logo" dir="ltr">
      <Layers />
      LifeOS
    </strong>
  );
}
export default function Auth() {
  const { fa, t, L, C } = useLocale();
  const [owner, O] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    if (!cloud) return;
    let generation = 0;
    const sub = cloud.auth.onAuthStateChange((_event, session) => {
      const seq = ++generation;
      if (!session) {
        O("");
        return;
      }
      setTimeout(async () => {
        if (seq !== generation) return;
        const { data, error } = await cloud!
          .from("life_owner")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (seq !== generation) return;
        if (data?.user_id === session.user.id) {
          O(session.user.id);
          M("");
        } else {
          O("");
          M(
            error
              ? "Cannot reach the server."
              : "Incorrect username or password.",
          );
        }
        B(false);
      }, 0);
    });
    return () => {
      generation++;
      sub.data.subscription.unsubscribe();
    };
  }, []);
  if (owner)
    return (
      <Workspace
        key={owner}
        device={false}
        exit={async () => {
          const result = await cloud!.auth.signOut({ scope: "local" });
          if (result.error) throw result.error;
          O("");
        }}
      />
    );
  return (
    <main className="welcome">
      <section>
        <header className="justify-between">
          <Logo />
          <button
            onClick={() => {
              L(fa ? "en" : "fa");
              C(fa ? "gregory" : "persian");
            }}
          >
            <Languages />
            {fa ? "English" : "فارسی"}
          </button>
        </header>
        <div>
          <small>{t("Personal workspace")}</small>
          <h1>{t("Welcome back")}</h1>
          <p>
            {fa
              ? "برای دسترسی به برنامه‌ها، یادداشت‌ها و دانشنامه وارد شوید."
              : "Sign in to access your planner, notes and knowledge base."}
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              B(true);
              M("");
              const f = new FormData(e.currentTarget),
                username = String(f.get("username")).trim().toLowerCase();
              if (!cloud || !/^[a-z0-9_]+$/.test(username)) {
                M("Incorrect username or password.");
                B(false);
                return;
              }
              try {
                const { error } = await cloud.auth.signInWithPassword({
                  email: username + "@lifeos.example.com",
                  password: String(f.get("password")),
                });
                if (error) {
                  M(
                    error.status === 400
                      ? "Incorrect username or password."
                      : "Cannot reach the server.",
                  );
                  B(false);
                }
              } catch {
                M("Cannot reach the server.");
                B(false);
              }
            }}
          >
            <label>
              {t("Username")}
              <input
                autoCapitalize="none"
                autoComplete="username"
                dir="ltr"
                name="username"
                required
              />
            </label>
            <label>
              {t("Password")}
              <input
                type="password"
                dir="ltr"
                autoComplete="current-password"
                name="password"
                required
              />
            </label>
            <button className="primary" disabled={busy || !cloud}>
              {t(busy ? "Signing in…" : "Sign in")}
              <ArrowRight />
            </button>
            <p role="alert">{t(msg)}</p>
          </form>
        </div>
        <p className="flex gap-2 items-center">
          <LockKeyhole />
          {t("Owner access only")}
        </p>
      </section>
      <aside className="art">
        <span>{fa ? "۰۱ / سپیده‌دم" : "01 / DAYBREAK"}</span>
      </aside>
    </main>
  );
}
