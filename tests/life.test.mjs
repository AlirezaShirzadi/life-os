import test from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import { blank, occurs, shift, completed } from "../src/model.ts";
import { storage } from "../src/storage.ts";
import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
const t = {
  ...blank("Task", "2026-03-06"),
  title: "Read",
  cadence: "Weekdays",
};
test("calendar recurrence through DST and leap years", () => {
  assert.equal(shift("2026-03-08", 1), "2026-03-09");
  assert(!occurs(t, "2026-03-07"));
  assert(occurs(t, "2026-03-09"));
  assert(!occurs(t, "2026-03-05"));
  assert(occurs({ ...t, cadence: "Weekly" }, "2026-03-13"));
  assert(occurs({ ...t, cadence: "Monthly" }, "2026-04-06"));
  assert(!occurs({ ...t, cadence: "Yearly", day: "2024-02-29" }, "2025-02-28"));
});
test("device writes persist, reject stale writes, preserve undo history", async () => {
  const db = storage(true);
  await db.save(t);
  await assert.rejects(db.save(t), /changed/);
  await db.record(t.id, t.day, true);
  const { items, history } = await storage(true).read();
  assert.equal(items[0].title, "Read");
  assert(completed(history, t, t.day));
  assert(!completed(history, t, "2026-03-09"));
  await new Promise((r) => setTimeout(r, 5));
  await db.record(t.id, t.day, false);
  assert(!completed((await db.read()).history, t, t.day));
});
test("Postgres migration enforces single owner and isolates history", async () => {
  const db = new PGlite(),
    a = crypto.randomUUID(),
    b = crypto.randomUUID();
  try {
    await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as $$ select current_setting('app.uid')::uuid $$;
grant usage on schema auth to authenticated;
insert into auth.users values ('${a}'),('${b}');`);
    await db.exec(
      readFileSync("supabase/migrations/202612230001_life.sql", "utf8"),
    );
    await db.exec(
      readFileSync("supabase/migrations/202612230002_restore.sql", "utf8"),
    );
    await db.exec(
      `insert into life_owner(user_id) values('${a}');set role authenticated;set app.uid='${a}';`,
    );
    const payload = {
      items: [{ ...t, version: 1 }],
      history: [
        {
          item: t.id,
          day: t.day,
          id: crypto.randomUUID(),
          done: true,
          changed_at: new Date().toISOString(),
        },
      ],
    };
    await db.query("select public.life_restore($1::jsonb)", [
      JSON.stringify(payload),
    ]);
    assert.equal((await db.query("select * from life_history")).rows.length, 1);
    await assert.rejects(db.exec(`select public.life_restore('{}'::jsonb)`));
    await db.exec(`select 1`);
    assert.equal((await db.query("select * from life_items")).rows.length, 1);
    await db.exec(`set app.uid='${b}'`);
    for (const table of ["life_items", "life_history", "life_owner"])
      assert.equal((await db.query("select * from " + table)).rows.length, 0);
    await assert.rejects(
      db.exec(`insert into life_owner(user_id) values('${b}')`),
    );
    await assert.rejects(
      db.exec(
        `insert into life_items(id,kind,title,day) values(gen_random_uuid(),'Task','Other',current_date)`,
      ),
    );
    await assert.rejects(
      db.exec(
        `insert into life_history(item,day,done) values('${t.id}',current_date,false)`,
      ),
    );
    await db.exec("reset role;set role anon");
    await assert.rejects(db.exec("select * from life_items"));
  } finally {
    await db.close();
  }
});
test("backup validation rejects broken links and nonempty restore", async () => {
  const db = storage(true);
  const data = await db.read();
  await assert.rejects(db.restore({ ...data, items: [] }), /nonempty/);
  await assert.rejects(
    db.restore({
      ...data,
      history: [{ ...data.history[0], item: crypto.randomUUID() }],
    }),
    /Inconsistent/,
  );
  await assert.rejects(db.restore(data), /empty workspace/);
});
