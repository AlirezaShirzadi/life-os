import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  FileText,
  SquareCheck,
  NotebookPen,
  Terminal,
  Plus,
  Search,
  X,
  ArrowUpRight,
} from "lucide-react";
import { useLocale } from "./locale";
import type { Item, Kind } from "./model";
export const tools = {
  Task: SquareCheck,
  Note: NotebookPen,
  Article: FileText,
  Command: Terminal,
};
export function normalize(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replaceAll("ي", "ی")
    .replaceAll("ك", "ک")
    .replace(/[\s\u200c]/g, "");
}
export function Launcher({
  items,
  close,
  open,
  create,
}: {
  items: Item[];
  close: () => void;
  open: (item: Item) => void;
  create: (k: Kind) => void;
}) {
  const { t, fa } = useLocale();
  const [q, Q] = useState("");
  const query = normalize(q);
  const results = items.filter((i) =>
    normalize([i.title, i.category, i.body].join(" ")).includes(query),
  );
  const actions = Object.keys(tools) as (keyof typeof tools)[];
  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="editor launcher"
          aria-describedby={undefined}
        >
          <Dialog.Title className="sr-only">
            {t("Search workspace")}
          </Dialog.Title>
          <header>
            <Search />
            <input
              dir="auto"
              aria-label={t("Search workspace")}
              placeholder={
                fa
                  ? "جستجوی کار، یادداشت، مقاله یا دستور…"
                  : "Search tasks, notes, articles or commands…"
              }
              value={q}
              onChange={(e) => Q(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.nativeEvent.isComposing &&
                  results.length
                )
                  open(results[0]);
              }}
            />
            <button aria-label={t("Close")} onClick={close}>
              <X />
            </button>
          </header>
          {!query && (
            <div className="launch-actions">
              {actions.map((k) => {
                const Icon = tools[k];
                return (
                  <button key={k} onClick={() => create(k)}>
                    <Icon />
                    {t(k)}
                    <Plus />
                  </button>
                );
              })}
            </div>
          )}
          <div className="hits">
            {results.length ? (
              <small>{query ? t("Results") : t("Favorites & recent")}</small>
            ) : (
              <p>{t(query ? "No matches." : "Nothing here yet.")}</p>
            )}
            {results.slice(0, query ? results.length : 6).map((i) => (
              <button key={i.id} onClick={() => open(i)}>
                <span dir="auto">{i.title}</span>
                <small>{t(i.kind)}</small>
                <ArrowUpRight />
              </button>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
