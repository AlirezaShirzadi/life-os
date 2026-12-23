import { useLocale, type Lang, type Cal } from "./locale";
import { Calendar } from "./Calendar";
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
export default function Workspace({
  device,
  exit,
}: {
  device: boolean;
  exit: () => Promise<void>;
}) {
  const {
    fa,
    lang,
    cal,
    t,
    fmt: dateLabel,
    n: num,
    jalali,
    L,
    C,
  } = useLocale();
  const [showMonth, ShowMonth] = useState(false);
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
  useEffect(() => {
    if (prefs) {
      L(prefs.language ?? "en");
      C(prefs.calendar ?? "gregory");
    }
  }, [prefs?.language, prefs?.calendar, L, C]);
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
        {status || t("Opening workspace…")}
        <button onClick={exit}>{t("Exit")}</button>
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
  const settings = {
    ...(prefs || {
      ...blank("Settings", now),
      title: "Preferences",
      body: theme,
      category: zone,
    }),
    language: lang,
    calendar: cal,
  };
  function row(i: Item, date?: string) {
    const checked = date && done(i, date);
    return (
      <div className="row" key={i.id}>
        {date && (
          <button
            disabled={busy}
            className={"check " + (checked ? "checked" : "")}
            aria-label={t("Complete") + " " + i.title}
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
              i.kind === "Task" && !daily ? dateLabel(i.day) : "",
              i.removed ? t(i.kind) : "",
              i.cadence !== "Once" ? t(i.cadence) : "",
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
        </button>
        {i.favorite && <Star fill="#ffbf57" />}
        {i.cadence !== "Once" && <Repeat />}
        {i.priority !== "Normal" && (
          <small className="priority">{t(i.priority)}</small>
        )}
        {i.removed ? (
          <button
            disabled={busy}
            onClick={() => save({ ...i, removed: false })}
          >
            <RotateCcw />
            {t("Restore")}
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
          <h2>{t(title)}</h2>
          <button
            aria-label={t("Add") + " " + t(k)}
            onClick={() => open({ ...blank(k, selected), calendar: cal })}
          >
            <Plus />
          </button>
        </header>
        {items.length ? (
          items.map((i) => row(i, dated ? selected : undefined))
        ) : (
          <button
            className="empty"
            onClick={() => open({ ...blank(k, selected), calendar: cal })}
          >
            <Plus />
            {fa
              ? "افزودن " + t(k)
              : "Add " + (k === "Article" ? "an" : "a") + " " + k.toLowerCase()}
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
                  {t(n === 0 ? "PLAN" : n === 3 ? "LIBRARY" : "WORKSPACE")}
                </small>
              )}
              <button
                aria-label={t(p)}
                className={page === p ? "active" : ""}
                onClick={() => go(p)}
              >
                <Icon />
                <span>{t(p)}</span>
              </button>
            </div>
          );
        })}
        <button
          className="mt-auto"
          onClick={() => exit().catch((e) => ErrorSet(e.message))}
        >
          <LogOut />
          <span>{t("Sign out")}</span>
        </button>
      </aside>
      <div className="content">
        <header className="bar">
          <button
            aria-label={t("Toggle navigation")}
            onClick={() => MenuSet(!menu)}
          >
            <Menu />
          </button>
          <b>{t(page)}</b>
          <small>
            {t(
              device
                ? "Device only"
                : !online
                  ? "Offline"
                  : busy
                    ? "Saving…"
                    : status
                      ? "Sync failed"
                      : "Cloud connected",
            )}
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
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </small>
                <h1>
                  {t(dash ? "My day" : selected === now ? "Today" : "Day plan")}
                </h1>
                <p>
                  {fa
                    ? num(count) +
                      " از " +
                      num(scheduled.length) +
                      " کار انجام شده"
                    : count + " of " + scheduled.length + " tasks complete"}
                </p>
                <progress value={count} max={scheduled.length || 1} />
              </div>
              <button
                className="mt-3"
                aria-expanded={showMonth}
                onClick={() => ShowMonth(!showMonth)}
              >
                <CalendarDays />
                {t("Calendar")} ·{" "}
                {dateLabel(selected, { month: "long", year: "numeric" })}
              </button>
              {showMonth && (
                <Calendar
                  key={selected + cal}
                  day={selected}
                  choose={Day}
                  marked={(d) => tasks.some((i) => occurs(i, d))}
                />
              )}
              <section className="week">
                <button
                  aria-label={t("Previous week")}
                  onClick={() => Day(shift(selected, -7))}
                >
                  <ChevronLeft />
                </button>
                {Array.from({ length: 7 }, (_, i) =>
                  shift(
                    selected,
                    i -
                      ((new Date(selected).getUTCDay() + (jalali ? 1 : 6)) % 7),
                  ),
                ).map((d) => (
                  <button
                    key={d}
                    className={d === selected ? "chosen" : ""}
                    aria-label={d}
                    onClick={() => Day(d)}
                  >
                    <small>{dateLabel(d, { weekday: "short" })}</small>
                    {dateLabel(d, { day: "numeric" })}
                  </button>
                ))}
                <button
                  aria-label={t("Next week")}
                  onClick={() => Day(shift(selected, 7))}
                >
                  <ChevronRight />
                </button>
              </section>
              {selected !== now && (
                <button onClick={() => Day("")}>{t("Back to today")}</button>
              )}
              <div className="board">
                <div>
                  {panel("Tasks", scheduled, "Task", true)}
                  {late.length > 0 && selected === now && (
                    <section className="card">
                      <h2>{t("Overdue")}</h2>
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
              <h2>{t("Preferences")}</h2>
              <label>
                {t("Language")}
                <select
                  disabled={busy}
                  value={lang}
                  onChange={(e) =>
                    save({ ...settings, language: e.target.value as Lang })
                  }
                >
                  <option value="fa">فارسی</option>
                  <option value="en">English</option>
                </select>
              </label>
              <label>
                {t("Calendar")}
                <select
                  disabled={busy}
                  value={cal}
                  onChange={(e) =>
                    save({ ...settings, calendar: e.target.value as Cal })
                  }
                >
                  <option value="persian">{t("Jalali")}</option>
                  <option value="gregory">{t("Gregorian")}</option>
                </select>
              </label>
              <label>
                {t("Appearance")}
                <select
                  value={theme}
                  disabled={busy}
                  onChange={(e) => save({ ...settings, body: e.target.value })}
                >
                  <option value="system">{t("system")}</option>
                  <option value="light">{t("light")}</option>
                  <option value="dark">{t("dark")}</option>
                </select>
              </label>
              <label>
                {t("Time zone")}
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
              <h2>{t("Storage")}</h2>
              <p>
                {fa
                  ? "همگام‌سازی با فضای ابری هر ۳۰ ثانیه و هنگام بازگشت به صفحه انجام می‌شود."
                  : device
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
                {t("Export private backup")}
              </button>
              {!data.items.length ? (
                <>
                  <button
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          fa
                            ? "اطلاعات قبلی این مرورگر به حساب ابری منتقل شود؟"
                            : "Copy previous LifeOS data from this browser to your cloud account?",
                        )
                      )
                        run(async () => {
                          const old = await storage(true).read();
                          if (!old.items.length)
                            throw Error(
                              fa
                                ? "اطلاعاتی یافت نشد."
                                : "No previous device data found.",
                            );
                          await store.restore(old);
                        });
                    }}
                  >
                    {t("Import previous device data")}
                  </button>
                  <label>
                    {t("Restore JSON into this empty workspace")}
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
                            fa
                              ? "نسخه پشتیبان در حساب ابری بازیابی شود؟"
                              : "Import this backup into " +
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
                </>
              ) : (
                <p>
                  {fa
                    ? num(data.items.length) +
                      " مورد ذخیره شده است. بازیابی تنها در فضای خالی امکان‌پذیر است."
                    : data.items.length +
                      " records. Restore is available only in an empty workspace."}
                </p>
              )}
            </section>
          ) : (
            <section className="card">
              <header>
                <h2>{t(page)}</h2>
                {page !== "Trash" && (
                  <button
                    className="primary"
                    onClick={() => open({ ...blank(kind, now), calendar: cal })}
                  >
                    <Plus />
                    {fa ? t(kind) + " جدید" : "New " + kind.toLowerCase()}
                  </button>
                )}
              </header>
              <label className="find">
                <Search />
                <input
                  placeholder={t("Search") + " " + t(page).toLowerCase()}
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
                <p>{t(search ? "No matches." : "Nothing here yet.")}</p>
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
