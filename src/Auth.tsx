import { useEffect, useState } from "react";
import {
  Eye,
  EyeOff,
  UserRound,
  KeyRound,
  MountainSnow,
  ArrowRight,
  LockKeyhole,
  Languages,
} from "lucide-react";
import { cloud } from "./storage";
import Workspace from "./Workspace";
import { useLocale } from "./locale";
export function Logo() {
  return (
    <strong className="logo" dir="ltr">
      <MountainSnow />
      LifeOS
    </strong>
  );
}
export default function Auth() {
  const { fa, t, L, C, cal } = useLocale();
  const [reveal, Reveal] = useState(false);
  const [clock, Clock] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => Clock(new Date()), 10000);
    return () => clearInterval(timer);
  }, []);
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
      <div className="scenery" aria-hidden="true" />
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
          <h1>{t("Welcome back")}</h1>
          <p>
            {fa
              ? "برای ادامه وارد فضای کار شخصی خود شوید."
              : "Sign in to your personal workspace."}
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
              <span className="field">
                <UserRound />
                <input
                  autoCapitalize="none"
                  autoComplete="username"
                  dir="ltr"
                  name="username"
                  required
                />
              </span>
            </label>
            <label htmlFor="pass">{t("Password")}</label>
            <div className="field">
              <KeyRound />
              <input
                id="pass"
                type={reveal ? "text" : "password"}
                dir="ltr"
                autoComplete="current-password"
                name="password"
                required
              />
              <button
                type="button"
                aria-label={t(reveal ? "Hide password" : "Show password")}
                onClick={() => Reveal(!reveal)}
              >
                {reveal ? <EyeOff /> : <Eye />}
              </button>
            </div>
            <button className="primary" disabled={busy || !cloud}>
              {t(busy ? "Signing in…" : "Sign in")}
              <ArrowRight />
            </button>
            {msg && <p role="alert">{t(msg)}</p>}
          </form>
        </div>
        <p className="flex gap-2 items-center">
          <LockKeyhole />
          {t("Owner access only")}
        </p>
      </section>
      <aside className="clock">
        <time dir="ltr">
          {clock.toLocaleTimeString(fa ? "fa-IR" : "en-GB", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: false,
          })}
        </time>
        <span>
          {clock.toLocaleDateString(fa ? "fa-IR" : "en-US", {
            calendar: cal,
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })}
        </span>
      </aside>
    </main>
  );
}
