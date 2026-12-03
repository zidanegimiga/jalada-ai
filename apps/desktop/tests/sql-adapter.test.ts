import Database from "better-sqlite3-multiple-ciphers";
import { describe, expect, it } from "vitest";

import { LATEST, storesOver } from "@jalada/sync";

import { sqlDatabase } from "../src/main/store/sql-adapter";

const memory = () => {
  const db = new Database(":memory:");
  return { db, sql: sqlDatabase(db) };
};

describe("the shared stores' view of the desktop database", () => {
  it("runs, reads and counts what changed", () => {
    const { sql } = memory();
    sql.exec("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");

    expect(
      sql.run("INSERT INTO notes (body) VALUES (?), (?)", "a", "b"),
    ).toEqual({
      changes: 2,
    });
    expect(
      sql.get<{ body: string }>("SELECT body FROM notes WHERE id = ?", 2),
    ).toEqual({
      body: "b",
    });
    expect(sql.get("SELECT body FROM notes WHERE id = ?", 9)).toBeNull();
    expect(sql.all<{ id: number }>("SELECT id FROM notes ORDER BY id")).toEqual(
      [{ id: 1 }, { id: 2 }],
    );
  });

  it("keeps none of a transaction that throws", () => {
    const { sql } = memory();
    sql.exec("CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT)");

    expect(() =>
      sql.transaction(() => {
        sql.run("INSERT INTO notes (body) VALUES (?)", "kept?");
        throw new Error("stopped halfway");
      }),
    ).toThrow("stopped halfway");
    expect(sql.get<{ n: number }>("SELECT count(*) AS n FROM notes")).toEqual({
      n: 0,
    });
  });

  it("brings the tables to the latest version once, and closes through the store", () => {
    const { db, sql } = memory();
    storesOver(sql, () => db.close());
    const store = storesOver(sql, () => db.close());

    expect(db.pragma("user_version", { simple: true })).toBe(LATEST);
    store.close();
    expect(db.open).toBe(false);
  });
});
