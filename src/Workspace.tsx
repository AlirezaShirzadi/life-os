import { useEffect, useMemo, useState } from "react";
import {
  LayoutDashboard,
  CalendarCheck,
  BookOpen,
  Terminal,
  StickyNote,
  Settings,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Menu,
  LogOut,
  Search,
  Check,
  Repeat,
  RotateCcw,
  Star,
  ArrowUpRight,
  CalendarDays,
  Sunrise,
} from "lucide-react";
import {
  blank,
  occurs,
  completed,
  shift,
  today,
  type Data,
  type Item,
  type Kind,
} from "./model";
import { storage } from "./storage";
import { Logo } from "./Auth";
import { Editor, CopyText } from "./Editor";
const nav = {
  Dashboard: LayoutDashboard,
  Today: CalendarCheck,
  Tasks: CalendarDays,
  "Knowledge base": BookOpen,
  Commands: Terminal,
  "Quick notes": StickyNote,
  Trash: Trash2,
  Settings,
};
type Page = keyof typeof nav;
const pages = Object.keys(nav) as Page[];
const library: Partial<Record<Page, Kind>> = {
  "Knowledge base": "Article",
  Commands: "Command",
  "Quick notes": "Note",
};
const zones = Intl.supportedValuesOf("timeZone");
const dateLabel = (d: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(d).toLocaleDateString("en-US", { ...opts, timeZone: "UTC" });
export default function Workspace({
  device,
  exit,
}: {
  device: boolean;
  exit: () => Promise<void>;
}) {
  const store = useMemo(() => storage(device), [device]);
  const [data, DataSet] = useState<Data>(),
    [page, PageSet] = useState<Page>("Dashboard"),
    [day, Day] = useState(""),
    [edit, Edit] = useState<Item>(),
    [busy, Busy] = useState(false),
    [error, ErrorSet] = useState(""),
    [search, SearchSet] = useState(""),
    [menu, MenuSet] = useState(false),
    [online, Online] = useState(navigator.onLine),
    [status, Status] = useState(""),
    [tick, Tick] = useState(0);
  useEffect(() => {
    let active = true,
      seq = 0;
    async function sync() {
      const n = ++seq;
      Online(navigator.onLine);
      Tick(Date.now());
      try {
        const d = await store.read();
        if (active && n === seq) {
          DataSet(d);
          Status("");
        }
      } catch (e) {
        if (active) Status((e as Error).message);
      }
    }
    sync();
    const timer = setInterval(sync, 30000);
    for (const name of ["focus", "online", "offline"])
      window.addEventListener(name, sync);
    return () => {
      active = false;
      clearInterval(timer);
      for (const name of ["focus", "online", "offline"])
        window.removeEventListener(name, sync);
    };
  }, [store, busy]);
  useEffect(() => {
    function warn(e: BeforeUnloadEvent) {
      if (edit || busy) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edit, busy]);
  const prefs = data?.items.find((i) => i.kind === "Settings");
  const zone =
    prefs?.category || Intl.DateTimeFormat().resolvedOptions().timeZone;
  const now = useMemo(() => today(zone), [zone, tick]),
    selected = day || now;
  const theme = prefs?.body || "system";
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    Busy(true);
    ErrorSet("");
    try {
      await action();
      Edit(undefined);
      DataSet(await store.read());
    } catch (e) {
      ErrorSet((e as Error).message);
    } finally {
      Busy(false);
    }
  }
  const save = (i: Item) => run(() => store.save(i));
  const go = (p: Page) => {
    PageSet(p);
    SearchSet("");
    MenuSet(false);
    Day("");
  };
  const open = (i: Item) => {
    ErrorSet("");
    Edit(i);
  };
  if (!data)
    return (
      <main>
        {status || "Opening workspace…"}
        <button onClick={exit}>Exit</button>
      </main>
    );
  const all = data.items
    .filter((i) => i.kind !== "Settings")
    .sort(
      (a, b) =>
        Number(b.favorite) - Number(a.favorite) ||
        b.updated_at.localeCompare(a.updated_at),
    );
  const live = all.filter((i) => !i.removed),
    tasks = live.filter((i) => i.kind === "Task");
  const done = (t: Item, d = selected) => completed(data.history, t, d);
  const scheduled = tasks.filter((i) => occurs(i, selected)),
    count = scheduled.filter((i) => done(i)).length;
  const late = tasks.filter(
    (t) => t.cadence === "Once" && t.day < now && !done(t, t.day),
  );
  const dash = page === "Dashboard",
    daily = dash || page === "Today",
    kind = library[page] || "Task";
  const list = all.filter(
    (i) =>
      i.removed === (page === "Trash") &&
      (page === "Trash" || i.kind === kind) &&
      [i.title, i.body, i.category, i.priority]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  const settings = prefs || {
    ...blank("Settings", now),
    title: "Preferences",
    body: theme,
    category: zone,
  };
  function row(i: Item, date?: string) {
    const checked = date && done(i, date);
    return (
      <div className="row" key={i.id}>
        {date && (
          <button
            disabled={busy}
            className={"check " + (checked ? "checked" : "")}
            aria-label={"Complete " + i.title}
            aria-pressed={!!checked}
            onClick={() => run(() => store.record(i.id, date, !checked))}
          >
            {checked && <Check />}
          </button>
        )}
        <button
          className="title"
          onClick={() => (i.removed ? save({ ...i, removed: false }) : open(i))}
          disabled={busy}
        >
          <span dir="auto" className={checked ? "line-through opacity-50" : ""}>
            {i.title}
          </span>
          <small>
            {[
              i.category,
              i.kind === "Task" && !daily ? i.day : "",
              i.removed ? i.kind : "",
              i.cadence !== "Once" ? i.cadence : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </button>
        {i.favorite && <Star fill="#ffbf57" />}
        {i.cadence !== "Once" && <Repeat />}
        {i.priority !== "Normal" && (
          <small className="priority">{i.priority}</small>
        )}
        {i.removed ? (
          <button
            disabled={busy}
            onClick={() => save({ ...i, removed: false })}
          >
            <RotateCcw />
            Restore
          </button>
        ) : i.kind === "Command" ? (
          <CopyText value={i.body} />
        ) : (
          !date && <ArrowUpRight />
        )}
      </div>
    );
  }
  function panel(title: string, items: Item[], k: Kind, dated = false) {
    return (
      <section className="card" key={title}>
        <header>
          <h2>{title}</h2>
          <button
            aria-label={"Add " + k}
            onClick={() => open(blank(k, selected))}
          >
            <Plus />
          </button>
        </header>
        {items.length ? (
          items.map((i) => row(i, dated ? selected : undefined))
        ) : (
          <button className="empty" onClick={() => open(blank(k, selected))}>
            <Plus />
            Add {k === "Article" ? "an" : "a"} {k.toLowerCase()}
          </button>
        )}
      </section>
    );
  }
  return (
    <div className={"shell " + (menu ? "toggle" : "")}>
      <aside className="rail">
        <Logo />
        {pages.map((p, n) => {
          const Icon = nav[p];
          return (
            <div key={p}>
              {[0, 3, 6].includes(n) && (
                <small>
                  {n === 0 ? "PLAN" : n === 3 ? "LIBRARY" : "WORKSPACE"}
                </small>
              )}
              <button
                aria-label={p}
                className={page === p ? "active" : ""}
                onClick={() => go(p)}
              >
                <Icon />
                <span>{p}</span>
              </button>
            </div>
          );
        })}
        <button
          className="mt-auto"
          onClick={() => exit().catch((e) => ErrorSet(e.message))}
        >
          <LogOut />
          <span>{device ? "Leave device mode" : "Sign out"}</span>
        </button>
      </aside>
      <div className="content">
        <header className="bar">
          <button aria-label="Toggle navigation" onClick={() => MenuSet(!menu)}>
            <Menu />
          </button>
          <b>{page}</b>
          <small>
            {device
              ? "Device only"
              : !online
                ? "Offline"
                : busy
                  ? "Saving…"
                  : status
                    ? "Sync failed"
                    : "Cloud connected"}
          </small>
        </header>
        <main
          onClick={() => {
            if (innerWidth < 760) MenuSet(false);
          }}
        >
          {(error || status) && <p role="alert">{error || status}</p>}
          {daily ? (
            <>
              <div className="banner art">
                <small>
                  <Sunrise />
                  {dateLabel(selected, {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </small>
                <h1>
                  {dash ? "My day" : selected === now ? "Today" : "Day plan"}
                </h1>
                <p>
                  {count} of {scheduled.length} tasks complete
                </p>
                <progress value={count} max={scheduled.length || 1} />
              </div>
              <section className="week">
                <button
                  aria-label="Previous week"
                  onClick={() => Day(shift(selected, -7))}
                >
                  <ChevronLeft />
                </button>
                {Array.from({ length: 7 }, (_, i) =>
                  shift(
                    selected,
                    i - ((new Date(selected).getUTCDay() + 6) % 7),
                  ),
                ).map((d) => (
                  <button
                    key={d}
                    className={d === selected ? "chosen" : ""}
                    aria-label={d}
                    onClick={() => Day(d)}
                  >
                    <small>{dateLabel(d, { weekday: "short" })}</small>
                    {Number(d.slice(8))}
                  </button>
                ))}
                <button
                  aria-label="Next week"
                  onClick={() => Day(shift(selected, 7))}
                >
                  <ChevronRight />
                </button>
              </section>
              {selected !== now && (
                <button onClick={() => Day("")}>Back to today</button>
              )}
              <div className="board">
                <div>
                  {panel("Tasks", scheduled, "Task", true)}
                  {late.length > 0 && selected === now && (
                    <section className="card">
                      <h2>Overdue</h2>
                      {late.map((i) => row(i, i.day))}
                    </section>
                  )}
                  {dash &&
                    panel(
                      "Quick notes",
                      live.filter((i) => i.kind === "Note").slice(0, 4),
                      "Note",
                    )}
                </div>
                <div>
                  {dash &&
                    Object.entries(library)
                      .slice(0, 2)
                      .map(([p, k]) =>
                        panel(
                          p,
                          live.filter((i) => i.kind === k).slice(0, 4),
                          k,
                        ),
                      )}
                </div>
              </div>
            </>
          ) : page === "Settings" ? (
            <section className="card">
              <h2>Preferences</h2>
              <label>
                Appearance
                <select
                  value={theme}
                  disabled={busy}
                  onChange={(e) => save({ ...settings, body: e.target.value })}
                >
                  <option>system</option>
                  <option>light</option>
                  <option>dark</option>
                </select>
              </label>
              <label>
                Time zone
                <select
                  value={zone}
                  disabled={busy}
                  onChange={(e) =>
                    save({ ...settings, category: e.target.value })
                  }
                >
                  {[...new Set([zone, "UTC", ...zones])].map((z) => (
                    <option key={z}>{z}</option>
                  ))}
                </select>
              </label>
              <h2>Storage</h2>
              <p>
                {device
                  ? "Only in this browser. Clearing site data deletes this workspace. Export regularly."
                  : "Supabase · Changes from other devices refresh on focus and every 30 seconds."}
              </p>
              <button
                className="primary"
                onClick={() => {
                  const a = document.createElement("a");
                  a.href = URL.createObjectURL(
                    new Blob([JSON.stringify(data)], {
                      type: "application/json",
                    }),
                  );
                  a.download = "life-os-" + now + ".json";
                  a.click();
                  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
                }}
              >
                Export private backup
              </button>
              {!data.items.length ? (
                <label>
                  Restore JSON into this empty workspace
                  <input
                    disabled={busy}
                    type="file"
                    accept=".json"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (
                        f &&
                        confirm(
                          "Import this backup into " +
                            (device
                              ? "this browser"
                              : "your Supabase account") +
                            "?",
                        )
                      )
                        run(async () =>
                          store.restore(JSON.parse(await f.text())),
                        );
                    }}
                  />
                </label>
              ) : (
                <p>
                  {data.items.length} records. To prevent overwrites, backup
                  imports are available only in an empty workspace.
                </p>
              )}
            </section>
          ) : (
            <section className="card">
              <header>
                <h2>{page}</h2>
                {page !== "Trash" && (
                  <button
                    className="primary"
                    onClick={() => open(blank(kind, now))}
                  >
                    <Plus />
                    New {kind.toLowerCase()}
                  </button>
                )}
              </header>
              <label className="find">
                <Search />
                <input
                  placeholder={"Search " + page.toLowerCase()}
                  value={search}
                  onChange={(e) => SearchSet(e.target.value)}
                />
              </label>
              {list.length ? (
                list.map((i) =>
                  row(
                    i,
                    i.kind === "Task" && !i.removed
                      ? i.cadence === "Once"
                        ? i.day
                        : occurs(i, now)
                          ? now
                          : undefined
                      : undefined,
                  ),
                )
              ) : (
                <p>{search ? "No matches." : "Nothing here yet."}</p>
              )}
            </section>
          )}
        </main>
      </div>
      {edit && (
        <Editor
          initial={edit}
          busy={busy}
          error={error}
          save={save}
          close={() => {
            Edit(undefined);
            ErrorSet("");
          }}
        />
      )}
    </div>
  );
}
