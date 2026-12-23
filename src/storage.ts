import { openDB } from "idb";
import { createClient } from "@supabase/supabase-js";
import type { Item, Entry, Data } from "./model.ts";
const env = import.meta.env
  ? {
      VITE_SUPABASE_URL:
        import.meta.env.VITE_SUPABASE_URL ||
        "https://mnsnmojqkrvroigikjyj.supabase.co",
      VITE_SUPABASE_PUBLISHABLE_KEY:
        import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
        "sb_publishable_ctsnGmdkDtkOi1tiBCGi3Q_YMxwK4mA",
    }
  : {};
export const cloud =
  env.VITE_SUPABASE_URL &&
  env.VITE_SUPABASE_PUBLISHABLE_KEY?.startsWith("sb_publishable_")
    ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_PUBLISHABLE_KEY, {
        auth: { storageKey: "life-os-auth", detectSessionInUrl: false },
      })
    : null;
const local = () =>
  openDB("life-os-device", 1, {
    upgrade(db) {
      for (const key of ["items", "history"])
        db.createObjectStore(key, { keyPath: "id" });
    },
  });
const conflict =
  "This item changed elsewhere. Copy your edits before reopening the latest version.";
async function rows<T>(table: string, order: string) {
  const out: T[] = [];
  for (;;) {
    const { data, error } = await cloud!
      .from(table)
      .select()
      .order(order)
      .order("id")
      .range(out.length, out.length + 499);
    if (error) throw error;
    out.push(...(data as T[]));
    if (data.length < 500) return out;
  }
}
export function storage(device: boolean) {
  return {
    async read(): Promise<Data> {
      if (device) {
        const db = await local();
        const items = await db.getAll("items"),
          history: Entry[] = await db.getAll("history");
        db.close();
        return {
          items,
          history: history.sort((a, b) =>
            a.changed_at.localeCompare(b.changed_at),
          ),
        };
      }
      const { data, error } = await cloud!
        .from("life_owner")
        .select()
        .maybeSingle();
      if (error) throw error;
      if (!data) throw Error("This account is not authorized for LifeOS.");
      return {
        items: await rows<Item>("life_items", "created_at"),
        history: await rows<Entry>("life_history", "changed_at"),
      };
    },
    async restore(input: unknown) {
      const { validateBackup } = await import("./backup.ts");
      const payload = validateBackup(input);
      if (!device) {
        const { error } = await cloud!.rpc("life_restore", { payload });
        if (error) throw error;
        return;
      }
      const db = await local();
      try {
        const tx = db.transaction(["items", "history"], "readwrite");
        if (await tx.objectStore("items").count())
          throw Error("Restore requires an empty workspace.");
        await Promise.all([
          ...payload.items.map((i) => tx.objectStore("items").add(i)),
          ...payload.history.map((i) => tx.objectStore("history").add(i)),
          tx.done,
        ]);
      } finally {
        db.close();
      }
    },
    async save(item: Item) {
      if (!item.title.trim() || item.title.length > 200 || !item.day)
        throw Error("Enter a title and date.");
      const next = {
        ...item,
        version: item.version + 1,
        updated_at: new Date().toISOString(),
      };
      if (device) {
        const db = await local(),
          tx = db.transaction("items", "readwrite");
        const old = await tx.store.get(item.id);
        if ((old?.version ?? 0) !== item.version) throw Error(conflict);
        await tx.store.put(next);
        await tx.done;
        db.close();
        return;
      }
      const table = cloud!.from("life_items");
      const query = item.version
        ? table.update(next).eq("id", item.id).eq("version", item.version)
        : table.insert(next);
      const { error, data } = await query.select("id").maybeSingle();
      if (error) throw error;
      if (!data) throw Error(conflict);
    },
    async record(item: string, day: string, done: boolean) {
      const event = { item, day, done };
      if (device) {
        const db = await local();
        await db.add("history", {
          ...event,
          id: crypto.randomUUID(),
          changed_at: new Date().toISOString(),
        });
        db.close();
        return;
      }
      const { error } = await cloud!.from("life_history").insert(event);
      if (error) throw error;
    },
  };
}
