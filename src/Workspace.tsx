import { Launcher, tools, normalize } from "./Launcher";
import { useLocale, type Lang, type Cal } from "./locale";
import { Calendar } from "./Calendar";
import { useEffect, useMemo, useState } from "react";
import {
  CloudCheck,
  CloudOff,
  LoaderCircle,
  ArrowUp,
  Ellipsis,
  CircleCheck,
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
  const [launcher, Launch] = useState(false),
    [quick, Quick] = useState(""),
    [filter, Filter] = useState("All");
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
      if (edit || busy || quick.trim()) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [edit, busy, quick]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        (e.metaKey || e.ctrlKey) &&
        e.key.toLowerCase() === "k" &&
        !edit &&
        data &&
        !busy
      ) {
        e.preventDefault();
        Launch(!launcher);
      }
      if (e.key === "Escape" && menu) MenuSet(false);
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [launcher, menu, edit, data, busy]);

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
  useEffect(() => Filter("All"), [selected, page]);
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
    ShowMonth(false);
    window.scrollTo(0, 0);
    PageSet(p);
    SearchSet("");
    MenuSet(false);
    Day("");
  };
  const open = (i: Item) => {
    ErrorSet("");
    Launch(false);
    MenuSet(false);
    Edit(i);
  };
  if (!data)
    return (
      <main>
        <div className="loading">
          <Logo />
          {!status && <LoaderCircle className="spin" />}
          {status || t("Opening workspace…")}
          {status && <button onClick={exit}>{t("Exit")}</button>}
        </div>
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
      normalize(
        [i.title, i.body, i.category, i.priority, t(i.priority)].join(" "),
      ).includes(normalize(search)),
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
    const Icon = i.kind === "Settings" ? Settings : tools[i.kind];
    return (
      <div className="row" key={i.id}>
        {!date && (
          <span className={"badge " + i.kind}>
            <Icon />
          </span>
        )}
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
              i.kind === "Task" && (!daily || date !== selected)
                ? dateLabel(i.day)
                : "",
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
          <small className={"priority " + i.priority}>{t(i.priority)}</small>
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
  function panel(
    title: Page,
    items: Item[],
    k: Exclude<Kind, "Settings">,
    dated = false,
  ) {
    const Icon = tools[k];
    const visible = dated
      ? items
          .filter(
            (i) => filter === "All" || done(i) === (filter === "Completed"),
          )
          .sort((a, b) => Number(done(a)) - Number(done(b)))
      : items;
    const hints = {
      Note: fa ? "یک ایده بنویسید" : "Capture an idea",
      Article: fa ? "اولین راهنما را بنویسید" : "Write your first guide",
      Command: fa ? "یک دستور ذخیره کنید" : "Save a command",
      Task: t("New task"),
    };
    const create = () => open({ ...blank(k, selected), calendar: cal });
    return (
      <section key={title} className={"card module " + k}>
        <header>
          <span className={"badge " + k}>
            <Icon />
          </span>
          <h2>{t(title)}</h2>
          {items.length > 0 && !dated && (
            <button className="all" onClick={() => go(title)}>
              {t("View all")}
            </button>
          )}
          <button
            className={dated ? "primary" : "plus"}
            aria-label={t("Add") + " " + t(k)}
            onClick={create}
          >
            <Plus />
            {dated && t("New task")}
          </button>
        </header>
        {dated && (
          <>
            <form
              className="quick"
              onSubmit={(e) => {
                e.preventDefault();
                if (quick.trim() && !busy)
                  run(async () => {
                    await store.save({
                      ...blank("Task", selected),
                      calendar: cal,
                      title: quick.trim(),
                    });
                    Quick("");
                    Filter("All");
                  });
              }}
            >
              <Plus />
              <input
                dir="auto"
                maxLength={200}
                aria-label={t("Quick task")}
                disabled={busy}
                value={quick}
                onChange={(e) => Quick(e.target.value)}
                placeholder={
                  fa
                    ? "عنوان کار را وارد کنید…"
                    : "Type a task and press Enter…"
                }
              />
              <button
                className={quick.trim() ? "primary" : ""}
                disabled={busy || !quick.trim()}
                aria-label={t("Quick add")}
              >
                <ArrowUp />
              </button>
            </form>
            {items.length > 0 && (
              <div className="filters">
                {["All", "Remaining", "Completed"].map((f, j) => (
                  <button
                    key={f}
                    aria-pressed={filter === f}
                    onClick={() => Filter(f)}
                  >
                    {t(f)}{" "}
                    <span>
                      {num([items.length, items.length - count, count][j])}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {visible.length ? (
          visible.map((i) => row(i, dated ? selected : undefined))
        ) : dated ? (
          <div className="quiet">
            <CircleCheck />
            {items.length
              ? t(filter === "Remaining" ? "All done" : "No completed tasks")
              : fa
                ? "برای این روز کاری ثبت نشده است."
                : "No tasks scheduled for this day."}
          </div>
        ) : (
          <button className="empty" onClick={create}>
            {hints[k]}
            <ArrowUpRight />
          </button>
        )}
      </section>
    );
  }
  const percentage = scheduled.length
    ? Math.round((count / scheduled.length) * 100)
    : 0;
  return (
    <div className={"shell " + (menu ? "toggle" : "")}>
      {menu && (
        <button
          className="scrim"
          aria-label={t("Close")}
          onClick={() => MenuSet(false)}
        />
      )}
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
                aria-current={p === page ? "page" : undefined}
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
          disabled={busy}
          onClick={() => {
            if (!quick.trim() || confirm(t("Discard unsaved edits?")))
              exit().catch((e) => ErrorSet(e.message));
          }}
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
          <button
            className="lookup"
            aria-label={t("Search workspace")}
            onClick={() => {
              MenuSet(false);
              Launch(true);
            }}
          >
            <Search />
            <span>{t("Search workspace")}</span>
            <kbd dir="ltr">Ctrl K</kbd>
          </button>
          <small className="sync" role="status">
            {busy ? (
              <LoaderCircle className="spin" />
            ) : !online || status ? (
              <CloudOff />
            ) : (
              <CloudCheck />
            )}
            <span>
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
            </span>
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
                <div>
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
                    {t(
                      selected !== now ? "Day plan" : dash ? "My day" : "Today",
                    )}
                  </h1>
                  <p>
                    {fa
                      ? num(count) +
                        " از " +
                        num(scheduled.length) +
                        " کار انجام شده"
                      : count + " of " + scheduled.length + " tasks complete"}
                  </p>
                </div>
                <div className="completion" aria-hidden="true">
                  <svg viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="44" />
                    <circle
                      pathLength="100"
                      strokeDasharray={percentage + " 100"}
                      cx="50"
                      cy="50"
                      r="44"
                    />
                  </svg>
                  <strong>
                    {num(percentage)}
                    {fa ? "٪" : "%"}
                  </strong>
                </div>
              </div>
              <button
                className="monthButton"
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
                    aria-pressed={d === selected}
                    className={
                      (d === selected ? "chosen " : "") +
                      (tasks.some((i) => occurs(i, d)) ? "marked" : "")
                    }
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
              <div className={dash ? "board" : "focusBoard"}>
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
                          p as Page,
                          live.filter((i) => i.kind === k).slice(0, 4),
                          k as Exclude<Kind, "Settings">,
                        ),
                      )}
                </div>
              </div>
            </>
          ) : page === "Settings" ? (
            <section className="card prefs">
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
            <section className="card collection">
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
      <nav className="dock">
        {(["Dashboard", "Today", "Tasks", "Quick notes"] as Page[]).map((p) => {
          const Icon = nav[p];
          return (
            <button
              key={p}
              className={p === page ? "active" : ""}
              onClick={() => go(p)}
            >
              <Icon />
              {fa && p === "Quick notes" ? "یادداشت‌ها" : t(p)}
            </button>
          );
        })}
        <button onClick={() => MenuSet(!menu)} aria-expanded={menu}>
          <Ellipsis />
          {t("More")}
        </button>
      </nav>
      {launcher && (
        <Launcher
          items={live}
          open={open}
          close={() => Launch(false)}
          create={(k) => open({ ...blank(k, selected), calendar: cal })}
        />
      )}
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
