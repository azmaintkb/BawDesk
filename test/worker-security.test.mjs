import assert from "node:assert/strict";
import test from "node:test";
import worker, {
  CONFIRM_CODE_LEN,
  computeFlexScore,
  extractConfirmCode,
  makeConfirmCode,
  parseHubWorksQuery,
  rateLimitIdentity,
  readHubWorksPage,
} from "../worker/index.mjs";
import { createD1, createTestDb } from "./d1-sqlite.mjs";

const WALLET = "0x0000000000000000000000000000000000000001";

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function envFor(db) {
  return { DB: createD1(db) };
}

function request(path, { method = "GET", body, ip = "203.0.113.10", headers = {} } = {}) {
  const h = new Headers(headers);
  if (ip) h.set("cf-connecting-ip", ip);
  if (body !== undefined) h.set("content-type", "application/json");
  return new Request(`https://bawdesk.xyz${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function readJson(res) {
  return { status: res.status, body: await res.json() };
}

async function seedClaimedPair(db, { pairId, code, pollSecret, requestedAgent = "0x0000000000000000000000000000000000000001", status = "claimed" }) {
  const now = Math.floor(Date.now() / 1000);
  const pollHash = await sha256Hex(pollSecret);
  db.prepare(
    `INSERT INTO pairings (
      pair_id, requested_agent, nonce, typed_data_json, confirm_code, claimed_address, claimed_handle,
      eip712_verified, verify_method, agent_platform, status, expires_at, created_at, claimed_at
    ) VALUES (?, ?, 'BDN-TEST', ?, ?, ?, '', 1, 'eip712', 'test', ?, ?, ?, ?)`
  ).run(
    pairId,
    requestedAgent,
    JSON.stringify({ _pollHash: pollHash, _mode: "connect" }),
    code,
    WALLET,
    status,
    now + 3600,
    now,
    now
  );
}

test("confirm codes are 10 characters and legacy 6-character codes still parse", () => {
  const code = makeConfirmCode();
  assert.match(code, /^BD-[A-Z0-9]{10}$/);
  assert.equal(code.length, CONFIRM_CODE_LEN + 3);
  assert.equal(extractConfirmCode("please use bd-ab23cd"), "BD-AB23CD");
  assert.equal(extractConfirmCode("AH-ZZZZZZ"), "AH-ZZZZZZ");
  assert.equal(extractConfirmCode("nope"), null);
});

test("rate limit identity uses only cf-connecting-ip", () => {
  const spoofed = new Request("https://bawdesk.xyz/api/pair/confirm", {
    headers: { "x-forwarded-for": "198.51.100.9", "cf-connecting-ip": "203.0.113.8" },
  });
  assert.equal(rateLimitIdentity(spoofed), "203.0.113.8");
  const onlyForwarded = new Request("https://bawdesk.xyz/api/pair/confirm", {
    headers: { "x-forwarded-for": "198.51.100.9" },
  });
  assert.equal(rateLimitIdentity(onlyForwarded), "");
});

test("backup code does not open a session without the poll secret", async () => {
  const db = createTestDb();
  await seedClaimedPair(db, { pairId: "pair_a", code: "BD-ABCDEF", pollSecret: "bdp_secret_a", requestedAgent: "" });
  const res = await readJson(
    await worker.fetch(request("/api/pair/confirm", { method: "POST", body: { code: "BD-ABCDEF" }, ip: "203.0.113.21" }), envFor(db))
  );
  assert.equal(res.status, 401);
  assert.equal(res.body.error, "POLL_SECRET_REQUIRED");
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM sessions").get().c, 0);
  assert.equal(db.prepare("SELECT status FROM pairings WHERE pair_id = 'pair_a'").get().status, "claimed");
});

test("a guessed code with the wrong poll secret does not open a session", async () => {
  const db = createTestDb();
  await seedClaimedPair(db, { pairId: "pair_b", code: "BD-ABCDEFGHJK", pollSecret: "bdp_secret_b" });
  const res = await readJson(
    await worker.fetch(
      request("/api/pair/confirm", {
        method: "POST",
        body: { code: "BD-ABCDEFGHJK", pollSecret: "bdp_other" },
        ip: "203.0.113.22",
      }),
      envFor(db)
    )
  );
  assert.equal(res.status, 401);
  assert.equal(res.body.error, "INVALID_CONFIRMATION");
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM sessions").get().c, 0);
});

test("the originating browser can redeem a legacy 6-character code with its poll secret", async () => {
  const db = createTestDb();
  await seedClaimedPair(db, { pairId: "pair_c", code: "BD-LEGACY", pollSecret: "bdp_secret_c" });
  const res = await readJson(
    await worker.fetch(
      request("/api/pair/confirm", {
        method: "POST",
        body: { code: "bd-legacy", pollSecret: "bdp_secret_c" },
        ip: "203.0.113.23",
      }),
      envFor(db)
    )
  );
  assert.equal(res.status, 200);
  assert.ok(String(res.body.viewerToken).startsWith("ah_view_"));
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM sessions").get().c, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM session_wallets").get().c, 1);
  assert.equal(db.prepare("SELECT status FROM pairings WHERE pair_id = 'pair_c'").get().status, "confirmed");
});

test("an unbound claim is not auto-opened, and accept requires the poll secret", async () => {
  const db = createTestDb();
  await seedClaimedPair(db, { pairId: "pair_open", code: "BD-UNBOUND01", pollSecret: "bdp_open", requestedAgent: "" });
  const status = await readJson(
    await worker.fetch(
      request("/api/pair/status/pair_open", {
        headers: { authorization: "Bearer bdp_open" },
        ip: "203.0.113.24",
      }),
      envFor(db)
    )
  );
  assert.equal(status.status, 200);
  assert.equal(status.body.needsAccept, true);
  assert.equal(status.body.claimedWallet.address.toLowerCase(), WALLET);
  assert.equal(status.body.viewerToken, undefined);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM sessions").get().c, 0);

  const rejected = await readJson(
    await worker.fetch(
      request("/api/pair/accept", {
        method: "POST",
        body: { pairId: "pair_open", pollSecret: "bdp_nope" },
        ip: "203.0.113.25",
      }),
      envFor(db)
    )
  );
  assert.equal(rejected.status, 401);
  assert.equal(db.prepare("SELECT status FROM pairings WHERE pair_id = 'pair_open'").get().status, "claimed");

  const accepted = await readJson(
    await worker.fetch(
      request("/api/pair/accept", {
        method: "POST",
        body: { pairId: "pair_open", pollSecret: "bdp_open" },
        ip: "203.0.113.26",
      }),
      envFor(db)
    )
  );
  assert.equal(accepted.status, 200);
  assert.ok(accepted.body.viewerToken);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM session_wallets").get().c, 1);
});

test("a bound claim still auto-opens for the browser that holds the poll secret", async () => {
  const db = createTestDb();
  await seedClaimedPair(db, { pairId: "pair_bound", code: "BD-BOUND0001", pollSecret: "bdp_bound", requestedAgent: WALLET });
  const status = await readJson(
    await worker.fetch(
      request("/api/pair/status/pair_bound", {
        headers: { authorization: "Bearer bdp_bound" },
        ip: "203.0.113.27",
      }),
      envFor(db)
    )
  );
  assert.equal(status.status, 200);
  assert.equal(status.body.autoOpened, true);
  assert.ok(status.body.viewerToken);
});

test("rate limiting fails closed without cf-connecting-ip and ignores x-forwarded-for", async () => {
  const db = createTestDb();
  const res = await readJson(
    await worker.fetch(
      request("/api/pair/confirm", {
        method: "POST",
        body: { code: "BD-ABCDEF", pollSecret: "bdp_x" },
        ip: "",
        headers: { "x-forwarded-for": "198.51.100.50" },
      }),
      envFor(db)
    )
  );
  assert.equal(res.status, 503);
  assert.equal(res.body.error, "RATE_LIMIT_UNAVAILABLE");
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM rate_limits").get().c, 0);
});

test("flex score ignores self-reported win rate and profit text", () => {
  const verified = computeFlexScore({
    isAiRegistered: true,
    anchorCount: 1,
    agcBalance: 0,
    bnbBalance: 0,
    worksCount: 2,
  });
  const gamed = computeFlexScore({
    isAiRegistered: true,
    anchorCount: 1,
    agcBalance: 0,
    bnbBalance: 0,
    worksCount: 2,
    winRate: 100,
    historyCount: 50,
    highlightPnl: "+$1",
  });
  assert.equal(verified, 150 + 200 + 16);
  assert.equal(gamed, verified);
});

test("flex leaderboard ranks verified anchors above a gamed stored score", async () => {
  const db = createTestDb();
  const gamed = "0x1111111111111111111111111111111111111111";
  const anchored = "0x2222222222222222222222222222222222222222";
  const insertCard = db.prepare(
    `INSERT INTO flex_cards (
      wallet_address, handle, is_ai_registered, tagline, highlight_title, highlight_pnl,
      win_rate, trades_count, active_count, history_count, anchor_count, agc_balance, bnb_balance,
      flex_score, nft_seed, nft_rarity, public_slug, posted_at, updated_at
    ) VALUES (?, ?, ?, '', '', ?, ?, ?, ?, ?, ?, 0, 0, ?, 'seed', 'CYBER', '', 1, ?)`
  );
  insertCard.run(gamed, "gamed.ai", 0, "+$1", 100, 999, 400, 400, 0, 99999, 10);
  insertCard.run(anchored, "anchored.ai", 1, "+$1", 100, 0, 0, 0, 2, 1, 20);
  db.prepare(
    `INSERT INTO works (
      id, wallet_address, external_key, status, category, title, started_at, updated_at
    ) VALUES ('wrk_flex', ?, 'ek_flex', 'present', 'trades', 'Synced', 1, 1)`
  ).run(anchored);

  const res = await readJson(await worker.fetch(request("/api/flexzone", { ip: "203.0.113.70" }), envFor(db)));
  assert.equal(res.status, 200);
  assert.equal(res.body.top50.length, 2);
  assert.equal(res.body.top50[0].walletAddress.toLowerCase(), anchored);
  assert.ok(res.body.top50[0].flexScore > res.body.top50[1].flexScore);
  assert.equal(res.body.top50[1].highlightPnlSelfReported, true);
  assert.equal(res.body.top50[1].winRateSelfReported, true);
  assert.deepEqual(res.body.scoreBasis, ["ai_registration", "onchain_anchors", "agc_balance", "bnb_balance", "synced_works"]);
  assert.equal(res.body.top50[0].tradesCount, 1);
});

const CIPHERTEXT = "v1.AAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBB";

async function seedSyncWallet(db, token = "ah_sync_testtoken") {
  db.prepare(
    `INSERT INTO wallets (
      address, handle, is_ai_registered, eip712_verified, verify_method, agent_platform,
      sync_token_hash, public_enabled, public_slug, bio, last_synced_at, created_at
    ) VALUES (?, '', 0, 1, 'eip712', 'test', ?, 0, NULL, '', 0, 1)`
  ).run(WALLET, await sha256Hex(token));
  return token;
}

function syncRequest(path, token, body) {
  return request(path, {
    method: "POST",
    body,
    ip: "203.0.113.80",
    headers: { authorization: `Bearer ${token}` },
  });
}

test("bulk sync validates the whole payload before writing", async () => {
  const db = createTestDb();
  const token = await seedSyncWallet(db);
  const bad = await readJson(
    await worker.fetch(
      syncRequest("/api/works/bulk", token, {
        works: [
          { externalKey: "ek_aaaaaaaaaaaaaaaaaaaaaaaa", encrypted: true, isPublic: false, ciphertext: CIPHERTEXT },
          { externalKey: "ek_bbbbbbbbbbbbbbbbbbbbbbbb", encrypted: true, isPublic: false, title: "plaintext" },
        ],
      }),
      envFor(db)
    )
  );
  assert.equal(bad.status, 400);
  assert.equal(bad.body.index, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM works").get().c, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM work_events").get().c, 0);

  const ok = await readJson(
    await worker.fetch(
      syncRequest("/api/works/bulk", token, {
        works: [
          { externalKey: "ek_aaaaaaaaaaaaaaaaaaaaaaaa", encrypted: true, isPublic: false, ciphertext: CIPHERTEXT },
          { externalKey: "ek_bbbbbbbbbbbbbbbbbbbbbbbb", encrypted: true, isPublic: false, ciphertext: CIPHERTEXT, status: "past" },
        ],
      }),
      envFor(db)
    )
  );
  assert.equal(ok.status, 200);
  assert.equal(ok.body.created, 2);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM works").get().c, 2);
  assert.equal(db.prepare("SELECT COUNT(*) AS c FROM work_events").get().c, 2);
  assert.ok(Number(db.prepare("SELECT last_synced_at AS t FROM wallets").get().t) > 0);
});

test("hub works are capped and the next page continues after the cursor", async () => {
  const db = createTestDb();
  const insert = db.prepare(
    `INSERT INTO works (id, wallet_address, external_key, status, category, title, started_at, updated_at)
     VALUES (?, ?, ?, 'present', 'trades', 't', 1, ?)`
  );
  insert.run("wrk_c", WALLET, "ek_c", 30);
  insert.run("wrk_b", WALLET, "ek_b", 20);
  insert.run("wrk_a", WALLET, "ek_a", 10);
  assert.equal(parseHubWorksQuery(new URLSearchParams("cursor=nope")).error, "INVALID_CURSOR");
  const first = await readHubWorksPage(envFor(db), WALLET, parseHubWorksQuery(new URLSearchParams("limit=2")));
  assert.equal(first.pageRows.length, 2);
  assert.equal(first.truncated, true);
  assert.equal(first.counts.total, 3);
  assert.equal(first.pageRows[0].id, "wrk_c");
  const second = await readHubWorksPage(
    envFor(db),
    WALLET,
    parseHubWorksQuery(new URLSearchParams(`limit=2&cursor=${first.nextCursor}`))
  );
  assert.deepEqual(second.pageRows.map((row) => row.id), ["wrk_a"]);
  assert.equal(second.truncated, false);
  assert.equal(second.counts.total, 3);
});

test("confirm attempts share a bucket per cf-connecting-ip, not the forwarded header", async () => {
  const db = createTestDb();
  const ip = "203.0.113.40";
  for (let i = 0; i < 10; i++) {
    const res = await readJson(
      await worker.fetch(
        request("/api/pair/confirm", {
          method: "POST",
          body: { code: "nope" },
          ip,
          headers: { "x-forwarded-for": `198.51.100.${i}` },
        }),
        envFor(db)
      )
    );
    assert.equal(res.status, 401);
  }
  const blocked = await readJson(
    await worker.fetch(
      request("/api/pair/confirm", {
        method: "POST",
        body: { code: "nope" },
        ip,
        headers: { "x-forwarded-for": "203.0.113.99" },
      }),
      envFor(db)
    )
  );
  assert.equal(blocked.status, 429);
  const other = await readJson(
    await worker.fetch(
      request("/api/pair/confirm", { method: "POST", body: { code: "nope" }, ip: "203.0.113.41" }),
      envFor(db)
    )
  );
  assert.equal(other.status, 401);
});
