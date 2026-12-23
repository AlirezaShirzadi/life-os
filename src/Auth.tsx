import { useEffect, useState } from "react";
import { Layers, ArrowRight, Monitor, Cloud } from "lucide-react";
import { cloud } from "./storage";
import Workspace from "./Workspace";
export function Logo() {
  return (
    <strong className="logo">
      <Layers />
      LifeOS
    </strong>
  );
}
export default function Auth() {
  const [user, U] = useState(""),
    [device, D] = useState(false),
    [reset, R] = useState(false),
    [msg, M] = useState(""),
    [pending, P] = useState(false);
  useEffect(() => {
    const sub = cloud?.auth.onAuthStateChange((event, session) => {
      U(session?.user.id || "");
      if (event === "PASSWORD_RECOVERY") R(true);
      if (!session) R(false);
    });
    return () => sub?.data.subscription.unsubscribe();
  }, []);
  if (device || (user && !reset))
    return (
      <Workspace
        key={device ? "device" : user}
        device={device}
        exit={async () => {
          if (device) D(false);
          else {
            const result = await cloud!.auth.signOut({ scope: "local" });
            if (result.error) throw result.error;
          }
        }}
      />
    );
  return (
    <main className="welcome">
      <section>
        <Logo />
        <div>
          <small>PERSONAL WORKSPACE</small>
          <h1>
            {reset
              ? "New password"
              : cloud
                ? "Welcome back"
                : "Welcome to LifeOS"}
          </h1>
          <p>
            Plan your day, capture notes and keep your guides and commands close
            at hand.
          </p>
          {cloud ? (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget),
                  password = String(form.get("password")),
                  email = String(form.get("email")).trim();
                P(true);
                M("");
                try {
                  const recovery =
                    (e.nativeEvent as SubmitEvent).submitter?.id === "recover";
                  const result = reset
                    ? await cloud!.auth.updateUser({ password })
                    : recovery
                      ? await cloud!.auth.resetPasswordForEmail(email, {
                          redirectTo: location.origin + location.pathname,
                        })
                      : await cloud!.auth.signInWithPassword({
                          email,
                          password,
                        });
                  if (result.error) throw result.error;
                  if (recovery) M("Check your email for a recovery link.");
                  else R(false);
                } catch (err) {
                  M((err as Error).message);
                } finally {
                  P(false);
                }
              }}
            >
              {!reset && (
                <label>
                  Email
                  <input type="email" name="email" required />
                </label>
              )}
              <label>
                Password
                <input
                  type="password"
                  name="password"
                  autoComplete={reset ? "new-password" : "current-password"}
                  required={reset}
                />
              </label>
              <button className="primary" disabled={pending}>
                {reset ? "Update password" : "Sign in"}
                <ArrowRight />
              </button>
              {!reset && (
                <button id="recover" disabled={pending}>
                  Forgot password?
                </button>
              )}
              <p role="status">{msg}</p>
            </form>
          ) : (
            <div className="notice">
              <b>
                <Cloud />
                Cloud setup pending
              </b>
              <p>
                This workspace saves only in this browser. Clearing site data
                removes it. Export a backup in Settings.
              </p>
            </div>
          )}
          {!reset && (
            <button className={cloud ? "" : "primary"} onClick={() => D(true)}>
              <Monitor />
              Open device-only workspace
              <ArrowRight />
            </button>
          )}
        </div>
        <p>LifeOS &nbsp; / &nbsp; Personal edition</p>
      </section>
      <aside className="art">
        <span>01 &nbsp; / &nbsp; DAYBREAK</span>
      </aside>
    </main>
  );
}
