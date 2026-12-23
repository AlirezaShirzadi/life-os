import { useLocale } from "./locale";
import { DatePicker } from "./Calendar";
import * as Dialog from "@radix-ui/react-dialog";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { useLayoutEffect, useState, type ReactNode } from "react";
import { Copy, X, Star, Trash2 } from "lucide-react";
import { repeats, type Item } from "./model";
export const templates = [
  "How to Tunnel My VPN",
  "Configuring a Proxy for One Terminal",
  "Deploying a Frontend Application",
  "Git Troubleshooting",
];
export function CopyText({ value }: { value: string }) {
  const { t } = useLocale();
  const [msg, M] = useState("Copy");
  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          M("Copied");
        } catch {
          M("Select and copy manually");
        }
        setTimeout(() => M("Copy"), 2200);
      }}
    >
      <Copy />
      {t(msg)}
    </button>
  );
}
function Code({ children }: { children: ReactNode }) {
  return (
    <pre dir="ltr">
      <CopyText value={String(children).trimEnd()} />
      <code>{children}</code>
    </pre>
  );
}
export function Editor({
  initial,
  save,
  close,
  error,
  busy,
}: {
  initial: Item;
  save: (i: Item) => void;
  close: () => void;
  error: string;
  busy: boolean;
}) {
  const { t, fa } = useLocale();
  const [item, I] = useState(initial),
    [preview, P] = useState(!!initial.version && initial.kind !== "Task");
  const patch = (p: Partial<Item>) => I({ ...item, ...p });
  const task = item.kind === "Task",
    command = item.kind === "Command";
  const cancel = () => {
    if (!busy && (initial === item || confirm(t("Discard unsaved edits?"))))
      close();
  };
  // Focus may still be moving out of the search portal on the first keystroke.
  useLayoutEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.isComposing || e.repeat) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        e.preventDefault();
        cancel();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (!busy && item.title.trim() && item.day) save(item);
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });
  return (
    <Dialog.Root open onOpenChange={cancel}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="editor"
          aria-describedby={undefined}
          onOpenAutoFocus={(e) => {
            const input =
              e.currentTarget instanceof HTMLElement
                ? e.currentTarget.querySelector("input")
                : null;
            if (input) {
              e.preventDefault();
              input.focus();
            }
          }}
        >
          <header>
            <Dialog.Title>
              {initial.version
                ? t(item.kind)
                : fa
                  ? t(item.kind) + " جدید"
                  : "New " + item.kind.toLowerCase()}
            </Dialog.Title>
            <button
              aria-label={t("Favorite")}
              aria-pressed={item.favorite}
              onClick={() => patch({ favorite: !item.favorite })}
            >
              <Star fill={item.favorite ? "#ffbf57" : "none"} />
            </button>
            <button aria-label={t("Close")} onClick={cancel}>
              <X />
            </button>
          </header>
          {preview ? (
            <article dir="auto">
              <h2>{item.title}</h2>
              <p>{item.category}</p>
              {command ? (
                <Code>{item.body}</Code>
              ) : (
                <Markdown
                  remarkPlugins={[gfm]}
                  components={{
                    img: () => null,
                    pre: ({ children }) => <>{children}</>,
                    code: ({ children, className }) =>
                      className || String(children).includes("\n") ? (
                        <Code>{children}</Code>
                      ) : (
                        <code>{children}</code>
                      ),
                  }}
                >
                  {item.body}
                </Markdown>
              )}
            </article>
          ) : (
            <>
              {item.kind === "Article" && !item.title && !item.body && (
                <select
                  aria-label={t("Template")}
                  value=""
                  onChange={(e) =>
                    patch({
                      title: e.target.value,
                      body: fa
                        ? "## پیش‌نیازها\n[ابزارها و دسترسی‌ها]\n\n## مراحل\n1. [گام اول]\n2. [گام بعدی]\n\n## بررسی نتیجه\n[نتیجه مورد انتظار]\n\n## عیب‌یابی\n[راهکارها]"
                        : "## Prerequisites\n[Tools and access]\n\n## Steps\n1. [First action]\n2. [Next action]\n\n## Verify\n[Expected result]\n\n## Troubleshooting\n[Recovery steps]",
                    })
                  }
                >
                  <option disabled value="">
                    {t("Start with a template…")}
                  </option>
                  {templates.map((name) => (
                    <option key={name}>{t(name)}</option>
                  ))}
                </select>
              )}
              <label>
                {t("Title")}
                <input
                  dir="auto"
                  maxLength={200}
                  value={item.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              {task && (
                <div className="flex flex-wrap gap-3">
                  <DatePicker day={item.day} choose={(day) => patch({ day })} />
                  {["Monthly", "Yearly"].includes(item.cadence) && (
                    <label>
                      {t("Calendar")}
                      <select
                        value={item.calendar}
                        onChange={(e) =>
                          patch({
                            calendar: e.target.value as Item["calendar"],
                          })
                        }
                      >
                        <option value="persian">{t("Jalali")}</option>
                        <option value="gregory">{t("Gregorian")}</option>
                      </select>
                    </label>
                  )}
                  {(["cadence", "priority"] as const).map((k) => (
                    <label key={k}>
                      {t(k === "cadence" ? "Repeat" : "Priority")}
                      <select
                        value={item[k]}
                        onChange={(e) => patch({ [k]: e.target.value })}
                      >
                        {(k === "cadence"
                          ? repeats
                          : ["Urgent", "High", "Normal", "Low"]
                        ).map((r) => (
                          <option key={r} value={r}>
                            {t(r)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              {task && initial.cadence !== "Once" && (
                <p>
                  {fa
                    ? "تغییرات روی همه تکرارها اعمال می‌شود. سابقه انجام هر روز حفظ می‌شود."
                    : "Changes apply to the entire series. Completion history is kept by date."}
                </p>
              )}
              <label>
                {t(command ? "Shell / category" : "Category")}
                <input
                  dir="auto"
                  value={item.category}
                  onChange={(e) => patch({ category: e.target.value })}
                />
              </label>
              <label>
                {t(command ? "Command" : task ? "Details" : "Markdown")}
                <textarea
                  dir={command ? "ltr" : "auto"}
                  rows={task ? 3 : 9}
                  value={item.body}
                  onChange={(e) => patch({ body: e.target.value })}
                />
              </label>
            </>
          )}
          {error && <p role="alert">{error}</p>}
          <footer>
            {initial.version > 0 && (
              <button
                disabled={busy}
                onClick={() => {
                  if (
                    confirm(
                      t("Move this item and any recurring series to Trash?"),
                    )
                  )
                    save({ ...initial, removed: true });
                }}
              >
                <Trash2 />
                {t("Trash")}
              </button>
            )}
            <div className="grow" />
            {!task && (
              <button onClick={() => P(!preview)}>
                {t(preview ? "Edit" : "Preview")}
              </button>
            )}
            <button
              aria-keyshortcuts="Control+S Meta+S"
              title="Ctrl / ⌘ + S"
              className="primary"
              disabled={busy || !item.title.trim() || !item.day}
              onClick={() => save(item)}
            >
              {t(busy ? "Saving…" : "Save")}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
