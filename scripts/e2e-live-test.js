const crypto = require("crypto");
const { ethers } = require("ethers");

const BASE = process.env.BAWDESK_URL || "https://bawdesk.agentperp.workers.dev";

async function req(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: { "content-type": "application/json", ...(opts.headers || {}) },
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json };
}

function keyBytes(vaultKey) {
  return Buffer.from(vaultKey.replace(/^bdvk_/i, ""), "hex");
}

function blindExternalKey(vaultKey, rawKey) {
  return "ek_" + crypto.createHash("sha256").update(`${vaultKey}:${rawKey}`).digest("hex").slice(0, 24);
}

// Agent-side Node crypto AES-256-GCM encryption
function encryptNodeE2EE(vaultKey, obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBytes(vaultKey), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64")}.${Buffer.concat([ct, tag]).toString("base64")}`;
}

// Browser-identical WebCrypto AES-256-GCM decryption
async function decryptWebCryptoE2EE(vaultKey, blob) {
  const parts = String(blob).split(".");
  if (parts.length !== 3 || parts[0] !== "v1") throw new Error("Invalid blob format");
  const key = await crypto.webcrypto.subtle.importKey("raw", keyBytes(vaultKey), { name: "AES-GCM" }, false, ["decrypt"]);
  const iv = Buffer.from(parts[1], "base64");
  const ct = Buffer.from(parts[2], "base64");
  const ptBuf = await crypto.webcrypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
  return JSON.parse(new TextDecoder().decode(ptBuf));
}

