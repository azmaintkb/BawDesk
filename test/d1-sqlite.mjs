import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

const MIGRATIONS = ["0001_init.sql", "0002_e2ee.sql", "0003_flexzone.sql", "0004_rate_limits.sql"];

export function createTestDb() {
  const db = new DatabaseSync(":memory:");
  const dir = path.join(import.meta.dirname, "..", "migrations");
  for (const name of MIGRATIONS) {
    db.exec(fs.readFileSync(path.join(dir, name), "utf8"));
  }
  return db;
}

function asRow(row) {
  return row ? { ...row } : null;
}

function runSql(db, sql, params) {
  const info = db.prepare(sql).run(...params);
  return {
    success: true,
    meta: { changes: Number(info.changes || 0), last_row_id: Number(info.lastInsertRowid || 0) },
    results: [],
  };
}

export function createD1(db) {
  function statement(sql, params) {
    return {
      sql,
      params,
      async run() {
        return runSql(db, sql, params);
      },
      async first() {
        return asRow(db.prepare(sql).get(...params));
      },
      async all() {
        return { results: db.prepare(sql).all(...params).map((row) => ({ ...row })) };
      },
    };
  }

  return {
    prepare(sql) {
      return {
        bind(...params) {
          return statement(sql, params);
        },
      };
    },
    async batch(statements) {
      db.exec("BEGIN IMMEDIATE");
      try {
        const out = [];
        for (const st of statements) out.push(await st.run());
        db.exec("COMMIT");
        return out;
      } catch (err) {
        try {
          db.exec("ROLLBACK");
        } catch {
          /* already closed */
        }
        throw err;
      }
    },
  };
}
