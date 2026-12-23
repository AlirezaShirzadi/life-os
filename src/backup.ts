import { z } from "zod";
import { kinds, repeats, type Data } from "./model.ts";
const timestamp = z.iso.datetime({ offset: true });
const schema = z.object({
  items: z
    .array(
      z.object({
        id: z.uuid(),
        kind: z.enum(kinds),
        title: z.string().trim().min(1).max(200),
        body: z.string(),
        category: z.string(),
        day: z.iso.date(),
        cadence: z.enum(repeats),
        calendar: z.enum(["gregory", "persian"]).default("gregory"),
        language: z.enum(["fa", "en"]).default("en"),
        priority: z.string(),
        favorite: z.boolean(),
        removed: z.boolean(),
        version: z.number().int().positive(),
        updated_at: timestamp,
      }),
    )
    .min(1),
  history: z.array(
    z.object({
      id: z.uuid(),
      item: z.uuid(),
      day: z.iso.date(),
      done: z.boolean(),
      changed_at: timestamp,
    }),
  ),
});
export function validateBackup(input: unknown): Data {
  const result = schema.safeParse(input);
  if (!result.success)
    throw Error("Choose a valid, nonempty LifeOS JSON backup.");
  const { items, history } = result.data;
  const prefs = items.filter((i) => i.kind === "Settings");
  if (prefs.length > 1) throw Error("Duplicate preferences.");
  if (prefs.length)
    new Intl.DateTimeFormat("en", { timeZone: prefs[0].category });
  const ids = new Set(items.map((i) => i.id));
  if (
    ids.size !== items.length ||
    history.some((h) => !ids.has(h.item)) ||
    new Set(history.map((h) => h.id)).size !== history.length
  )
    throw Error("Inconsistent records in backup.");
  return result.data;
}