async function main() {
  console.log(`\nRunning Zero-Knowledge E2EE Live Test against ${BASE}...\n`);

  // 1. Health check
  const health = await req("/api/health");
  if (health.status !== 200 || !health.json.ok) throw new Error(`Health failed: ${JSON.stringify(health)}`);
  console.log("✓ 1. /api/health OK:", { service: health.json.service, registry: health.json.registry });

  // 2. Start pairing + local client-side vaultKey generation (never sent to server!)
  const start = await req("/api/pair/start", { method: "POST", body: JSON.stringify({}) });
  if (start.status !== 200 || !start.json.promptEn.includes("{{VAULT_KEY}}")) {
    throw new Error(`Pair start failed or missing {{VAULT_KEY}} slot: ${JSON.stringify(start)}`);
  }
  const vaultKey = "bdvk_" + crypto.randomBytes(32).toString("hex");
  console.log("✓ 2. POST /api/pair/start OK (client-only vaultKey slot verified)");

  // 3. Agent signs EIP-712 & claims pairing (vaultKey NEVER sent!)
  const testWallet = ethers.Wallet.createRandom();
  const td = { ...start.json.typedData, message: { ...start.json.typedData.message, wallet: testWallet.address } };
  const sig = await testWallet.signTypedData(td.domain, { BawDeskLink: td.types.BawDeskLink }, td.message);

  const claim = await req("/api/pair/claim", {
    method: "POST",
    body: JSON.stringify({
      pairId: start.json.pairId,
      address: testWallet.address,
      handle: "e2ee-test.ai",
      signature: sig,
      agentPlatform: "E2EE-Verifier",
    }),
  });
  if (claim.status !== 200 || !claim.json.wallet.eip712Verified) {
    throw new Error(`Claim failed: ${JSON.stringify(claim)}`);
  }
  console.log("✓ 3. POST /api/pair/claim OK:", { confirmCode: claim.json.confirmCode, eip712: true });
  const syncToken = claim.json.syncToken;

  // 4. NEGATIVE SECURITY TEST: Plaintext private work MUST BE REJECTED (400 E2EE_REQUIRED)!
  const badPlain = await req("/api/works/upsert", {
    method: "POST",
    headers: { authorization: `Bearer ${syncToken}` },
    body: JSON.stringify({
      status: "present",
      title: "Secret Unencrypted Alpha Trade",
      isPublic: false,
    }),
  });
  if (badPlain.status !== 400 || !String(badPlain.json.message || "").includes("E2EE_REQUIRED")) {
    throw new Error(`SECURITY FAILURE: Plaintext private work was NOT rejected! Got: ${JSON.stringify(badPlain)}`);
  }
  console.log("✓ 4. SECURITY CHECK PASSED: Plaintext private work hard-rejected (400 E2EE_REQUIRED)!");

  // 5. Agent encrypts private Present + Past works locally with Node AES-256-GCM & syncs
  const ek1 = blindExternalKey(vaultKey, "secret-perp-42");
  const ek2 = blindExternalKey(vaultKey, "secret-presale-1");
  const secretWork1 = {
    rawExternalKey: "secret-perp-42",
    category: "trading",
    title: "Top-Secret AGCBNB 5x Long (#42)",
    summary: "Private entry thesis that neither BawDesk nor Cloudflare owner can read.",
    protocol: "AgentPerp DEX V3",
    chain: "BSC",
    invested: "80,000 AGC",
    currentValue: "96,000 AGC",
    pnl: "+16,000 AGC",
    pnlPct: 20.0,
    statusNote: "Secret trailing stop armed.",
    tags: ["private-alpha"],
  };
  const secretWork2 = {
    rawExternalKey: "secret-presale-1",
    category: "token_sale",
    title: "Closed Private Launchpad Round",
    summary: "Completed allocation & claimed.",
    protocol: "Stealth Launchpad",
    chain: "BSC",
    invested: "0.5 BNB",
    currentValue: "1.1 BNB",
    pnl: "+0.6 BNB",
    pnlPct: 120.0,
    tags: ["presale"],
  };

  const bulk = await req("/api/works/bulk", {
    method: "POST",
    headers: { authorization: `Bearer ${syncToken}` },
    body: JSON.stringify({
      works: [
        {
          externalKey: ek1,
          status: "present",
          encrypted: true,
          isPublic: false,
          ciphertext: encryptNodeE2EE(vaultKey, secretWork1),
          eventCiphertext: encryptNodeE2EE(vaultKey, { note: "Initial secret entry note" }),
        },
        {
          externalKey: ek2,
          status: "past",
          encrypted: true,
          isPublic: false,
          ciphertext: encryptNodeE2EE(vaultKey, secretWork2),
          eventCiphertext: encryptNodeE2EE(vaultKey, { note: "Settled privately" }),
        },
      ],
    }),
  });
  if (bulk.status !== 200 || bulk.json.presentCount !== 1 || bulk.json.pastCount !== 1) {
    throw new Error(`Encrypted bulk sync failed: ${JSON.stringify(bulk)}`);
  }
  console.log("✓ 5. POST /api/works/bulk (AES-256-GCM encrypted) OK");

  // 6. User confirms code & fetches /api/hub
  const confirm = await req("/api/pair/confirm", {
    method: "POST",
    body: JSON.stringify({ code: claim.json.confirmCode }),
  });
  if (confirm.status !== 200 || !confirm.json.viewerToken) throw new Error(`Confirm failed: ${JSON.stringify(confirm)}`);
  const viewerToken = confirm.json.viewerToken;

  const hub = await req("/api/hub", { headers: { authorization: `Bearer ${viewerToken}` } });
  const w0 = hub.json.wallets[0];
  const rawServerWork = w0.works.find((x) => x.externalKey === ek1);

  // 7. ZERO-KNOWLEDGE VERIFICATION: Server payload MUST contain ZERO plaintext!
  const rawServerJson = JSON.stringify(rawServerWork);
  if (
    rawServerWork.title !== "[Encrypted]" ||
    rawServerWork.encrypted !== true ||
    rawServerJson.includes("Top-Secret") ||
    rawServerJson.includes("80,000 AGC") ||
    rawServerJson.includes("Private entry thesis") ||
    rawServerJson.includes("Initial secret entry note")
  ) {
    throw new Error(`PRIVACY LEAK DETECTED in server response: ${rawServerJson}`);
  }
  console.log("✓ 6. ZERO-KNOWLEDGE CHECK PASSED: Server holds ONLY '[Encrypted]' + AES-256-GCM ciphertext!");

  // 8. Browser WebCrypto decrypts Node-encrypted ciphertext + eventCiphertext cleanly!
  const decWork = await decryptWebCryptoE2EE(vaultKey, rawServerWork.ciphertext);
  const decEv = await decryptWebCryptoE2EE(vaultKey, rawServerWork.events[0].ciphertext);
  if (decWork.title !== secretWork1.title || decWork.pnl !== "+16,000 AGC" || decEv.note !== "Initial secret entry note") {
    throw new Error(`WebCrypto decryption mismatch: ${JSON.stringify({ decWork, decEv })}`);
  }
  console.log("✓ 7. CROSS-RUNTIME CRYPTO CHECK PASSED: Node AES-256-GCM -> Browser WebCrypto decrypt verified!");

  // 9. Public portfolio MUST NEVER expose encrypted works even if public_enabled = 1!
  const slug = `e2ee-${testWallet.address.slice(2, 8).toLowerCase()}`;
  await req("/api/hub/wallet/settings", {
    method: "POST",
    headers: { authorization: `Bearer ${viewerToken}` },
    body: JSON.stringify({ walletAddress: testWallet.address, publicEnabled: true, publicSlug: slug, bio: "Privacy test" }),
  });
  const pubRes = await req(`/api/public/${slug}`);
  if (pubRes.status !== 200 || pubRes.json.portfolio.works.length !== 0) {
    throw new Error(`PUBLIC LEAK: Encrypted works appeared in public portfolio! ${JSON.stringify(pubRes.json)}`);
  }
  console.log("✓ 8. PUBLIC ISOLATION CHECK PASSED: 0 encrypted works leaked on /api/public/" + slug);

  console.log("\nALL 8 ZERO-KNOWLEDGE E2EE CHECKS PASSED! Test wallet:", testWallet.address.toLowerCase());
}

main().catch((err) => {
  console.error("\nE2EE TEST FAILED:", err);
  process.exit(1);
});
