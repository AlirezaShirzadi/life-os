import * as Dialog from "@radix-ui/react-dialog";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import { useState, type ReactNode } from "react";
import { Copy, X, Star, Trash2 } from "lucide-react";
import { repeats, type Item } from "./model";
export const templates = [
  "How to Tunnel My VPN",
  "Configuring a Proxy for One Terminal",
  "Deploying a Frontend Application",
  "Git Troubleshooting",
];
export function CopyText({ value }: { value: string }) {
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
      {msg}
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
  const [item, I] = useState(initial),
    [preview, P] = useState(!!initial.version && initial.kind !== "Task");
  const patch = (p: Partial<Item>) => I({ ...item, ...p });
  const task = item.kind === "Task",
    command = item.kind === "Command";
  const cancel = () => {
    if (!busy && (initial === item || confirm("Discard unsaved edits?")))
      close();
  };
  return (
    <Dialog.Root open onOpenChange={cancel}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content className="editor" aria-describedby={undefined}>
          <header>
            <Dialog.Title>
              {initial.version ? item.kind : "New " + item.kind.toLowerCase()}
            </Dialog.Title>
            <button
              aria-label="Favorite"
              aria-pressed={item.favorite}
              onClick={() => patch({ favorite: !item.favorite })}
            >
              <Star fill={item.favorite ? "#ffbf57" : "none"} />
            </button>
            <button aria-label="Close" onClick={cancel}>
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
                  aria-label="Template"
                  value=""
                  onChange={(e) =>
                    patch({
                      title: e.target.value,
                      body: "## Prerequisites\n[Tools and access]\n\n## Steps\n1. [First action]\n2. [Next action]\n\n## Verify\n[Expected result]\n\n## Troubleshooting\n[Recovery steps]",
                    })
                  }
                >
                  <option disabled value="">
                    Start with a template…
                  </option>
                  {templates.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              )}
              <label>
                Title
                <input
                  dir="auto"
                  maxLength={200}
                  value={item.title}
                  onChange={(e) => patch({ title: e.target.value })}
                />
              </label>
              {task && (
                <div className="flex flex-wrap gap-3">
                  <label>
                    Start date
                    <input
                      type="date"
                      value={item.day}
                      onChange={(e) => patch({ day: e.target.value })}
                    />
                  </label>
                  {(["cadence", "priority"] as const).map((k) => (
                    <label key={k}>
                      {k === "cadence" ? "Repeat" : "Priority"}
                      <select
                        value={item[k]}
                        onChange={(e) => patch({ [k]: e.target.value })}
                      >
                        {(k === "cadence"
                          ? repeats
                          : ["Urgent", "High", "Normal", "Low"]
                        ).map((r) => (
                          <option key={r}>{r}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              )}
              {task && initial.cadence !== "Once" && (
                <p>
                  Changes apply to the entire series. Completion history is kept
                  by date.
                </p>
              )}
              <label>
                {command ? "Shell / category" : "Category"}
                <input
                  dir="auto"
                  value={item.category}
                  onChange={(e) => patch({ category: e.target.value })}
                />
              </label>
              <label>
                {command ? "Command" : task ? "Details" : "Markdown"}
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
                    confirm("Move this item and any recurring series to Trash?")
                  )
                    save({ ...initial, removed: true });
                }}
              >
                <Trash2 />
                Trash
              </button>
            )}
            <div className="grow" />
            {!task && (
              <button onClick={() => P(!preview)}>
                {preview ? "Edit" : "Preview"}
              </button>
            )}
            <button
              className="primary"
              disabled={busy || !item.title.trim() || !item.day}
              onClick={() => save(item)}
            >
              {busy ? "Saving…" : "Save"}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
