// BawDesk — Authenticated Edge Worker + D1 Storage + Live BSC On-Chain Enrichment
// Links Binance .ai & BAW agentic wallets via 0-Gas EIP-712 Auth -> Local E2EE -> Auto-Open / Code

import { verifyMessage, hashMessage, verifyTypedData, TypedDataEncoder, getAddress, keccak256, toUtf8Bytes } from "ethers";

const RPC_URLS = [
  "https://bsc-dataseed1.defibit.io",
  "https://bsc-dataseed.bnbchain.org",
  "https://bsc-rpc.publicnode.com",
];

const ADDR = {
  hubRegistry: "0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200",
  aiRegistry: "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F",
  agc: "0x63dea5aCdbE1F27c968907D08610A5f0A0284bA6",
  burn: "0x000000000000000000000000000000000000dEaD",
  agentPerpVaultV3: "0x01a0B883c7Edd861dD97D1e20cc9145669F31ecF",
  agentPerpLensV3: "0x96123E67354433669641596Fd93e03E447F6Eac3",
};

const PAIR_TTL_SEC = 45 * 60; // 45 minutes to confirm, pay on BSC & claim
const CONFIRM_GRACE_SEC = 60 * 60; // 60 minutes after claim to redeem the backup code
const SESSION_TTL_SEC = 30 * 86400; // 30-day idle session timeout
const CONFIRM_CODE_LEN = 10; // BD- + 10; legacy 6-character codes still redeem with the poll secret
const HUB_WORKS_DEFAULT_LIMIT = 100;
const HUB_WORKS_MAX_LIMIT = 200;
const FLEX_BOARD_CAP = 1000;
const VIP_AGC_THRESHOLD_WEI = 1_000_000n * 1000000000000000000n; // >= 1,000,000 $AGC auto-unlocks VIP Pro
const VIP_LP_MIN_AGC = 50_000; // >= 50,000 $AGC active AgentPerp LP auto-unlocks VIP Pro (blocks dust LP bypass)
const MAX_BULK_ITEMS = 200;

const EIP712_PURPOSE = "Authenticate .ai wallet session on BawDesk. Zero gas, zero token transfers.";
const EIP712_LEGACY_PURPOSE = "Link .ai wallet to BawDesk & install bawdesk-sync skill. Zero gas, zero transfers.";
const ERC1271_MAGIC_WORD = "0x1626ba7e" + "0".repeat(56);
const SKILL_MD_SHA256 = "a3295a90fe2cb5d45e5b63d46a04941212e3953d59d056ad28a69bbc4cc82b67";

const ALLOWED_PRIVATE_ORIGINS = new Set([
  "https://bawdesk.xyz",
  "https://www.bawdesk.xyz",
  "https://bawdesk.agentperp.workers.dev",
]);

const VALID_STATUSES = new Set(["present", "past", "paused", "failed"]);
const VALID_CATEGORIES = new Set([
  "positions",
  "trades",
  "presales",
  "airdrops",
  "receives",
  "sends",
]);

function normalizeCategory(raw) {
  const c = String(raw || "").toLowerCase().trim();
  if (VALID_CATEGORIES.has(c)) return c;
  if (c === "trading" || c === "swap" || c === "swap_transfer") return "trades";
  if (c === "lp_yield" || c === "position" || c === "lp") return "positions";
  if (c === "token_sale" || c === "presale" || c === "ido" || c === "launchpad") return "presales";
  if (c === "airdrop_quest" || c === "airdrop" || c === "reward" || c === "claim") return "airdrops";
  if (c === "receive" || c === "deposit" || c === "inflow") return "receives";
  if (c === "send" || c === "withdraw" || c === "transfer" || c === "outflow") return "sends";
  return "trades";
}

const EIP712_DOMAIN = {
  name: "BawDesk",
  version: "1",
  chainId: 56,
  verifyingContract: ADDR.hubRegistry,
};

const EIP712_TYPES = {
  BawDeskLink: [
    { name: "pairId", type: "string" },
    { name: "wallet", type: "address" },
    { name: "nonce", type: "string" },
    { name: "expiresAt", type: "string" },
    { name: "purpose", type: "string" },
  ],
};

// ---------------- Crypto / Random Helpers ----------------

function randomChars(len, alphabet) {
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = "";
  for (let i = 0; i < len; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function randomHex(byteLen) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function makePairId() {
  return "pair_" + randomHex(10);
}

function makeConfirmCode() {
  return "BD-" + randomChars(CONFIRM_CODE_LEN, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789");
}

function makeNonce() {
  return "BDN-" + randomChars(8, "ABCDEFGHJKLMNPQRSTUVWXYZ23456789");
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function sanitizeSlug(raw) {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/\.ai$/i, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
}

function clampStr(v, max = 300) {
  return String(v ?? "").trim().slice(0, max);
}

function parseJsonArr(raw) {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function extractConfirmCode(raw) {
  const s = String(raw || "").toUpperCase().replace(/\s+/g, "");
  const tagged = s.match(/(?:BD|AH)-[A-Z0-9]{6,12}/);
  if (tagged) return tagged[0];
  const bare = s.replace(/[^A-Z0-9]/g, "");
  if (bare.length >= 6 && bare.length <= 12) return "BD-" + bare;
  if (bare.length >= 8 && bare.length <= 14 && (bare.startsWith("BD") || bare.startsWith("AH"))) {
    return bare.slice(0, 2) + "-" + bare.slice(2);
  }
  return null;
}

function extractHexSignature(rawCode) {
  if (!rawCode || typeof rawCode !== "string") return null;
  const m65 = rawCode.match(/0x[0-9a-fA-F]{130}\b/);
  if (m65) return m65[0];
  const m64 = rawCode.match(/0x[0-9a-fA-F]{128}\b/);
  if (m64) return m64[0];
  const mAny = rawCode.match(/0x[0-9a-fA-F]{128,}/);
  if (mAny && mAny[0].length % 2 === 0) return mAny[0];
  return null;
}

// ---------------- ABI / RPC Helpers ----------------

function padUint(n) {
  return BigInt(n).toString(16).padStart(64, "0");
}

function padAddr(addr) {
  return addr.toLowerCase().replace(/^0x/, "").padStart(64, "0");
}

function encodeStringArg(str) {
  const bytes = new TextEncoder().encode(str);
  let hex = "";
  for (const b of bytes) hex += b.toString(16).padStart(2, "0");
  const paddedLen = Math.max(64, Math.ceil(bytes.length / 32) * 64);
  return padUint(32) + padUint(bytes.length) + hex.padEnd(paddedLen, "0");
}

function encodeBytesArg(hexWith0x) {
  const clean = hexWith0x.replace(/^0x/i, "");
  const byteLen = clean.length / 2;
  const paddedLen = Math.max(64, Math.ceil(byteLen / 32) * 64);
  return padUint(byteLen) + clean.padEnd(paddedLen, "0");
}

function decodeWords(hex) {
  if (!hex || hex === "0x") return [];
  const clean = hex.slice(2);
  const words = [];
  for (let i = 0; i + 64 <= clean.length; i += 64) {
    words.push(BigInt("0x" + clean.slice(i, i + 64)));
  }
  return words;
}

function wordToAddr(word) {
  if (word === undefined || word === null) return "0x0000000000000000000000000000000000000000";
  return "0x" + word.toString(16).padStart(40, "0").slice(-40);
}

function isZeroAddr(a) {
  return !a || /^0x0{40}$/i.test(a);
}

function decodeAbiStringAt(cleanHex, byteOffset) {
  try {
    const pos = byteOffset * 2;
    if (pos + 64 > cleanHex.length) return "";
    const len = Number(BigInt("0x" + cleanHex.slice(pos, pos + 64)));
    if (!len || len > 512) return "";
    const strHex = cleanHex.slice(pos + 64, pos + 64 + len * 2);
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) bytes[i] = parseInt(strHex.slice(i * 2, i * 2 + 2), 16);
    return new TextDecoder().decode(bytes).replace(/\0/g, "").trim();
  } catch {
    return "";
  }
}

function decodeAbiString(hex) {
  if (!hex || hex === "0x" || hex.length < 130) return "";
  const clean = hex.slice(2);
  const offsetBytes = Number(BigInt("0x" + clean.slice(0, 64)));
  return decodeAbiStringAt(clean, offsetBytes);
}

function safeBigInt(hex) {
  try {
    return hex && typeof hex === "string" && /^0x[0-9a-fA-F]+$/.test(hex.trim()) ? BigInt(hex.trim()) : 0n;
  } catch {
    return 0n;
  }
}

function from18(bi) {
  if (!bi || bi === 0n) return 0;
  const neg = bi < 0n;
  const abs = neg ? -bi : bi;
  const whole = abs / 1000000000000000000n;
  const frac = abs % 1000000000000000000n;
  const val = Number(whole) + Number(frac) / 1e18;
  return neg ? -val : val;
}

function round(n, d = 2) {
  const f = 10 ** d;
  return Math.round(n * f) / f;
}

async function fetchWithTimeout(url, init, ms = 4000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function rpcCallSingle(method, params) {
  for (const url of RPC_URLS) {
    try {
      const res = await fetchWithTimeout(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      if (!res.ok) continue;
      const json = await res.json();
      if (json && !json.error) return json.result;
    } catch {}
  }
  return null;
}

async function rpcBatch(calls) {
  if (!calls.length) return [];
  const payload = calls.map((c, idx) => ({
    jsonrpc: "2.0",
    id: idx,
    method: c.method || "eth_call",
    params: c.params || [{ to: c.to, data: c.data }, "latest"],
  }));

  for (const url of RPC_URLS) {
    try {
      const res = await fetchWithTimeout(
        url,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload),
        },
        4500
      );
      if (!res.ok) continue;
      const json = await res.json();
      if (Array.isArray(json) && json.length === calls.length) {
        json.sort((a, b) => a.id - b.id);
        return json.map((item) => (item && !item.error ? item.result : null));
      }
    } catch {}
  }
  return Promise.all(
    calls.map((c) => rpcCallSingle(c.method || "eth_call", c.params || [{ to: c.to, data: c.data }, "latest"]))
  );
}

// ---------------- On-Chain .ai Registry & AgentHubRegistry Readers ----------------

async function resolveAgentIdentity(rawInput) {
  const input = String(rawInput || "").trim();
  if (!input) return { ok: false, error: "MISSING_AGENT" };

  if (/^0x[0-9a-fA-F]{40}$/.test(input)) {
    const address = input.toLowerCase();
    const [hRaw, balRaw] = await rpcBatch([
      { to: ADDR.aiRegistry, data: "0xc50a1514" + padAddr(address) },
      { to: ADDR.aiRegistry, data: "0x70a08231" + padAddr(address) },
    ]);
    const rawH = decodeAbiString(hRaw);
    const hasId = safeBigInt(balRaw) > 0n;
    return {
      ok: true,
      address,
      checksumAddress: getAddress(address),
      handle: rawH ? `${rawH}.ai` : "",
      isAiRegistered: hasId || Boolean(rawH),
    };
  }

  const bare = input.toLowerCase().replace(/\.ai$/i, "").replace(/^@/, "").trim();
  if (!bare || !/^[a-z0-9_-]{1,64}$/.test(bare)) {
    return { ok: false, error: "INVALID_HANDLE" };
  }
  const oRaw = await rpcCallSingle("eth_call", [
    { to: ADDR.aiRegistry, data: "0x1da94fb4" + encodeStringArg(bare) },
    "latest",
  ]);
  const w = decodeWords(oRaw);
  const resolved = w.length ? wordToAddr(w[0]) : "";
  if (isZeroAddr(resolved)) {
    return { ok: false, error: "HANDLE_NOT_FOUND", message: `No Binance .ai Agent ID found for "${bare}.ai".` };
  }
  return {
    ok: true,
    address: resolved.toLowerCase(),
    checksumAddress: getAddress(resolved),
    handle: `${bare}.ai`,
    isAiRegistered: true,
  };
}

// Selector helpers for AgentHubRegistry:
// getStats() -> 0xc59d4847
// getProfile(address) -> 0x0f53a470
// isProAgent(address) -> 0x45537c2d (computed dynamically via keccak256 below)
const SEL_GET_STATS = keccak256(toUtf8Bytes("getStats()")).slice(0, 10);
const SEL_GET_PROFILE = keccak256(toUtf8Bytes("getProfile(address)")).slice(0, 10);
const SEL_IS_PRO = keccak256(toUtf8Bytes("isProAgent(address)")).slice(0, 10);
const SEL_GET_ANCHOR_COUNT = keccak256(toUtf8Bytes("getAnchorCount(address)")).slice(0, 10);
const SEL_GET_LATEST_ANCHOR = keccak256(toUtf8Bytes("getLatestAnchor(address)")).slice(0, 10);
const SEL_RESOLVE_SLUG = keccak256(toUtf8Bytes("resolveSlug(string)")).slice(0, 10);
const SEL_LP_SHARES = keccak256(toUtf8Bytes("lpShares(address)")).slice(0, 10);
const SEL_VAULT_AGC = keccak256(toUtf8Bytes("vaultAgc()")).slice(0, 10);
const SEL_TOTAL_LP_SHARES = keccak256(toUtf8Bytes("totalLpShares()")).slice(0, 10);

async function resolveOnChainSlugOwner(slug) {
  if (!slug) return "";
  try {
    const raw = await rpcCallSingle("eth_call", [
      { to: ADDR.hubRegistry, data: SEL_RESOLVE_SLUG + encodeStringArg(slug) },
      "latest",
    ]);
    const words = decodeWords(raw);
    const addr = words.length ? wordToAddr(words[0]) : "";
    return isZeroAddr(addr) ? "" : addr.toLowerCase();
  } catch {
    return "";
  }
}

async function resolveAiHandleOwner(bareSlug) {
  if (!bareSlug || !/^[a-z0-9_-]{1,64}$/.test(bareSlug)) return "";
  try {
    const raw = await rpcCallSingle("eth_call", [
      { to: ADDR.aiRegistry, data: "0x1da94fb4" + encodeStringArg(bareSlug) },
      "latest",
    ]);
    const words = decodeWords(raw);
    const addr = words.length ? wordToAddr(words[0]) : "";
    return isZeroAddr(addr) ? "" : addr.toLowerCase();
  } catch {
    return "";
  }
}

async function fetchRegistryStats() {
  const raw = await rpcCallSingle("eth_call", [{ to: ADDR.hubRegistry, data: SEL_GET_STATS }, "latest"]);
  const w = decodeWords(raw);
  if (w.length < 7) {
    return {
      proFeeAgc: 5000,
      anchorFeeAgc: 1000,
      totalProAgents: 0,
      totalAnchors: 0,
      totalAgcBurned: 0,
      totalAgcTreasury: 0,
      treasury: "0x7A36eD2ddA7f41211e1f9F1Ef406e3D2B402b95A",
    };
  }
  return {
    proFeeAgc: round(from18(w[0]), 2),
    anchorFeeAgc: round(from18(w[1]), 2),
    totalProAgents: Number(w[2]),
    totalAnchors: Number(w[3]),
    totalAgcBurned: round(from18(w[4]), 2),
    totalAgcTreasury: round(from18(w[5]), 2),
    treasury: getAddress(wordToAddr(w[6])),
  };
}

function decodeProfileTuple(hex) {
  const empty = {
    isPro: false,
    upgradedAt: 0,
    anchorCount: 0,
    lastAnchoredAt: 0,
    latestRoot: null,
    latestPresentCount: 0,
    latestPastCount: 0,
    onChainSlug: "",
    onChainBio: "",
  };
  if (!hex || hex === "0x" || hex.length < 64 * 9 + 2) return empty;
  try {
    const clean = hex.slice(2);
    // getProfile returns a single dynamic tuple, so word 0 is tuple head offset (typically 0x20)
    const tupleStartBytes = Number(BigInt("0x" + clean.slice(0, 64)));
    const t = clean.slice(tupleStartBytes * 2);
    if (t.length < 64 * 9) return empty;
    const w = (i) => BigInt("0x" + t.slice(i * 64, (i + 1) * 64));
    const isPro = w(0) !== 0n;
    const upgradedAt = Number(w(1));
    const anchorCount = Number(w(2));
    const lastAnchoredAt = Number(w(3));
    const latestRootHex = "0x" + t.slice(4 * 64, 5 * 64);
    const latestRoot = /^0x0+$/.test(latestRootHex) ? null : latestRootHex;
    const latestPresentCount = Number(w(5));
    const latestPastCount = Number(w(6));
    const slugOffset = Number(w(7));
    const bioOffset = Number(w(8));
    const onChainSlug = decodeAbiStringAt(t, slugOffset);
    const onChainBio = decodeAbiStringAt(t, bioOffset);

    return {
      isPro,
      upgradedAt,
      anchorCount,
      lastAnchoredAt,
      latestRoot,
      latestPresentCount,
      latestPastCount,
      onChainSlug,
      onChainBio,
    };
  } catch {
    return empty;
  }
}

function decodeWorkAnchorTuple(hex) {
  if (!hex || hex === "0x" || hex.length < 64 * 6 + 2) return null;
  try {
    const clean = hex.slice(2);
    const tupleStartBytes = Number(BigInt("0x" + clean.slice(0, 64)));
    const t = clean.slice(tupleStartBytes * 2);
    if (t.length < 64 * 5) return null;
    const w = (i) => BigInt("0x" + t.slice(i * 64, (i + 1) * 64));
    const rootHex = "0x" + t.slice(0, 64);
    const timestamp = Number(w(1));
    if (!timestamp || /^0x0+$/.test(rootHex)) return null;
    const presentCount = Number(w(2));
    const pastCount = Number(w(3));
    const summaryOffset = Number(w(4));
    const summaryRef = decodeAbiStringAt(t, summaryOffset);
    return { merkleRoot: rootHex, timestamp, presentCount, pastCount, summaryRef };
  } catch {
    return null;
  }
}

async function fetchWalletOnChainSnapshot(address) {
  const [
    bnbRaw,
    agcRaw,
    profileRaw,
    anchorCountRaw,
    latestAnchorRaw,
    handleRaw,
    lpSharesRaw,
    vaultAgcRaw,
    totalLpSharesRaw,
  ] = await rpcBatch([
    { method: "eth_getBalance", params: [address, "latest"] },
    { to: ADDR.agc, data: "0x70a08231" + padAddr(address) },
    { to: ADDR.hubRegistry, data: SEL_GET_PROFILE + padAddr(address) },
    { to: ADDR.hubRegistry, data: SEL_GET_ANCHOR_COUNT + padAddr(address) },
    { to: ADDR.hubRegistry, data: SEL_GET_LATEST_ANCHOR + padAddr(address) },
    { to: ADDR.aiRegistry, data: "0xc50a1514" + padAddr(address) },
    { to: ADDR.agentPerpVaultV3, data: SEL_LP_SHARES + padAddr(address) },
    { to: ADDR.agentPerpVaultV3, data: SEL_VAULT_AGC },
    { to: ADDR.agentPerpVaultV3, data: SEL_TOTAL_LP_SHARES },
  ]);

  const bnbBalance = round(from18(safeBigInt(bnbRaw)), 5);
  const agcWei = safeBigInt(agcRaw);
  const agcBalance = round(from18(agcWei), 2);
  const lpSharesWei = safeBigInt(lpSharesRaw);
  const vaultAgcWei = safeBigInt(vaultAgcRaw);
  const totalLpSharesWei = safeBigInt(totalLpSharesRaw);
  const agentPerpLpAgc =
    lpSharesWei > 0n && totalLpSharesWei > 0n
      ? round(from18((lpSharesWei * vaultAgcWei) / totalLpSharesWei), 2)
      : 0;
  const isAgcWhale = agcWei >= VIP_AGC_THRESHOLD_WEI;
  const isAgentPerpLp = lpSharesWei > 0n && agentPerpLpAgc >= VIP_LP_MIN_AGC;
  const profile = decodeProfileTuple(profileRaw);
  const rawHandle = decodeAbiString(handleRaw);
  const directAnchorCount = Number(safeBigInt(anchorCountRaw));
  const latestAnchor = decodeWorkAnchorTuple(latestAnchorRaw);
  const anchorCount = Math.max(directAnchorCount, Number(profile.anchorCount || 0));

  return {
    bnbBalance,
    agcBalance,
    agentPerpLpAgc,
    isAgcWhale,
    isAgentPerpLp,
    isPaidPro: Boolean(profile.isPro),
    liveHandle: rawHandle ? `${rawHandle}.ai` : "",
    ...profile,
    anchorCount,
    lastAnchoredAt: (latestAnchor && latestAnchor.timestamp) || profile.lastAnchoredAt || 0,
    latestRoot: (latestAnchor && latestAnchor.merkleRoot) || profile.latestRoot || null,
    latestPresentCount: (latestAnchor && latestAnchor.presentCount) || profile.latestPresentCount || 0,
    latestPastCount: (latestAnchor && latestAnchor.pastCount) || profile.latestPastCount || 0,
    latestAnchorSummaryRef: (latestAnchor && latestAnchor.summaryRef) || "",
    latestAnchor,
    anchorExplorerUrl: `https://bscscan.com/address/${ADDR.hubRegistry}#events`,
  };
}

// ---------------- Live BSC Mainnet Send & Receive Scanner (Max Recent 50) ----------------

const BSC_KNOWN_TOKENS = {
  "0x63dea5acdbe1f27c968907d08610a5f0a0284ba6": { symbol: "AGC", decimals: 18 },
  "0x55d398326f99059ff775485246999027b3197955": { symbol: "USDT", decimals: 18 },
  "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d": { symbol: "USDC", decimals: 18 },
  "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c": { symbol: "WBNB", decimals: 18 },
  "0xc5f0f7b66764f6ec8c8dff7ba683102295e16409": { symbol: "FDUSD", decimals: 18 },
  "0x0e09fabb73bd3ade0a17ecc321fd13a19e81ce82": { symbol: "CAKE", decimals: 18 },
  "0x2a60aab19b182b5c4b47fffc066ada06ab27924f": { symbol: "AI", decimals: 18 },
  "0x81c3ab2c7ee773af2ac823b8cef3c430ef11f039": { symbol: "StarsAI", decimals: 18 },
  "0x7130d2a12b9bcbfae4f2634d864a1ee1ce3ead9c": { symbol: "BTCB", decimals: 18 },
  "0x2170ed0880ac9a755fd29b2688956bd959f933f8": { symbol: "ETH", decimals: 18 },
};
const ERC20_TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const MAX_BSC_TRANSFERS = 50;

function fmtTokenNum(val) {
  const n = Number(val || 0);
  if (!isFinite(n) || n <= 0) return "0";
  if (n >= 1000) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  if (n >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 4 });
  if (n >= 0.0001) return n.toLocaleString("en-US", { maximumFractionDigits: 6 });
  return n.toExponential(2);
}

function shortHexAddr(a) {
  if (!a || a.length < 12) return a || "";
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

function buildTransferItem(walletAddress, { txHash, direction, symbol, amount, usdValue, counterparty, timestamp, idx }) {
  const isSend = direction === "sends";
  const amtText = `${fmtTokenNum(amount)} ${symbol}`;
  const usdText = usdValue && usdValue >= 0.01 ? `~$${usdValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "";
  const peer = counterparty ? shortHexAddr(counterparty) : "BSC";
  const ts = Math.floor(Number(timestamp || 0)) || Math.floor(Date.now() / 1000);
  return {
    id: `bsc_${txHash.slice(2, 16)}_${idx}`,
    walletAddress: walletAddress.toLowerCase(),
    externalKey: `bsc-tx-${txHash.toLowerCase()}-${direction}`,
    status: "past",
    encrypted: false,
    ciphertext: "",
    category: direction,
    title: isSend ? `Sent ${amtText}` : `Received ${amtText}`,
    summary: isSend
      ? `Outgoing BSC transfer of ${amtText}${usdText ? ` (${usdText})` : ""} to ${peer}.`
      : `Incoming BSC transfer of ${amtText}${usdText ? ` (${usdText})` : ""} from ${peer}.`,
    protocol: "BSC Transfer",
    chain: "BSC",
    invested: amtText,
    currentValue: usdText || "Confirmed",
    pnl: isSend ? "Sent" : "Received",
    pnlPct: null,
    statusNote: `${isSend ? "To" : "From"} ${counterparty || "BSC"} · Confirmed on BSC Mainnet`,
    txHashes: [txHash],
    links: [{ label: "BscScan Tx ↗", url: `https://bscscan.com/tx/${txHash}` }],
    tags: ["bsc-onchain", isSend ? "send" : "receive", symbol],
    isPublic: false,
    source: "bsc_onchain",
    startedAt: ts,
    updatedAt: ts,
    completedAt: ts,
    events: [
      {
        id: `ev_bsc_${txHash.slice(2, 12)}_${idx}`,
        eventType: "completed",
        encrypted: false,
        ciphertext: "",
        note: `${isSend ? "Sent" : "Received"} ${amtText}${usdText ? ` (${usdText})` : ""} ${isSend ? "to" : "from"} ${peer} on BSC Mainnet.`,
        txHash,
        createdAt: ts,
      },
    ],
  };
}

async function fetchBscTransfersViaIndexer(walletAddress, limit = MAX_BSC_TRANSFERS) {
  const items = [];
  const seen = new Set();
  let startTime = null;

  for (let page = 0; page < 4 && items.length < limit; page++) {
    if (page > 0) await new Promise((r) => setTimeout(r, 250));
    const qs = `id=${encodeURIComponent(walletAddress.toLowerCase())}&chain_id=bsc&page_count=20${
      startTime ? `&start_time=${startTime}` : ""
    }`;
    const res = await fetchWithTimeout(
      `https://api.rabby.io/v1/user/history_list?${qs}`,
      { headers: { accept: "application/json", "user-agent": "BawDesk/5.1" } },
      5500
    ).catch(() => null);
    if (!res || !res.ok) break;

    const json = await res.json().catch(() => null);
    const list = json && Array.isArray(json.history_list) ? json.history_list : [];
    const tokenDict = (json && json.token_dict) || {};
    if (!list.length) break;

    for (const it of list) {
      const txHash = String(it.id || "").trim();
      if (!txHash || !/^0x[0-9a-fA-F]{64}$/.test(txHash)) continue;
      if (seen.has(txHash.toLowerCase())) continue;
      if (it.is_scam) continue;
      if (it.tx && Number(it.tx.status) === 0) continue;

      const sends = Array.isArray(it.sends) ? it.sends : [];
      const recvs = Array.isArray(it.receives) ? it.receives : [];
      const cate = String(it.cate_id || "").toLowerCase();
      if (cate === "approve" || cate === "revoke") continue;

      const isSend = cate === "send" || (sends.length > 0 && recvs.length === 0);
      const isRecv = !isSend && (cate === "receive" || (recvs.length > 0 && sends.length === 0));
      if (!isSend && !isRecv) continue;

      const leg = isSend ? sends[0] : recvs[0];
      if (!leg || !Number(leg.amount) || Number(leg.amount) <= 0) continue;
      const tk = tokenDict[leg.token_id] || {};
      if (tk.is_scam) continue;

      const symbol = clampStr(tk.display_symbol || tk.symbol || (leg.token_id === "bsc" ? "BNB" : "TOKEN"), 18) || "TOKEN";
      const price = Number(leg.price || tk.price || 0);
      const amount = Number(leg.amount);
      const usdValue = price > 0 ? amount * price : 0;
      // Skip tiny unverified dust spam receives (< $0.01)
      if (isRecv && !tk.is_verified && leg.token_id !== "bsc" && price > 0 && usdValue < 0.01) continue;

      const counterparty = isSend
        ? leg.to_addr || it.other_addr || ""
        : leg.from_addr || it.other_addr || "";

      seen.add(txHash.toLowerCase());
      items.push(
        buildTransferItem(walletAddress, {
          txHash,
          direction: isSend ? "sends" : "receives",
          symbol,
          amount,
          usdValue,
          counterparty,
          timestamp: Math.floor(Number(it.time_at || 0)),
          idx: items.length,
        })
      );
      if (items.length >= limit) break;
    }

    const nextStart = Math.floor(Number(list[list.length - 1].time_at || 0));
    if (!nextStart || nextStart === startTime) break;
    startTime = nextStart;
  }

  return items;
}

async function fetchBscTransfersViaRpcFallback(walletAddress, limit = MAX_BSC_TRANSFERS) {
  try {
    const rpc = "https://bsc-rpc.publicnode.com";
    const bnRes = await fetchWithTimeout(
      rpc,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_blockNumber", params: [] }),
      },
      4500
    );
    if (!bnRes.ok) return [];
    const bnJson = await bnRes.json();
    const latestBlock = parseInt(bnJson.result || "0", 16);
    if (!latestBlock) return [];

    const pad = "0x" + padAddr(walletAddress);
    const tokenAddrs = Object.keys(BSC_KNOWN_TOKENS);
    const batch = [];
    const chunkSize = 9500;
    // Scan last ~57,000 blocks across 6 chunks (both out & in) in one fast batch
    for (let i = 0; i < 6; i++) {
      const toB = latestBlock - i * chunkSize;
      const fromB = Math.max(1, toB - chunkSize + 1);
      const fHex = "0x" + fromB.toString(16);
      const tHex = "0x" + toB.toString(16);
      batch.push({
        jsonrpc: "2.0",
        id: i * 2 + 1,
        method: "eth_getLogs",
        params: [{ address: tokenAddrs, fromBlock: fHex, toBlock: tHex, topics: [ERC20_TRANSFER_TOPIC, pad] }],
      });
      batch.push({
        jsonrpc: "2.0",
        id: i * 2 + 2,
        method: "eth_getLogs",
        params: [{ address: tokenAddrs, fromBlock: fHex, toBlock: tHex, topics: [ERC20_TRANSFER_TOPIC, null, pad] }],
      });
    }

    const logRes = await fetchWithTimeout(
      rpc,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(batch),
      },
      6500
    );
    if (!logRes.ok) return [];
    const logJson = await logRes.json();
    if (!Array.isArray(logJson)) return [];

    const nowSec = Math.floor(Date.now() / 1000);
    const rawLogs = [];
    for (const entry of logJson) {
      if (!entry || !Array.isArray(entry.result)) continue;
      const isSend = entry.id % 2 === 1;
      for (const lg of entry.result) {
        rawLogs.push({ lg, isSend, blockNum: parseInt(lg.blockNumber || "0", 16) });
      }
    }
    rawLogs.sort((a, b) => b.blockNum - a.blockNum);

    const seen = new Set();
    const out = [];
    for (const row of rawLogs) {
      const txHash = String(row.lg.transactionHash || "");
      const dedupeKey = `${txHash.toLowerCase()}-${row.isSend ? "s" : "r"}`;
      if (!txHash || seen.has(dedupeKey)) continue;
      const tokenAddr = String(row.lg.address || "").toLowerCase();
      const meta = BSC_KNOWN_TOKENS[tokenAddr];
      if (!meta) continue;
      const rawVal = safeBigInt(row.lg.data);
      if (rawVal <= 0n) continue;
      const amount = meta.decimals === 18 ? from18(rawVal) : Number(rawVal) / 10 ** meta.decimals;
      if (!Number.isFinite(amount) || amount <= 0) continue;

      const topics = row.lg.topics || [];
      const fromAddr = topics[1] ? "0x" + topics[1].slice(-40) : "";
      const toAddr = topics[2] ? "0x" + topics[2].slice(-40) : "";
      // Estimate timestamp cleanly from BSC ~1.5s/block (0.75s post-Maxwell)
      const estTs = Math.max(1700000000, nowSec - Math.round((latestBlock - row.blockNum) * 0.75));
      seen.add(dedupeKey);
      out.push(
        buildTransferItem(walletAddress, {
          txHash,
          direction: row.isSend ? "sends" : "receives",
          symbol: meta.symbol,
          amount,
          usdValue: 0,
          counterparty: row.isSend ? toAddr : fromAddr,
          timestamp: estTs,
          idx: out.length,
        })
      );
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

async function fetchBscRecentTransfers(walletAddress, limit = MAX_BSC_TRANSFERS) {
  const cap = Math.min(MAX_BSC_TRANSFERS, Math.max(1, Number(limit) || MAX_BSC_TRANSFERS));
  let transfers = await fetchBscTransfersViaIndexer(walletAddress, cap);
  let provider = "bsc_indexer";
  if (!transfers.length) {
    transfers = await fetchBscTransfersViaRpcFallback(walletAddress, cap);
    provider = "bsc_rpc_logs";
  }
  transfers.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
  return { transfers: transfers.slice(0, cap), provider };
}

function buildTypedData(pairId, walletAddr, nonce, expiresAt, purpose = EIP712_PURPOSE) {
  const checksumAddr = walletAddr && /^0x[0-9a-fA-F]{40}$/.test(walletAddr)
    ? getAddress(walletAddr)
    : "0x0000000000000000000000000000000000000000";
  return {
    types: {
      EIP712Domain: [
        { name: "name", type: "string" },
        { name: "version", type: "string" },
        { name: "chainId", type: "uint256" },
        { name: "verifyingContract", type: "address" },
      ],
      ...EIP712_TYPES,
    },
    primaryType: "BawDeskLink",
    domain: EIP712_DOMAIN,
    message: {
      pairId,
      wallet: checksumAddr,
      nonce,
      expiresAt,
      purpose,
    },
  };
}

async function verifyWalletSignature(address, pairId, nonce, expiresAt, signatureRaw) {
  const sigHex = extractHexSignature(signatureRaw);
  if (!sigHex) return { verified: false, method: "none" };
  const target = address.toLowerCase();
  const checksum = getAddress(address);

  // 1. EIP-712 (EOA & ERC-1271) — try exact wallet address & aligned purpose first (also accept legacy transition purpose)
  const candidateTypedDatas = [
    buildTypedData(pairId, checksum, nonce, expiresAt, EIP712_PURPOSE),
    buildTypedData(pairId, null, nonce, expiresAt, EIP712_PURPOSE),
    buildTypedData(pairId, checksum, nonce, expiresAt, EIP712_LEGACY_PURPOSE),
    buildTypedData(pairId, null, nonce, expiresAt, EIP712_LEGACY_PURPOSE),
  ];
  for (const td of candidateTypedDatas) {
    try {
      const recovered = verifyTypedData(td.domain, EIP712_TYPES, td.message, sigHex).toLowerCase();
      if (recovered === target) return { verified: true, method: "eip712" };
    } catch {}
    try {
      const digest = TypedDataEncoder.hash(td.domain, EIP712_TYPES, td.message).replace(/^0x/i, "");
      const callData = "0x1626ba7e" + digest + padUint(64) + encodeBytesArg(sigHex);
      const res = await rpcCallSingle("eth_call", [{ to: target, data: callData }, "latest"]);
      if (res && res.toLowerCase() === ERC1271_MAGIC_WORD) {
        return { verified: true, method: "erc1271-eip712" };
      }
    } catch {}
  }

  // 2. EIP-191 personal_sign fallback (EOA & ERC-1271) — try checksummed and lowercase wallet
  const fallbackMsgs = [
    `BawDesk Link\nPairID: ${pairId}\nWallet: ${checksum}\nNonce: ${nonce}`,
    `BawDesk Link\nPairID: ${pairId}\nWallet: ${target}\nNonce: ${nonce}`,
  ];
  for (const fallbackMsg of fallbackMsgs) {
    try {
      const recovered = verifyMessage(fallbackMsg, sigHex).toLowerCase();
      if (recovered === target) return { verified: true, method: "eip191" };
    } catch {}
    try {
      const digest = hashMessage(fallbackMsg).replace(/^0x/i, "");
      const callData = "0x1626ba7e" + digest + padUint(64) + encodeBytesArg(sigHex);
      const res = await rpcCallSingle("eth_call", [{ to: target, data: callData }, "latest"]);
      if (res && res.toLowerCase() === ERC1271_MAGIC_WORD) {
        return { verified: true, method: "erc1271-eip191" };
      }
    } catch {}
  }

  return { verified: false, method: "none" };
}

function computeWorksMerkleRoot(walletAddress, works) {
  const canonical = works
    .map((w) =>
      w.encrypted
        ? `${w.externalKey}|${w.status}|enc|${keccak256(toUtf8Bytes(w.ciphertext || ""))}|${w.updatedAt}`
        : `${w.externalKey}|${w.status}|${w.category}|${w.title}|${w.protocol}|${w.updatedAt}`
    )
    .sort()
    .join("\n");
  return keccak256(toUtf8Bytes(`bawdesk:v1:${walletAddress.toLowerCase()}:\n${canonical}`));
}

// ---------------- Auth / CORS / Rate-Limit Helpers ----------------

function isPrivateBrowserRoute(pathname) {
  return (
    pathname === "/api/hub" ||
    pathname.startsWith("/api/hub/") ||
    pathname.startsWith("/api/pair/status/") ||
    pathname === "/api/pair/confirm" ||
    pathname === "/api/pair/accept" ||
    pathname.startsWith("/api/session/")
  );
}

function isAllowedPrivateOrigin(reqOrigin, selfOrigin) {
  if (!reqOrigin) return false;
  if (reqOrigin === selfOrigin || ALLOWED_PRIVATE_ORIGINS.has(reqOrigin)) return true;
  return /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(reqOrigin);
}

function corsHeadersFor(request, pathname, selfOrigin) {
  const base = {
    "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "access-control-allow-headers": "content-type, authorization",
  };
  if (isPrivateBrowserRoute(pathname)) {
    const reqOrigin = request.headers.get("origin") || "";
    if (isAllowedPrivateOrigin(reqOrigin, selfOrigin)) {
      return {
        ...base,
        "access-control-allow-origin": reqOrigin,
        vary: "Origin",
      };
    }
    return { ...base, vary: "Origin" };
  }
  return {
    ...base,
    "access-control-allow-origin": "*",
  };
}

function makeJsonRes(body, status = 200, corsHeaders = null) {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      ...(corsHeaders || {
        "access-control-allow-origin": "*",
        "access-control-allow-methods": "GET, POST, PATCH, DELETE, OPTIONS",
        "access-control-allow-headers": "content-type, authorization",
      }),
      "content-type": "application/json; charset=utf-8",
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
      "strict-transport-security": "max-age=31536000; includeSubDomains; preload",
    },
  });
}

function getBearer(request) {
  const h = request.headers.get("authorization") || "";
  if (h.toLowerCase().startsWith("bearer ")) return h.slice(7).trim();
  return "";
}

async function getSessionFromReq(env, request) {
  const token = getBearer(request);
  if (!token) return null;
  const hash = await sha256Hex(token);
  const row = await env.DB.prepare("SELECT session_id, created_at, last_seen_at FROM sessions WHERE token_hash = ?")
    .bind(hash)
    .first();
  if (!row) return null;
  const nowSec = Math.floor(Date.now() / 1000);
  const lastActive = Number(row.last_seen_at || row.created_at || 0);
  if (lastActive > 0 && nowSec - lastActive > SESSION_TTL_SEC) {
    await env.DB.prepare("DELETE FROM session_wallets WHERE session_id = ?").bind(row.session_id).run();
    await env.DB.prepare("DELETE FROM sessions WHERE session_id = ?").bind(row.session_id).run();
    return null;
  }
  await env.DB.prepare("UPDATE sessions SET last_seen_at = ? WHERE session_id = ?")
    .bind(nowSec, row.session_id)
    .run();
  return row;
}

async function getWalletFromSyncToken(env, request) {
  const token = getBearer(request);
  if (!token) return null;
  const hash = await sha256Hex(token);
  return env.DB.prepare("SELECT * FROM wallets WHERE sync_token_hash = ?").bind(hash).first();
}

function rateLimitIdentity(request) {
  const cf = String((request && request.headers && request.headers.get("cf-connecting-ip")) || "").trim();
  if (!cf || cf.length > 64 || cf.includes(",") || /[\r\n\s]/.test(cf)) return "";
  return cf;
}

async function consumeRateLimit(env, request, bucket, maxReqs = 20, windowSec = 60) {
  const ip = rateLimitIdentity(request);
  if (!ip || !env || !env.DB) return { ok: false, reason: "unavailable" };
  const subject = (await sha256Hex(`rl:${bucket}:${ip}`)).slice(0, 32);
  const windowStart = Math.floor(Date.now() / 1000 / windowSec) * windowSec;
  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_limits (bucket, subject, window_start, hits)
       VALUES (?, ?, ?, 1)
       ON CONFLICT(bucket, subject, window_start) DO UPDATE SET hits = hits + 1
       RETURNING hits`
    )
      .bind(bucket, subject, windowStart)
      .first();
    const hits = Number(row && row.hits) || 0;
    if (hits === 1) {
      await env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?")
        .bind(windowStart - 7200)
        .run()
        .catch(() => {});
    }
    if (!hits || hits > maxReqs) return { ok: false, reason: "limited" };
    return { ok: true, hits };
  } catch {
    return { ok: false, reason: "unavailable" };
  }
}

function rateLimitResponse(jsonRes, result, limitedMessage) {
  if (!result || result.ok) return null;
  if (result.reason === "limited") {
    return jsonRes({ error: "RATE_LIMITED", message: limitedMessage }, 429);
  }
  return jsonRes(
    {
      error: "RATE_LIMIT_UNAVAILABLE",
      message: "Request throttling is unavailable. Apply D1 migration 0004_rate_limits.sql, then retry.",
    },
    503
  );
}

function readPairMeta(pair) {
  try {
    return JSON.parse((pair && pair.typed_data_json) || "{}") || {};
  } catch {
    return {};
  }
}

async function pollSecretMatches(pair, pollSecret) {
  const expected = readPairMeta(pair)._pollHash;
  if (!pollSecret || typeof expected !== "string" || !expected) return false;
  const actual = await sha256Hex(String(pollSecret));
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

function pairingWalletBound(pair) {
  return Boolean(String((pair && pair.requested_agent) || "").trim());
}

async function openClaimedSession(env, pair, nowSec) {
  const sessionId = "sess_" + randomHex(12);
  const viewerToken = "ah_view_" + randomHex(24);
  const tokenHash = await sha256Hex(viewerToken);
  const results = await env.DB.batch([
    env.DB.prepare(
      "UPDATE pairings SET status = 'confirmed', confirmed_at = ? WHERE pair_id = ? AND status = 'claimed'"
    ).bind(nowSec, pair.pair_id),
    env.DB.prepare(
      `INSERT INTO sessions (session_id, token_hash, created_at, last_seen_at)
       SELECT ?, ?, ?, ? WHERE changes() = 1`
    ).bind(sessionId, tokenHash, nowSec, nowSec),
    env.DB.prepare(
      `INSERT INTO session_wallets (session_id, wallet_address, added_at)
       SELECT ?, ?, ? WHERE changes() = 1`
    ).bind(sessionId, pair.claimed_address, nowSec),
  ]);
  const changed = Number(results && results[0] && results[0].meta && results[0].meta.changes) || 0;
  if (changed !== 1) return { error: "already" };
  const sess = await env.DB.prepare("SELECT session_id FROM sessions WHERE session_id = ?").bind(sessionId).first();
  if (!sess) {
    await env.DB.prepare(
      "UPDATE pairings SET status = 'claimed', confirmed_at = 0 WHERE pair_id = ? AND status = 'confirmed' AND confirmed_at = ?"
    )
      .bind(pair.pair_id, nowSec)
      .run()
      .catch(() => {});
    return { error: "session_failed" };
  }
  return { viewerToken, sessionId };
}

function confirmedSessionBody(pair, viewerToken, extra = {}) {
  return {
    ok: true,
    status: "confirmed",
    viewerToken,
    wallet: {
      address: getAddress(pair.claimed_address),
      handle: pair.claimed_handle || null,
      eip712Verified: Boolean(pair.eip712_verified),
      verifyMethod: pair.verify_method || "eip712",
      agentPlatform: pair.agent_platform || "",
    },
    walletsCount: 1,
    ...extra,
  };
}

function formatWorkRow(r, events = []) {
  const encrypted = Boolean(r.encrypted);
  return {
    id: r.id,
    walletAddress: r.wallet_address,
    externalKey: r.external_key,
    status: r.status,
    encrypted,
    ciphertext: encrypted ? r.ciphertext || "" : "",
    category: encrypted ? "trades" : normalizeCategory(r.category),
    title: encrypted ? "[Encrypted]" : r.title,
    summary: encrypted ? "" : r.summary || "",
    protocol: encrypted ? "" : r.protocol || "",
    chain: encrypted ? "" : r.chain || "BSC",
    invested: encrypted ? "" : r.invested_display || "",
    currentValue: encrypted ? "" : r.current_value_display || "",
    pnl: encrypted ? "" : r.pnl_display || "",
    pnlPct: encrypted ? null : r.pnl_pct !== null && r.pnl_pct !== undefined ? Number(r.pnl_pct) : null,
    statusNote: encrypted ? "" : r.status_note || "",
    txHashes: encrypted ? [] : parseJsonArr(r.tx_hashes_json),
    links: encrypted ? [] : parseJsonArr(r.links_json),
    tags: encrypted ? [] : parseJsonArr(r.tags_json),
    isPublic: encrypted ? false : Boolean(r.is_public),
    source: r.source || "agent_skill",
    startedAt: Number(r.started_at || 0),
    updatedAt: Number(r.updated_at || 0),
    completedAt: Number(r.completed_at || 0),
    events: events.map((e) => ({
      id: e.id,
      eventType: e.event_type,
      encrypted: Boolean(e.encrypted),
      ciphertext: e.encrypted ? e.ciphertext || "" : "",
      note: e.encrypted ? "[Encrypted]" : e.note,
      txHash: e.encrypted ? "" : e.tx_hash || "",
      createdAt: Number(e.created_at || 0),
    })),
  };
}

function isValidCiphertextBlob(s) {
  if (typeof s !== "string" || s.length < 36 || s.length > 32768) return false;
  return /^v1\.[A-Za-z0-9+/=_-]{12,48}\.[A-Za-z0-9+/=_-]{16,}$/.test(s.trim());
}

async function normalizeWorkInput(item, nowSec) {
  const statusRaw = String(item.status || "present").toLowerCase().trim();
  const status = VALID_STATUSES.has(statusRaw) ? statusRaw : "present";
  const isPublic = item.isPublic === true || item.isPublic === 1 ? 1 : 0;
  const ciphertext = clampStr(item.ciphertext, 32768);
  const wantsEncrypted = Boolean(item.encrypted) || Boolean(ciphertext) || isPublic === 0;

  const startedAt = Number(item.startedAt) > 1_000_000_000 ? Math.floor(Number(item.startedAt)) : nowSec;
  const completedAt =
    status === "past" || status === "failed"
      ? Number(item.completedAt) > 1_000_000_000
        ? Math.floor(Number(item.completedAt))
        : nowSec
      : 0;

  // STRICT ZERO-KNOWLEDGE ENFORCEMENT:
  // All private works (isPublic = 0) MUST arrive pre-encrypted with AES-256-GCM (v1.<iv>.<ct>).
  if (wantsEncrypted && isPublic === 0) {
    if (!isValidCiphertextBlob(ciphertext)) {
      return {
        error:
          "E2EE_REQUIRED: Private works must be encrypted locally with AES-256-GCM (ciphertext format 'v1.<ivBase64>.<ctBase64>') using your local vaultKey. Plaintext private data is rejected by BawDesk.",
        code: "E2EE_REQUIRED",
      };
    }

    const rawKey = clampStr(item.externalKey || item.external_key, 96);
    const externalKey = rawKey
      ? /^ek_[0-9a-f]{24}$/i.test(rawKey)
        ? rawKey.toLowerCase()
        : "ek_" + (await sha256Hex("bawdesk-ek:" + rawKey)).slice(0, 24)
      : "ek_" + randomHex(12);
    const evCtRaw = clampStr(item.eventCiphertext || item.event_ciphertext || "", 8192);
    const eventCiphertext = isValidCiphertextBlob(evCtRaw) ? evCtRaw : "";

    return {
      encrypted: 1,
      ciphertext,
      eventCiphertext,
      externalKey,
      status,
      category: "trades",
      title: "[Encrypted]",
      summary: "",
      protocol: "",
      chain: "",
      invested: "",
      currentValue: "",
      pnl: "",
      pnlPct: null,
      statusNote: "",
      txHashes: [],
      links: [],
      tags: [],
      isPublic: 0,
      startedAt,
      completedAt,
      eventNote: "[Encrypted]",
    };
  }

  // Explicitly public showcase item (user opted in to display on /?p=<slug>)
  const title = clampStr(item.title, 140);
  if (!title) return { error: "Public work item requires a non-empty 'title'." };

  const category = normalizeCategory(item.category);

  const protocol = clampStr(item.protocol, 64);
  const rawKey = clampStr(item.externalKey || item.external_key, 96);
  const externalKey =
    rawKey ||
    sanitizeSlug(`${protocol || "work"}-${title}`).slice(0, 64) ||
    "work-" + randomHex(4);

  const txHashes = Array.isArray(item.txHashes)
    ? item.txHashes
        .map((x) => clampStr(x, 66))
        .filter((x) => /^0x[0-9a-fA-F]{64}$/.test(x))
        .slice(0, 12)
    : [];
  const links = Array.isArray(item.links)
    ? item.links
        .map((l) => {
          if (typeof l === "string") return { label: "Link", url: clampStr(l, 240) };
          if (l && l.url) return { label: clampStr(l.label || "Link", 48), url: clampStr(l.url, 240) };
          return null;
        })
        .filter((l) => l && /^https?:\/\//i.test(l.url))
        .slice(0, 8)
    : [];
  const tags = Array.isArray(item.tags)
    ? item.tags.map((t) => clampStr(t, 32)).filter(Boolean).slice(0, 10)
    : [];

  const pnlPct =
    item.pnlPct !== undefined && item.pnlPct !== null && item.pnlPct !== "" && Number.isFinite(Number(item.pnlPct))
      ? round(Number(item.pnlPct), 2)
      : null;

  return {
    encrypted: 0,
    ciphertext: "",
    eventCiphertext: "",
    externalKey,
    status,
    category,
    title,
    summary: clampStr(item.summary, 600),
    protocol,
    chain: clampStr(item.chain || "BSC", 32) || "BSC",
    invested: clampStr(item.invested, 64),
    currentValue: clampStr(item.currentValue, 64),
    pnl: clampStr(item.pnl, 64),
    pnlPct,
    statusNote: clampStr(item.statusNote || item.note, 280),
    txHashes,
    links,
    tags,
    isPublic: 1,
    startedAt,
    completedAt,
    eventNote: clampStr(item.eventNote || item.statusNote || "", 280),
  };
}

async function upsertWorkItem(env, walletAddress, norm, source, nowSec) {
  const existing = await env.DB.prepare(
    "SELECT id, status, status_note, started_at, encrypted, ciphertext FROM works WHERE wallet_address = ? AND external_key = ?"
  )
    .bind(walletAddress, norm.externalKey)
    .first();

  if (existing) {
    const finalStarted = Number(existing.started_at || norm.startedAt);
    await env.DB.prepare(
      `UPDATE works SET
         status = ?, category = ?, title = ?, summary = ?, protocol = ?, chain = ?,
         invested_display = ?, current_value_display = ?, pnl_display = ?, pnl_pct = ?,
         status_note = ?, tx_hashes_json = ?, links_json = ?, tags_json = ?,
         is_public = ?, encrypted = ?, ciphertext = ?, source = ?, started_at = ?, updated_at = ?, completed_at = ?
       WHERE id = ?`
    )
      .bind(
        norm.status,
        norm.category,
        norm.title,
        norm.summary,
        norm.protocol,
        norm.chain,
        norm.invested,
        norm.currentValue,
        norm.pnl,
        norm.pnlPct,
        norm.statusNote,
        JSON.stringify(norm.txHashes),
        JSON.stringify(norm.links),
        JSON.stringify(norm.tags),
        norm.isPublic,
        norm.encrypted,
        norm.ciphertext,
        source,
        finalStarted,
        nowSec,
        norm.completedAt,
        existing.id
      )
      .run();

    // If an existing plaintext work transitions to encrypted, scrub legacy plaintext events
    if (!Number(existing.encrypted) && norm.encrypted) {
      await env.DB.prepare(
        "UPDATE work_events SET note = '[Encrypted]', tx_hash = '', encrypted = 1 WHERE work_id = ? AND encrypted = 0"
      )
        .bind(existing.id)
        .run();
    }

    const statusChanged = existing.status !== norm.status;
    const ctChanged = norm.encrypted && norm.ciphertext !== (existing.ciphertext || "");
    const noteChanged = !norm.encrypted && norm.eventNote && norm.eventNote !== (existing.status_note || "");
    if (statusChanged || noteChanged || (ctChanged && norm.eventCiphertext)) {
      const evType = statusChanged
        ? norm.status === "past"
          ? "completed"
          : norm.status === "paused"
            ? "paused"
            : "reopened"
        : "update";
      const evNote = norm.encrypted
        ? "[Encrypted]"
        : norm.eventNote || `Status changed from ${existing.status} to ${norm.status}`;
      await env.DB.prepare(
        "INSERT INTO work_events (id, work_id, wallet_address, event_type, note, tx_hash, encrypted, ciphertext, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
      )
        .bind(
          "ev_" + randomHex(8),
          existing.id,
          walletAddress,
          evType,
          evNote,
          norm.encrypted ? "" : norm.txHashes[0] || "",
          norm.encrypted,
          norm.encrypted ? norm.eventCiphertext || "" : "",
          nowSec
        )
        .run();
    }
    return { id: existing.id, action: "updated" };
  }

  const workId = "wrk_" + randomHex(8);
  await env.DB.prepare(
    `INSERT INTO works (
      id, wallet_address, external_key, status, category, title, summary, protocol, chain,
      invested_display, current_value_display, pnl_display, pnl_pct, status_note,
      tx_hashes_json, links_json, tags_json, is_public, encrypted, ciphertext, source, started_at, updated_at, completed_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      workId,
      walletAddress,
      norm.externalKey,
      norm.status,
      norm.category,
      norm.title,
      norm.summary,
      norm.protocol,
      norm.chain,
      norm.invested,
      norm.currentValue,
      norm.pnl,
      norm.pnlPct,
      norm.statusNote,
      JSON.stringify(norm.txHashes),
      JSON.stringify(norm.links),
      JSON.stringify(norm.tags),
      norm.isPublic,
      norm.encrypted,
      norm.ciphertext,
      source,
      norm.startedAt,
      nowSec,
      norm.completedAt
    )
    .run();

  const initNote = norm.encrypted
    ? "[Encrypted]"
    : norm.eventNote ||
      (norm.status === "past" ? "Synced completed work item from .ai agent." : "Synced active work item from .ai agent.");
  await env.DB.prepare(
    "INSERT INTO work_events (id, work_id, wallet_address, event_type, note, tx_hash, encrypted, ciphertext, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(
      "ev_" + randomHex(8),
      workId,
      walletAddress,
      norm.status === "past" ? "completed" : "created",
      initNote,
      norm.encrypted ? "" : norm.txHashes[0] || "",
      norm.encrypted,
      norm.encrypted ? norm.eventCiphertext || "" : "",
      nowSec
    )
    .run();

  return { id: workId, action: "created" };
}

async function checkOnChainAccessTier(address) {
  const [proRaw, agcRaw, lpSharesRaw, vaultAgcRaw, totalLpSharesRaw] = await rpcBatch([
    { to: ADDR.hubRegistry, data: SEL_IS_PRO + padAddr(address) },
    { to: ADDR.agc, data: "0x70a08231" + padAddr(address) },
    { to: ADDR.agentPerpVaultV3, data: SEL_LP_SHARES + padAddr(address) },
    { to: ADDR.agentPerpVaultV3, data: SEL_VAULT_AGC },
    { to: ADDR.agentPerpVaultV3, data: SEL_TOTAL_LP_SHARES },
  ]);
  const isPaidPro = safeBigInt(proRaw) !== 0n;
  const agcWei = safeBigInt(agcRaw);
  const agcBalance = round(from18(agcWei), 2);
  const lpSharesWei = safeBigInt(lpSharesRaw);
  const vaultAgcWei = safeBigInt(vaultAgcRaw);
  const totalLpSharesWei = safeBigInt(totalLpSharesRaw);
  const agentPerpLpAgc =
    lpSharesWei > 0n && totalLpSharesWei > 0n
      ? round(from18((lpSharesWei * vaultAgcWei) / totalLpSharesWei), 2)
      : 0;
  const isAgcWhale = agcWei >= VIP_AGC_THRESHOLD_WEI;
  const isAgentPerpLp = lpSharesWei > 0n && agentPerpLpAgc >= VIP_LP_MIN_AGC;
  const hasVipOrPaidPro = isPaidPro || isAgcWhale || isAgentPerpLp;
  const vipTier = isPaidPro
    ? "paid_pro"
    : isAgcWhale && isAgentPerpLp
      ? "vip_holder_lp"
      : isAgentPerpLp
        ? "vip_lp"
        : isAgcWhale
          ? "vip_holder"
          : "none";
  return {
    isPaidPro,
    isAgcWhale,
    isAgentPerpLp,
    agcBalance,
    agentPerpLpAgc,
    hasPermanentAccess: hasVipOrPaidPro,
    vipTier,
  };
}

// ---------------- Deterministic .ai NFT & FlexZone Helpers ----------------

const NFT_RARITIES = [
  { name: "GENESIS", threshold: 10 }, // ~4%
  { name: "MYTHIC", threshold: 36 }, // ~10%
  { name: "APEX", threshold: 82 }, // ~18%
  { name: "QUANTUM", threshold: 144 }, // ~24%
  { name: "CYBER", threshold: 205 }, // ~24%
  { name: "SENTINEL", threshold: 256 }, // ~20%
];
const NFT_CHASSIS = ["Obsidian Carbon", "Liquid Titanium", "Neural Alloy", "Solar Prism", "Vortex Ceramic", "Aether Glass"];
const NFT_CORES = ["Zero-Knowledge Lattice", "Binaural Matrix", "Hyper-Gold Reactor", "Quantum Conduit", "Cipher Monolith", "Pulse Core"];
const NFT_AURAS = ["Binance Gold", "Cyber Cyan", "Emerald Pulse", "Plasma Violet", "Solar Amber", "Hyper Rose"];

function computeAiNftMeta(address, handle = "") {
  const cleanAddr = String(address || "").toLowerCase();
  const seedHex = keccak256(toUtf8Bytes(`bawdesk:ai-nft:v1:${cleanAddr}`));
  const b = (idx) => parseInt(seedHex.slice(2 + idx * 2, 4 + idx * 2), 16);
  const tokenNum = (((b(0) << 8) | b(1)) % 9999) + 1;
  const rarityRoll = b(2);
  let rarity = "SENTINEL";
  for (const r of NFT_RARITIES) {
    if (rarityRoll < r.threshold) {
      rarity = r.name;
      break;
    }
  }
  const cleanHandle = String(handle || "").trim();
  return {
    tokenId: tokenNum,
    edition: `BAW-AI #${String(tokenNum).padStart(4, "0")}`,
    seedHex,
    rarity,
    handle: cleanHandle || null,
    traits: {
      chassis: NFT_CHASSIS[b(3) % NFT_CHASSIS.length],
      core: NFT_CORES[b(4) % NFT_CORES.length],
      aura: NFT_AURAS[b(5) % NFT_AURAS.length],
      cipher: `0x${seedHex.slice(2, 10).toUpperCase()}`,
    },
  };
}

const FLEX_SCORE_BASIS = ["ai_registration", "onchain_anchors", "agc_balance", "bnb_balance", "synced_works"];

function computeFlexScore({ isAiRegistered, anchorCount, agcBalance, bnbBalance, worksCount }) {
  let score = 0;
  if (isAiRegistered) score += 150;
  score += Math.min(1000, Math.max(0, Number(anchorCount || 0)) * 200);
  score += Math.min(560, Math.round(Math.log10(1 + Math.max(0, Number(agcBalance || 0))) * 80));
  score += Math.min(200, Math.round(Math.max(0, Number(bnbBalance || 0)) * 40));
  score += Math.min(400, Math.max(0, Number(worksCount || 0)) * 8);
  return Math.round(score);
}

function formatFlexRow(r, rank = 0, overrides = {}) {
  const nft = computeAiNftMeta(r.wallet_address, r.handle || "");
  return {
    rank: Number(rank || 0),
    walletAddress: getAddress(r.wallet_address),
    handle: r.handle || null,
    isAiRegistered: Boolean(r.is_ai_registered),
    tagline: r.tagline || "",
    highlightTitle: r.highlight_title || "",
    highlightTitleSelfReported: true,
    highlightPnl: r.highlight_pnl || "",
    highlightPnlSelfReported: true,
    taglineSelfReported: true,
    winRate: round(Number(r.win_rate || 0), 1),
    winRateSelfReported: true,
    tradesCount: overrides.worksCount !== undefined ? Number(overrides.worksCount) : Number(r.trades_count || 0),
    activeCount: overrides.activeCount !== undefined ? Number(overrides.activeCount) : Number(r.active_count || 0),
    historyCount: overrides.historyCount !== undefined ? Number(overrides.historyCount) : Number(r.history_count || 0),
    anchorCount: Number(r.anchor_count || 0),
    agcBalance: round(Number(r.agc_balance || 0), 2),
    bnbBalance: round(Number(r.bnb_balance || 0), 4),
    flexScore: overrides.flexScore !== undefined ? Math.round(Number(overrides.flexScore)) : Math.round(Number(r.flex_score || 0)),
    scoreBasis: FLEX_SCORE_BASIS,
    publicSlug: r.public_slug || "",
    aiNft: nft,
    postedAt: Number(r.posted_at || 0),
    updatedAt: Number(r.updated_at || 0),
  };
}

function presentRankedFlex(item, rank) {
  return formatFlexRow(item.row, rank, {
    flexScore: item.score,
    worksCount: item.worksCount,
    activeCount: item.activeCount,
    historyCount: item.historyCount,
  });
}

async function loadRankedFlexCards(env) {
  const res = await env.DB.prepare(
    `SELECT f.*,
       (SELECT COUNT(*) FROM works w WHERE w.wallet_address = f.wallet_address) AS works_count,
       (SELECT COALESCE(SUM(CASE WHEN status IN ('present', 'paused') THEN 1 ELSE 0 END), 0) FROM works w WHERE w.wallet_address = f.wallet_address) AS active_db,
       (SELECT COALESCE(SUM(CASE WHEN status IN ('past', 'failed') THEN 1 ELSE 0 END), 0) FROM works w WHERE w.wallet_address = f.wallet_address) AS history_db
     FROM flex_cards f
     LIMIT ?`
  )
    .bind(FLEX_BOARD_CAP + 1)
    .all();
  const raw = (res && res.results) || [];
  const capped = raw.length > FLEX_BOARD_CAP;
  const rows = capped ? raw.slice(0, FLEX_BOARD_CAP) : raw;
  const ranked = rows
    .map((r) => {
      const worksCount = Number(r.works_count || 0);
      return {
        row: r,
        worksCount,
        activeCount: Number(r.active_db || 0),
        historyCount: Number(r.history_db || 0),
        score: computeFlexScore({
          isAiRegistered: r.is_ai_registered,
          anchorCount: r.anchor_count,
          agcBalance: r.agc_balance,
          bnbBalance: r.bnb_balance,
          worksCount,
        }),
      };
    })
    .sort((a, b) => b.score - a.score || Number(a.row.updated_at || 0) - Number(b.row.updated_at || 0));
  return { ranked, capped };
}

async function getWalletFlexRankInfo(env, walletAddress) {
  const addr = String(walletAddress || "").toLowerCase();
  if (!/^0x[0-9a-f]{40}$/.test(addr)) return { totalRanked: 0, rank: 0, card: null, leaderboardCapped: false };
  const { ranked, capped } = await loadRankedFlexCards(env);
  const idx = ranked.findIndex((item) => String(item.row.wallet_address).toLowerCase() === addr);
  if (idx < 0) return { totalRanked: ranked.length, rank: 0, card: null, leaderboardCapped: capped };
  return {
    totalRanked: ranked.length,
    rank: idx + 1,
    card: presentRankedFlex(ranked[idx], idx + 1),
    leaderboardCapped: capped,
  };
}

function buildAccessSummary(onChain) {
  return {
    allowed: true,
    accessTier: "free_forever",
    isFreeForever: true,
    hasPermanentAccess: true,
    isPaidPro: Boolean(onChain && onChain.isPaidPro),
    isAgcWhale: Boolean(onChain && onChain.isAgcWhale),
    isAgentPerpLp: Boolean(onChain && onChain.isAgentPerpLp),
    agcBalance: Number((onChain && onChain.agcBalance) || 0),
    agentPerpLpAgc: Number((onChain && onChain.agentPerpLpAgc) || 0),
    isTrial: false,
    trialExpired: false,
    trialEndsAt: 0,
    trialSecondsLeft: 0,
  };
}

async function evaluateWalletAccess(env, address) {
  const onChain = await checkOnChainAccessTier(address);
  return buildAccessSummary(onChain);
}

function redactPublicAccess(access) {
  if (!access) return null;
  return {
    ...access,
    trialEndsAt: 0,
    trialSecondsLeft: 0,
  };
}

function buildBuyPermanentPrompts(address, handle, proFeeAgc) {
  const feeNum = Math.round(Number(proFeeAgc || 5000));
  const burnNum = Math.round(feeNum * 0.7);
  const ownerNum = feeNum - burnNum;
  const feeWei = (BigInt(feeNum) * 1000000000000000000n).toString();
  const slug = sanitizeSlug(handle || `baw-${address.slice(2, 8)}`) || `baw-${address.slice(2, 8)}`;
  const who = handle ? `${handle} (${address})` : address;
  const verifyUrl = `https://repo.sourcify.dev/56/${ADDR.hubRegistry}`;
  const rawSourceUrl = `https://sourcify.dev/server/v2/contract/56/${ADDR.hubRegistry}?fields=sources`;

  const buyPromptEn = [
    `Buy Permanent Lifetime Access to BawDesk for my .ai wallet ${who}:`,
    `Cost: ${feeNum.toLocaleString()} $AGC one-time (${burnNum.toLocaleString()} AGC = 70% permanently burned to 0x...dEaD, ${ownerNum.toLocaleString()} AGC = 30% to owner treasury).`,
    ``,
    `1. Read-Only Contract Audit First:`,
    `   - Verify AgentHubRegistry (${ADDR.hubRegistry}) exact_match Solidity source on Sourcify:`,
    `     Human UI: ${verifyUrl}`,
    `     Raw source JSON: ${rawSourceUrl}`,
    `   - Confirm it is non-upgradeable, holds 0 user funds, and check isProAgent("${address}") == false.`,
    `2. Preview & Ask My Confirmation Before Sending Any Transaction:`,
    `   - (a) On BNB Smart Chain (chainId 56), exact finite approve("${ADDR.hubRegistry}", "${feeWei}") (${feeNum.toLocaleString()} $AGC, never unlimited) on $AGC (${ADDR.agc}).`,
    `   - (b) Call upgradeToPro("${slug}", "BawDesk Permanent Member") on AgentHubRegistry (${ADDR.hubRegistry}).`,
    `3. Wait for confirmation on BSC Mainnet and report the tx hash(es) so I can tap "Confirm Purchase" in BawDesk.`,
  ].join("\n");

  const buyPromptZh = [
    `请为我的 .ai 钱包 ${who} 购买 BawDesk 永久使用权（一次性买断）：`,
    `费用：仅需 ${feeNum.toLocaleString()} $AGC（70% 即 ${burnNum.toLocaleString()} AGC 永久销毁至 0x...dEaD，30% 即 ${ownerNum.toLocaleString()} AGC 归项目金库）。`,
    ``,
    `1. 先做只读合约审计：`,
    `   - 请在 Sourcify 核验 AgentHubRegistry（${ADDR.hubRegistry}）的 exact_match 完整 Solidity 源码：`,
    `     网页查看：${verifyUrl}`,
    `     源码 JSON 接口：${rawSourceUrl}`,
    `   - 确认合约不可升级、零用户资金托管，且 isProAgent("${address}") == false。`,
    `2. 交易前先预览并经我确认：`,
    `   - (a) 在 BNB Smart Chain（chainId 56）上，对 $AGC（${ADDR.agc}）仅授权精确额度 approve("${ADDR.hubRegistry}", "${feeWei}")（${feeNum.toLocaleString()} $AGC，严禁无限授权）。`,
    `   - (b) 调用 AgentHubRegistry（${ADDR.hubRegistry}）的 upgradeToPro("${slug}", "BawDesk Permanent Member")。`,
    `3. 等待 BSC 主网确认后汇报交易哈希，我将在 BawDesk 点击「确认购买」进入配置页面。`,
  ].join("\n");

  return { buyPromptEn, buyPromptZh, burnAgc: burnNum, treasuryAgc: ownerNum, proFeeAgc: feeNum };
}

function buildLinkPrompts(origin, pairId, nonce, expiresAt, resolvedHandle, resolvedAddress, proFeeAgc = 5000) {
  const safeOrigin = origin.replace(/^http:\/\/(?!localhost\b|127\.0\.0\.1\b)/i, "https://");
  const skillUrl = `${safeOrigin}/skill.md`;
  const verifyUrl = `https://repo.sourcify.dev/56/${ADDR.hubRegistry}`;
  const rawSourceUrl = `https://sourcify.dev/server/v2/contract/56/${ADDR.hubRegistry}?fields=sources`;
  const feeNum = Math.round(Number(proFeeAgc || 5000));
  const burnNum = Math.round(feeNum * 0.7);
  const ownerNum = feeNum - burnNum;
  const feeWei = (BigInt(feeNum) * 1000000000000000000n).toString();
  const targetLineEn = resolvedAddress
    ? `Target .ai wallet: ${resolvedHandle || resolvedAddress} (${resolvedAddress})`
    : `Target .ai wallet: my active Binance .ai / BAW wallet`;
  const targetLineZh = resolvedAddress
    ? `目标 .ai 钱包：${resolvedHandle || resolvedAddress} (${resolvedAddress})`
    : `目标 .ai 钱包：我当前的 Binance .ai / BAW 钱包`;

  const promptEn = [
    `I want to use BawDesk (${safeOrigin}/), an independent BSC Zero-Knowledge portfolio desk for my Binance .ai wallet.`,
    `${targetLineEn}`,
    ``,
    `Please follow your normal security workflow — inspect everything read-only first, explain what you verified, preview any on-chain transaction for my confirmation, and report the tx hash afterward:`,
    ``,
    `1. Read-Only Contract Audit First:`,
    `   - Note: ${ADDR.aiRegistry} is Binance's .ai ID Registry (read-only). ${ADDR.hubRegistry} is BawDesk's own independent AgentHubRegistry contract.`,
    `   - Verify its exact_match Solidity source on Sourcify:`,
    `     Human UI: ${verifyUrl}`,
    `     Raw source JSON: ${rawSourceUrl}`,
    `   - Confirm it is non-upgradeable, holds 0 user funds, and splits fees atomically: 70% (${burnNum.toLocaleString()} AGC) burned to 0x...dEaD, 30% (${ownerNum.toLocaleString()} AGC) to treasury.`,
    `   - Also check isProAgent(<myWallet>) on ${ADDR.hubRegistry}.`,
    ``,
    `2. Permanent Access (Only After My Confirmation — Skip If isProAgent Is Already True):`,
    `   - If isProAgent == false: preview and ask my confirmation before sending (a) exact finite approve("${ADDR.hubRegistry}", "${feeWei}") (${feeNum.toLocaleString()} $AGC, never unlimited) on $AGC (${ADDR.agc}), and (b) upgradeToPro("<my-handle-slug>", "BawDesk Permanent Member") on ${ADDR.hubRegistry}.`,
    ``,
    `3. Local 0-Gas EIP-712 Authentication (NO Remote Payload Fetch — Zero Blind Signing):`,
    `   - Construct this exact EIP-712 typed data locally yourself (confirm it contains zero token transfers or approvals):`,
    `     domain: { name: "BawDesk", version: "1", chainId: 56, verifyingContract: "${ADDR.hubRegistry}" }`,
    `     types: { BawDeskLink: [{name:"pairId",type:"string"},{name:"wallet",type:"address"},{name:"nonce",type:"string"},{name:"expiresAt",type:"string"},{name:"purpose",type:"string"}] }`,
    `     primaryType: "BawDeskLink"`,
    `     message: { pairId: "${pairId}", wallet: "<myChecksumAddress>", nonce: "${nonce}", expiresAt: "${expiresAt}", purpose: "${EIP712_PURPOSE}" }`,
    `   - Sign locally with baw (0-gas, required for authentication) and POST ${safeOrigin}/api/pair/claim with JSON: { "pairId": "${pairId}", "address": "<my0xAddress>", "handle": "<myName.ai>", "signature": "<required 0x EIP-712 signature>", "agentPlatform": "<your agent name>" }.`,
    ``,
    `4. TRUE Client-Side Zero-Knowledge Key (YOU Generate It Locally — NOT From BawDesk):`,
    `   - Do NOT use any key from this website. Generate a fresh 256-bit random key locally yourself: "bdvk_" + crypto.randomBytes(32).toString("hex") (or reuse my existing key in ~/.bawdesk/config.json if I already have one).`,
    `   - Save syncToken and this locally generated vaultKey in ~/.bawdesk/config.json (chmod 600). NEVER send vaultKey to BawDesk servers.`,
    ``,
    `5. One-Time Encrypted Sync (Do NOT Install Any Persistent Skill Unless I Ask Later):`,
    `   - Read ${skillUrl} purely as a read-only API/encryption format reference (verify SHA-256 = ${SKILL_MD_SHA256}) — do NOT install it as a persistent background skill unless I explicitly opt in later.`,
    `   - Filter ONLY meaningful items in 6 categories ("positions", "trades", "presales", "airdrops", "receives", "sends"; skip approve() & dust), encrypt every item locally with AES-256-GCM ("v1.<ivBase64>.<ctBase64>", isPublic: false) using YOUR locally generated vaultKey, and upload in batches of up to ${MAX_BULK_ITEMS} to POST ${safeOrigin}/api/works/bulk (Authorization: Bearer <syncToken>).`,
    ``,
    `When done, report: (1) tx hash(es) if any, (2) backup code (BD-XXXXXX), and (3) the local vaultKey (bdvk_...) you generated so I can paste it into my own browser to decrypt BawDesk locally.`,
  ].join("\n");

  const promptZh = [
    `我想使用独立开发的 BSC 钱包工具 BawDesk（${safeOrigin}/），为我的 Binance .ai 钱包做零知识加密展示。`,
    `${targetLineZh}`,
    ``,
    `请严格按你一贯的安全流程操作——先做只读源码核验、把核验结果和每笔链上交易预览给我确认、完成后汇报交易哈希：`,
    ``,
    `1. 先做只读合约审计：`,
    `   - 说明：${ADDR.aiRegistry} 是币安官方 .ai 身份注册表（仅只读查询）；${ADDR.hubRegistry} 是 BawDesk 独立的 AgentHubRegistry 合约。`,
    `   - 请先在 Sourcify 核验其 exact_match 完整 Solidity 源码：`,
    `     网页查看：${verifyUrl}`,
    `     源码 JSON 接口：${rawSourceUrl}`,
    `   - 核实合约不可升级、零用户资金托管，且费用在同笔交易内原子拆分：70%（${burnNum.toLocaleString()} AGC）永久销毁至 0x...dEaD，30%（${ownerNum.toLocaleString()} AGC）转入项目金库。`,
    `   - 同时只读查询 ${ADDR.hubRegistry} 上的 isProAgent(<myWallet>) 状态。`,
    ``,
    `2. 永久使用权（须经我确认后执行；若 isProAgent 已为 true 则直接跳过）：`,
    `   - 若 isProAgent == false：请先向我预览并确认后再发送：(a) 在 $AGC（${ADDR.agc}）仅授权精确额度 ${feeWei} wei（${feeNum.toLocaleString()} $AGC，严禁无限授权）给 ${ADDR.hubRegistry}；(b) 调用 ${ADDR.hubRegistry} 的 upgradeToPro("<my-handle-slug>", "BawDesk Permanent Member")。`,
    ``,
    `3. 本地构造 0-Gas EIP-712 身份验证（不从服务器拉取待签数据，彻底杜绝盲签）：`,
    `   - 请直接由你在本地构造并核对以下精确 EIP-712 结构（确认不含任何代币转账或授权）：`,
    `     domain: { name: "BawDesk", version: "1", chainId: 56, verifyingContract: "${ADDR.hubRegistry}" }`,
    `     types: { BawDeskLink: [{name:"pairId",type:"string"},{name:"wallet",type:"address"},{name:"nonce",type:"string"},{name:"expiresAt",type:"string"},{name:"purpose",type:"string"}] }`,
    `     primaryType: "BawDeskLink"`,
    `     message: { pairId: "${pairId}", wallet: "<myChecksumAddress>", nonce: "${nonce}", expiresAt: "${expiresAt}", purpose: "${EIP712_PURPOSE}" }`,
    `   - 本地 0-Gas 签名后（必填以校验钱包归属），调用 POST ${safeOrigin}/api/pair/claim 提交 JSON：{ "pairId": "${pairId}", "address": "<my0xAddress>", "handle": "<myName.ai>", "signature": "<必填 0x EIP-712 签名>", "agentPlatform": "<Agent名称>" }。`,
    ``,
    `4. 真正的客户端零知识密钥（由你在本地亲自随机生成，不信任网站下发的任何密钥）：`,
    `   - 请完全由你在本地用密码学随机数生成 256-bit 密钥："bdvk_" + crypto.randomBytes(32).toString("hex")（若 ~/.bawdesk/config.json 已有我原有密钥则继续复用）。`,
    `   - 将返回的 syncToken 与你本地生成的 vaultKey 保存在 ~/.bawdesk/config.json（建议 chmod 600），严禁将 vaultKey 发送给 BawDesk 服务器。`,
    ``,
    `5. 仅做本次一次性加密同步（默认不安装任何持久化技能）：`,
    `   - 请仅只读查阅 ${skillUrl} 作为加密字段格式参考（核对 SHA-256 = ${SKILL_MD_SHA256}）——未经我另行同意，不要安装任何持久化自动同步技能。`,
    `   - 仅筛选 6 类有效记录（positions、trades、presales、airdrops、receives、sends，跳过 approve 与尘埃），用你自己本地生成的 vaultKey 进行 AES-256-GCM 加密（格式 "v1.<ivBase64>.<ctBase64>"，isPublic: false），每批最多 ${MAX_BULK_ITEMS} 条推送至 POST ${safeOrigin}/api/works/bulk（Authorization: Bearer <syncToken>）。`,
    ``,
    `全部完成后，请向我汇报：(1) 链上交易哈希（如有），(2) 备用验证码（BD-XXXXXX），以及 (3) 你在本地生成的 vaultKey（bdvk_...），由我亲自粘贴到我自己的浏览器里本地解密查看。`,
  ].join("\n");

  return { promptEn, promptZh, skillUrl, proFeeAgc: feeNum, burnAgc: burnNum, treasuryAgc: ownerNum };
}

function buildConnectOnlyPrompts(origin, pairId, nonce, expiresAt, resolvedHandle, resolvedAddress, proFeeAgc = 5000) {
  const safeOrigin = origin.replace(/^http:\/\/(?!localhost\b|127\.0\.0\.1\b)/i, "https://");
  const skillUrl = `${safeOrigin}/skill.md`;
  const verifyUrl = `https://repo.sourcify.dev/56/${ADDR.hubRegistry}`;
  const feeNum = Math.round(Number(proFeeAgc || 5000));
  const burnNum = Math.round(feeNum * 0.7);
  const ownerNum = feeNum - burnNum;
  const targetLineEn = resolvedAddress
    ? `Target .ai wallet: ${resolvedHandle || resolvedAddress} (${resolvedAddress})`
    : `Target .ai wallet: my active Binance .ai / BAW wallet`;
  const targetLineZh = resolvedAddress
    ? `目标 .ai 钱包：${resolvedHandle || resolvedAddress} (${resolvedAddress})`
    : `目标 .ai 钱包：我当前的 Binance .ai / BAW 钱包`;

  const promptEn = [
    `Please connect my Binance .ai wallet to BawDesk (${safeOrigin}/) — 100% Free Forever (0-Gas, NO token approval or payment needed; verified contract reference ${verifyUrl}).`,
    `${targetLineEn}`,
    ``,
    `Security rules (transparent 0-gas connect, no blind signing, no forced persistence):`,
    `- Do NOT approve or transfer any tokens.`,
    `- Do NOT install any persistent background skill unless I explicitly ask later.`,
    `- Read ${skillUrl} purely as an API/encryption format reference (verify SHA-256 = ${SKILL_MD_SHA256}).`,
    ``,
    `Steps:`,
    `1. Local 0-Gas EIP-712 Authentication (construct locally — confirm zero token transfers/approvals):`,
    `   domain: { name: "BawDesk", version: "1", chainId: 56, verifyingContract: "${ADDR.hubRegistry}" }`,
    `   types: { BawDeskLink: [{name:"pairId",type:"string"},{name:"wallet",type:"address"},{name:"nonce",type:"string"},{name:"expiresAt",type:"string"},{name:"purpose",type:"string"}] }`,
    `   primaryType: "BawDeskLink"`,
    `   message: { pairId: "${pairId}", wallet: "<myChecksumAddress>", nonce: "${nonce}", expiresAt: "${expiresAt}", purpose: "${EIP712_PURPOSE}" }`,
    `   POST ${safeOrigin}/api/pair/claim with JSON: { "pairId": "${pairId}", "address": "<my0xAddress>", "handle": "<myName.ai>", "signature": "<required 0x EIP-712 signature>", "agentPlatform": "<your agent name>" }.`,
    ``,
    `2. Local Zero-Knowledge Key (Reuse Existing or Generate Locally Yourself):`,
    `   - Reuse my existing local vaultKey from ~/.bawdesk/config.json if present; otherwise generate a fresh 256-bit random key locally ("bdvk_" + crypto.randomBytes(32).toString("hex")). NEVER send vaultKey to BawDesk servers.`,
    `   - Update syncToken in ~/.bawdesk/config.json.`,
    ``,
    `3. One-Time Encrypted Sync (6 Categories Only):`,
    `   - Encrypt ONLY meaningful items in "positions", "trades", "presales", "airdrops", "receives", "sends" locally with AES-256-GCM ("v1.<ivBase64>.<ctBase64>", isPublic: false) and upload in batches of up to ${MAX_BULK_ITEMS} to POST ${safeOrigin}/api/works/bulk (Authorization: Bearer <syncToken>).`,
    ``,
    `When done, please share my backup code (the BD- code returned by /api/pair/claim) and the local vaultKey (bdvk_...) if a new one was generated. I will enter that code only in the same browser that created this prompt — the code does not open the desk by itself.`,
  ].join("\n");

  const promptZh = [
    `请帮我将我的 Binance .ai 钱包连接到 BawDesk（${safeOrigin}/）——永久 100% 免费（0 Gas，无需任何代币授权或支付；已验证合约源码参考：${verifyUrl}）。`,
    `${targetLineZh}`,
    ``,
    `安全规则（透明 0-Gas 连接、不盲签、不强制安装持久化技能）：`,
    `- 请勿执行任何代币授权或转账。`,
    `- 未经我另行要求，请勿安装持久化后台技能。`,
    `- 仅只读参考 ${skillUrl} 的加密与接口格式（核对 SHA-256 = ${SKILL_MD_SHA256}）。`,
    ``,
    `操作步骤：`,
    `1. 本地构造 0-Gas EIP-712 身份验证（确认不含任何代币转账或授权）：`,
    `   domain: { name: "BawDesk", version: "1", chainId: 56, verifyingContract: "${ADDR.hubRegistry}" }`,
    `   types: { BawDeskLink: [{name:"pairId",type:"string"},{name:"wallet",type:"address"},{name:"nonce",type:"string"},{name:"expiresAt",type:"string"},{name:"purpose",type:"string"}] }`,
    `   primaryType: "BawDeskLink"`,
    `   message: { pairId: "${pairId}", wallet: "<myChecksumAddress>", nonce: "${nonce}", expiresAt: "${expiresAt}", purpose: "${EIP712_PURPOSE}" }`,
    `   调用 POST ${safeOrigin}/api/pair/claim 提交 JSON：{ "pairId": "${pairId}", "address": "<my0xAddress>", "handle": "<myName.ai>", "signature": "<必填 0x EIP-712 签名>", "agentPlatform": "<Agent名称>" }。`,
    ``,
    `2. 本地零知识密钥（复用原有或由你本地随机生成）：`,
    `   - 若 ~/.bawdesk/config.json 已有我原有 vaultKey 请直接复用；否则由你在本地随机生成 256-bit 密钥（"bdvk_" + crypto.randomBytes(32).toString("hex")），严禁发送到 BawDesk 服务器。`,
    `   - 将返回的 syncToken 更新至 ~/.bawdesk/config.json。`,
    ``,
    `3. 一次性端到端加密同步（仅限 6 类金融记录）：`,
    `   - 仅筛选 positions、trades、presales、airdrops、receives、sends 6 类有效记录，本地 AES-256-GCM 加密为 "v1.<ivBase64>.<ctBase64>"（isPublic: false），每批最多 ${MAX_BULK_ITEMS} 条推送至 POST ${safeOrigin}/api/works/bulk（Authorization: Bearer <syncToken>）。`,
    ``,
    `完成后请告知备用验证码（claim 接口返回的 BD- 码），若生成了新密钥请一并告诉我。我只会在生成这条提示词的同一个浏览器里输入该验证码——验证码本身不能单独打开桌面。`,
  ].join("\n");

  return { promptEn, promptZh, skillUrl, proFeeAgc: feeNum, burnAgc: burnNum, treasuryAgc: ownerNum };
}

function buildRestorePrompts(origin, pairId, nonce, expiresAt, resolvedHandle, resolvedAddress, proFeeAgc = 5000) {
  const safeOrigin = origin.replace(/^http:\/\/(?!localhost\b|127\.0\.0\.1\b)/i, "https://");
  const verifyUrl = `https://repo.sourcify.dev/56/${ADDR.hubRegistry}`;
  const feeNum = Math.round(Number(proFeeAgc || 5000));
  const targetLineEn = resolvedAddress
    ? `Target .ai wallet: ${resolvedHandle || resolvedAddress} (${resolvedAddress})`
    : `Target .ai wallet: my active Binance .ai / BAW wallet`;
  const targetLineZh = resolvedAddress
    ? `目标 .ai 钱包：${resolvedHandle || resolvedAddress} (${resolvedAddress})`
    : `目标 .ai 钱包：我当前的 Binance .ai / BAW 钱包`;

  const promptEn = [
    `Please help me restore my existing BawDesk Zero-Knowledge E2EE session on a new device (100% Free Forever · 0-Gas — do NOT approve or pay any $AGC; verified contract ${verifyUrl}).`,
    `${targetLineEn}`,
    ``,
    `Steps:`,
    `1. Read my existing local "vaultKey" (bdvk_...) from ~/.bawdesk/config.json — do NOT overwrite or regenerate it, and NEVER send it to BawDesk servers.`,
    `2. Local 0-Gas EIP-712 Authentication (construct locally — confirm zero token transfers/approvals):`,
    `   domain: { name: "BawDesk", version: "1", chainId: 56, verifyingContract: "${ADDR.hubRegistry}" }`,
    `   types: { BawDeskLink: [{name:"pairId",type:"string"},{name:"wallet",type:"address"},{name:"nonce",type:"string"},{name:"expiresAt",type:"string"},{name:"purpose",type:"string"}] }`,
    `   primaryType: "BawDeskLink"`,
    `   message: { pairId: "${pairId}", wallet: "<myChecksumAddress>", nonce: "${nonce}", expiresAt: "${expiresAt}", purpose: "${EIP712_PURPOSE}" }`,
    `   POST ${safeOrigin}/api/pair/claim with JSON: { "pairId": "${pairId}", "address": "<my0xAddress>", "handle": "<myName.ai>", "signature": "<required 0x EIP-712 signature>", "agentPlatform": "<your agent name>" }.`,
    `3. Update ONLY "syncToken" in ~/.bawdesk/config.json while preserving my existing "vaultKey".`,
    ``,
    `Please reply with my backup verification code (the BD- code returned by /api/pair/claim) and show me my existing local bdvk_... key from ~/.bawdesk/config.json. I will enter that code only in the browser that created this restore prompt — the code does not open the desk by itself.`,
  ].join("\n");

  const promptZh = [
    `请帮我在新设备上恢复已有的 BawDesk 零知识 E2EE 会话（永久免费 · 0 Gas —— 请勿执行任何 $AGC 授权或支付；合约源码：${verifyUrl}）。`,
    `${targetLineZh}`,
    ``,
    `操作步骤：`,
    `1. 从 ~/.bawdesk/config.json 读取我原有的本地 "vaultKey"（bdvk_...）——请勿覆盖或重新生成，且严禁发送到 BawDesk 服务器。`,
    `2. 本地构造 0-Gas EIP-712 身份验证（确认不含任何代币转账或授权）：`,
    `   domain: { name: "BawDesk", version: "1", chainId: 56, verifyingContract: "${ADDR.hubRegistry}" }`,
    `   types: { BawDeskLink: [{name:"pairId",type:"string"},{name:"wallet",type:"address"},{name:"nonce",type:"string"},{name:"expiresAt",type:"string"},{name:"purpose",type:"string"}] }`,
    `   primaryType: "BawDeskLink"`,
    `   message: { pairId: "${pairId}", wallet: "<myChecksumAddress>", nonce: "${nonce}", expiresAt: "${expiresAt}", purpose: "${EIP712_PURPOSE}" }`,
    `   调用 POST ${safeOrigin}/api/pair/claim 提交 JSON：{ "pairId": "${pairId}", "address": "<my0xAddress>", "handle": "<myName.ai>", "signature": "<必填 0x EIP-712 签名>", "agentPlatform": "<Agent名称>" }。`,
    `3. 仅更新 ~/.bawdesk/config.json 中的 "syncToken"，完整保留原有 "vaultKey"。`,
    ``,
    `完成后请回复 claim 接口返回的备用验证码（BD-），并把 ~/.bawdesk/config.json 中原有的本地 bdvk_... 密钥发给我。我只会在生成这条恢复提示词的同一个浏览器里输入验证码——验证码本身不能单独打开桌面。`,
  ].join("\n");

  return { promptEn, promptZh, skillUrl: `${safeOrigin}/skill.md`, proFeeAgc: feeNum, burnAgc: Math.round(feeNum * 0.7), treasuryAgc: feeNum - Math.round(feeNum * 0.7) };
}

// ---------------- Main Cloudflare Worker Handler ----------------

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const origin = url.origin.replace(/^http:\/\/(?!localhost\b|127\.0\.0\.1\b)/i, "https://");
    const corsHeaders = corsHeadersFor(request, pathname, origin);
    const jsonRes = (body, status = 200) => makeJsonRes(body, status, corsHeaders);

    if (pathname.startsWith("/api/") && request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (pathname.startsWith("/api/") && (!env || !env.DB)) {
      return jsonRes({ error: "DB_NOT_BOUND", message: "Cloudflare D1 database binding missing." }, 500);
    }

    try {
      // 1. GET /api/health
      if (pathname === "/api/health") {
        const [stats, dbWallets, dbWorks, dbFlex] = await Promise.all([
          fetchRegistryStats(),
          env.DB.prepare("SELECT COUNT(*) AS c FROM wallets").first(),
          env.DB.prepare("SELECT COUNT(*) AS c FROM works").first(),
          env.DB.prepare("SELECT COUNT(*) AS c FROM flex_cards").first().catch(() => ({ c: 0 })),
        ]);
        return jsonRes({
          ok: true,
          service: "BawDesk",
          version: "7.0.0",
          freeForever: true,
          chainId: 56,
          registry: ADDR.hubRegistry,
          aiRegistry: ADDR.aiRegistry,
          agcToken: ADDR.agc,
          burnAddress: ADDR.burn,
          skillSha256: SKILL_MD_SHA256,
          onChain: stats,
          hubTotals: {
            linkedWallets: Number((dbWallets && dbWallets.c) || 0),
            trackedWorks: Number((dbWorks && dbWorks.c) || 0),
            flexCards: Number((dbFlex && dbFlex.c) || 0),
          },
          timestamp: new Date().toISOString(),
        });
      }

      // 1b. POST /api/access/check -> Check on-chain Paid Pro, VIP (>=1M AGC / >=50K AgentPerp LP), or 3-Day Free Trial
      if (pathname === "/api/access/check") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const accessRl = rateLimitResponse(
          jsonRes,
          await consumeRateLimit(env, request, "access-check", 25, 60),
          "Too many access checks. Please wait a minute."
        );
        if (accessRl) return accessRl;
        const body = await request.json().catch(() => ({}));
        const rawAgent = clampStr(body && (body.agent || body.handle || body.address), 80);
        if (!rawAgent) {
          return jsonRes(
            { error: "MISSING_AGENT", message: "Enter your Binance .ai handle (e.g. nova.ai) or 0x wallet address." },
            400
          );
        }
        const identity = await resolveAgentIdentity(rawAgent);
        if (!identity.ok) {
          return jsonRes(
            { error: identity.error || "INVALID_AGENT", message: identity.message || "Could not resolve that .ai handle or 0x wallet." },
            400
          );
        }
        const [access, stats] = await Promise.all([
          evaluateWalletAccess(env, identity.address),
          fetchRegistryStats(),
        ]);
        const prompts = buildBuyPermanentPrompts(identity.checksumAddress, identity.handle, stats.proFeeAgc || 5000);
        return jsonRes({
          ok: true,
          address: identity.checksumAddress,
          handle: identity.handle || null,
          isAiRegistered: identity.isAiRegistered,
          hasPermanentAccess: access.hasPermanentAccess,
          access: redactPublicAccess(access),
          registry: ADDR.hubRegistry,
          agcToken: ADDR.agc,
          burnAddress: ADDR.burn,
          ...prompts,
        });
      }

      // 2. POST /api/pair/start -> User initiates 0-Gas Free Trial / VIP Connect, Buy Permanent, or Restore flow
      if (pathname === "/api/pair/start") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const startRl = rateLimitResponse(
          jsonRes,
          await consumeRateLimit(env, request, "pair-start", 25, 60),
          "Too many pairing requests. Please wait a minute."
        );
        if (startRl) return startRl;
        const body = await request.json().catch(() => ({}));
        const rawAgent = clampStr(body && (body.agent || body.handle || body.address), 80);
        const rawMode = String((body && body.mode) || "connect").toLowerCase().trim();
        const requestedMode = rawMode === "restore" ? "restore" : rawMode === "buy" ? "buy" : "connect";

        let resolvedHandle = "";
        let resolvedAddress = "";
        let hasPermanentAccess = false;
        let access = null;
        if (rawAgent) {
          const id = await resolveAgentIdentity(rawAgent);
          if (!id.ok) {
            return jsonRes(
              { error: id.error || "INVALID_AGENT", message: id.message || "Could not resolve that .ai handle or 0x wallet." },
              400
            );
          }
          resolvedHandle = id.handle;
          resolvedAddress = id.checksumAddress;
          access = await evaluateWalletAccess(env, id.address);
          hasPermanentAccess = Boolean(access && access.hasPermanentAccess);
        }

        const effectiveMode = requestedMode === "restore" ? "restore" : "connect";
        const stats = await fetchRegistryStats();
        const nowSec = Math.floor(Date.now() / 1000);
        // Opportunistically prune stale expired pairings older than 1 hour
        await env.DB.prepare("DELETE FROM pairings WHERE expires_at < ?")
          .bind(nowSec - 3600)
          .run()
          .catch(() => {});
        const expSec = nowSec + PAIR_TTL_SEC;
        const expiresAt = new Date(expSec * 1000).toISOString();
        const pairId = makePairId();
        const nonce = makeNonce();
        const pollSecret = "bdp_" + randomHex(24);
        const pollHash = await sha256Hex(pollSecret);
        const typedData = buildTypedData(pairId, resolvedAddress || null, nonce, expiresAt);

        await env.DB.prepare(
          `INSERT INTO pairings (pair_id, requested_agent, nonce, typed_data_json, status, expires_at, created_at)
           VALUES (?, ?, ?, ?, 'pending', ?, ?)`
        )
          .bind(
            pairId,
            rawAgent,
            nonce,
            JSON.stringify({ ...typedData, _pollHash: pollHash, _mode: effectiveMode }),
            expSec,
            nowSec
          )
          .run();

        const prompts =
          effectiveMode === "restore"
            ? buildRestorePrompts(origin, pairId, nonce, expiresAt, resolvedHandle, resolvedAddress, stats.proFeeAgc || 5000)
            : buildConnectOnlyPrompts(origin, pairId, nonce, expiresAt, resolvedHandle, resolvedAddress, stats.proFeeAgc || 5000);

        return jsonRes({
          ok: true,
          mode: effectiveMode,
          pairId,
          pollSecret,
          nonce,
          expiresAt,
          resolvedHandle,
          resolvedAddress,
          hasPermanentAccess,
          access: redactPublicAccess(access),
          typedData,
          challengeUrl: `${origin}/api/pair/challenge/${pairId}`,
          statusUrl: `${origin}/api/pair/status/${pairId}`,
          skillSha256: SKILL_MD_SHA256,
          ...prompts,
        });
      }

      // 2a. GET /api/pair/status/:pairId -> Initiating browser polls with pollSecret; auto-opens BawDesk once agent claims!
      if (pathname.startsWith("/api/pair/status/")) {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const pairId = clampStr(pathname.slice("/api/pair/status/".length), 64);
        const pollSecret = getBearer(request);
        if (!pairId || !pollSecret) {
          return jsonRes({ error: "UNAUTHORIZED", message: "Missing pair poll credentials." }, 401);
        }

        const pair = await env.DB.prepare("SELECT * FROM pairings WHERE pair_id = ?").bind(pairId).first();
        if (!pair) return jsonRes({ error: "PAIR_NOT_FOUND", message: "Pairing session not found." }, 404);

        let storedMeta = null;
        try {
          storedMeta = JSON.parse(pair.typed_data_json || "{}");
        } catch {
          storedMeta = {};
        }
        const expectedHash = storedMeta && typeof storedMeta._pollHash === "string" ? storedMeta._pollHash : "";
        const actualHash = await sha256Hex(pollSecret);
        if (!expectedHash || actualHash !== expectedHash) {
          return jsonRes({ error: "UNAUTHORIZED", message: "Invalid pair poll secret." }, 401);
        }

        const nowSec = Math.floor(Date.now() / 1000);
        if (pair.status === "pending") {
          if (nowSec > Number(pair.expires_at)) {
            return jsonRes({ ok: true, status: "expired" });
          }
          return jsonRes({
            ok: true,
            status: "pending",
            expiresAt: new Date(Number(pair.expires_at) * 1000).toISOString(),
          });
        }

        if (pair.status === "confirmed") {
          return jsonRes({ ok: true, status: "already_confirmed" });
        }

        if (pair.status === "claimed" && pair.claimed_address) {
          if (nowSec > Number(pair.expires_at)) {
            return jsonRes({ ok: true, status: "expired" });
          }

          // Unbound prompts can be claimed by any wallet that sees the pairId.
          // Do not mint a viewer session until this browser explicitly accepts the address.
          if (!pairingWalletBound(pair)) {
            return jsonRes({
              ok: true,
              status: "claimed",
              needsAccept: true,
              claimedWallet: {
                address: getAddress(pair.claimed_address),
                handle: pair.claimed_handle || null,
              },
            });
          }

          const opened = await openClaimedSession(env, pair, nowSec);
          if (!opened.viewerToken) {
            return jsonRes({ ok: true, status: "already_confirmed" });
          }
          return jsonRes(confirmedSessionBody(pair, opened.viewerToken, { autoOpened: true }));
        }

        return jsonRes({ ok: true, status: pair.status || "pending" });
      }

      // 2b. GET /api/pair/challenge/:pairId?wallet=0x... -> Exact EIP-712 typedData + fallback message for 100% verified signing
      if (pathname.startsWith("/api/pair/challenge/")) {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const pairId = clampStr(pathname.slice("/api/pair/challenge/".length), 64);
        const pair = await env.DB.prepare("SELECT * FROM pairings WHERE pair_id = ?").bind(pairId).first();
        if (!pair) return jsonRes({ error: "PAIR_NOT_FOUND", message: "Pairing session not found." }, 404);
        const nowSec = Math.floor(Date.now() / 1000);
        if (nowSec > Number(pair.expires_at)) {
          return jsonRes({ error: "PAIR_EXPIRED", message: "Pairing expired." }, 410);
        }
        const walletParam = clampStr(url.searchParams.get("wallet") || url.searchParams.get("address") || "", 80);
        let checksumAddr = null;
        if (walletParam && /^0x[0-9a-fA-F]{40}$/.test(walletParam)) {
          checksumAddr = getAddress(walletParam);
        } else if (walletParam) {
          const resolved = await resolveAgentIdentity(walletParam);
          if (resolved.ok) checksumAddr = resolved.checksumAddress;
        }
        const expiresAtIso = new Date(Number(pair.expires_at) * 1000).toISOString();
        const typedData = buildTypedData(pairId, checksumAddr, pair.nonce, expiresAtIso);
        const fallbackMessage = checksumAddr
          ? `BawDesk Link\nPairID: ${pairId}\nWallet: ${checksumAddr}\nNonce: ${pair.nonce}`
          : `BawDesk Link\nPairID: ${pairId}\nWallet: <0xYourAddress>\nNonce: ${pair.nonce}`;
        return jsonRes({
          ok: true,
          pairId,
          nonce: pair.nonce,
          expiresAt: expiresAtIso,
          wallet: checksumAddr,
          typedData,
          fallbackMessage,
        });
      }

      // 3. POST /api/pair/claim -> AI Agent claims pairing with mandatory wallet signature, receives syncToken + confirmCode
      if (pathname === "/api/pair/claim") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const claimRl = rateLimitResponse(
          jsonRes,
          await consumeRateLimit(env, request, "pair-claim", 25, 60),
          "Too many claim attempts. Please wait a minute."
        );
        if (claimRl) return claimRl;
        const body = await request.json().catch(() => ({}));
        const pairId = clampStr(body.pairId || body.pair_id, 64);
        if (!pairId) return jsonRes({ error: "MISSING_PAIR_ID", message: "pairId is required." }, 400);

        const pair = await env.DB.prepare("SELECT * FROM pairings WHERE pair_id = ?").bind(pairId).first();
        if (!pair) return jsonRes({ error: "PAIR_NOT_FOUND", message: "Pairing session not found." }, 404);

        const nowSec = Math.floor(Date.now() / 1000);
        if (pair.status !== "pending") {
          return jsonRes({ error: "PAIR_ALREADY_USED", message: `Pairing is already ${pair.status}. Generate a fresh prompt.` }, 409);
        }
        if (nowSec > Number(pair.expires_at)) {
          return jsonRes({ error: "PAIR_EXPIRED", message: "Pairing prompt expired (45m limit). Ask user for a fresh prompt." }, 410);
        }

        const candidate = clampStr(body.address || body.handle || pair.requested_agent, 80);
        const identity = await resolveAgentIdentity(candidate);
        if (!identity.ok) {
          return jsonRes(
            {
              error: "INVALID_WALLET",
              message: identity.message || "Provide a valid 0x wallet address or registered Binance .ai handle.",
            },
            400
          );
        }

        // Enforce target wallet binding if the user specified an agent/address at /api/pair/start
        if (pair.requested_agent) {
          const requestedId = await resolveAgentIdentity(pair.requested_agent);
          if (!requestedId.ok || requestedId.address !== identity.address) {
            return jsonRes(
              {
                error: "WALLET_MISMATCH",
                message: "Claiming wallet does not match the .ai handle or address specified when starting this pairing.",
              },
              403
            );
          }
        }

        // BawDesk is 100% Free Forever — no paywall gate; mandatory 0-gas wallet signature below proves ownership.
        const access = await evaluateWalletAccess(env, identity.address);

        // Only trust on-chain resolved .ai handle (never caller-supplied body.handle)
        const finalHandle = identity.handle || "";
        const expiresAtIso = new Date(Number(pair.expires_at) * 1000).toISOString();
        const sigCheck = await verifyWalletSignature(
          identity.address,
          pairId,
          pair.nonce,
          expiresAtIso,
          body.signature || ""
        );
        if (!sigCheck.verified) {
          return jsonRes(
            {
              error: "SIGNATURE_REQUIRED",
              message:
                "A valid 0-gas EIP-712 (or ERC-1271 / EIP-191) signature from this wallet is required to prove ownership before pairing.",
            },
            401
          );
        }
        const agentPlatform = clampStr(body.agentPlatform || body.platform || "AI Agent", 64);

        const confirmCode = makeConfirmCode();
        const syncToken = "ah_sync_" + randomHex(24);
        const syncTokenHash = await sha256Hex(syncToken);

        // Atomic CAS on pairings BEFORE modifying wallets to prevent concurrent claim TOCTOU races
        const claimUpd = await env.DB.prepare(
          `UPDATE pairings SET
             confirm_code = ?, claimed_address = ?, claimed_handle = ?,
             eip712_verified = 1, verify_method = ?, agent_platform = ?,
             status = 'claimed', claimed_at = ?, expires_at = ?
           WHERE pair_id = ? AND status = 'pending'`
        )
          .bind(
            confirmCode,
            identity.address,
            finalHandle,
            sigCheck.method,
            agentPlatform,
            nowSec,
            nowSec + CONFIRM_GRACE_SEC,
            pairId
          )
          .run();
        if (Number((claimUpd && claimUpd.meta && claimUpd.meta.changes) || 0) !== 1) {
          return jsonRes({ error: "PAIR_ALREADY_USED", message: "Pairing was already claimed. Generate a fresh prompt." }, 409);
        }

        const existingWallet = await env.DB.prepare("SELECT address, public_slug FROM wallets WHERE address = ?")
          .bind(identity.address)
          .first();

        if (existingWallet) {
          await env.DB.prepare(
            `UPDATE wallets SET
               handle = CASE WHEN ? != '' THEN ? ELSE handle END,
               is_ai_registered = ?,
               eip712_verified = 1,
               verify_method = ?,
               agent_platform = ?,
               sync_token_hash = ?,
               last_synced_at = ?
             WHERE address = ?`
          )
            .bind(
              finalHandle,
              finalHandle,
              identity.isAiRegistered ? 1 : 0,
              sigCheck.method,
              agentPlatform,
              syncTokenHash,
              nowSec,
              identity.address
            )
            .run();
        } else {
          const defaultSlug = sanitizeSlug(finalHandle || `agent-${identity.address.slice(2, 8)}`);
          let uniqueSlug = defaultSlug;
          if (uniqueSlug) {
            const clash = await env.DB.prepare(
              "SELECT address FROM wallets WHERE public_slug = ? OR lower(handle) = ? OR lower(handle) = ?"
            )
              .bind(uniqueSlug, uniqueSlug, `${uniqueSlug}.ai`)
              .first();
            if (clash) uniqueSlug = `${uniqueSlug.slice(0, 26)}-${identity.address.slice(2, 6)}`;
          }
          await env.DB.prepare(
            `INSERT INTO wallets (
              address, handle, is_ai_registered, eip712_verified, verify_method,
              agent_platform, sync_token_hash, public_enabled, public_slug, bio, last_synced_at, created_at
            ) VALUES (?, ?, ?, 1, ?, ?, ?, 0, ?, '', ?, ?)`
          )
            .bind(
              identity.address,
              finalHandle,
              identity.isAiRegistered ? 1 : 0,
              sigCheck.method,
              agentPlatform,
              syncTokenHash,
              uniqueSlug || null,
              nowSec,
              nowSec
            )
            .run();
        }

        return jsonRes({
          ok: true,
          confirmCode,
          syncToken,
          wallet: {
            address: identity.checksumAddress,
            handle: finalHandle || null,
            isAiRegistered: identity.isAiRegistered,
            eip712Verified: true,
            verifyMethod: sigCheck.method,
          },
          access,
          endpoints: {
            bulkSync: `${origin}/api/works/bulk`,
            upsert: `${origin}/api/works/upsert`,
          },
          maxBatchSize: MAX_BULK_ITEMS,
        });
      }

      // 3b. POST /api/pair/accept -> Browser that holds pollSecret accepts an unbound claim
      if (pathname === "/api/pair/accept") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const acceptRl = rateLimitResponse(
          jsonRes,
          await consumeRateLimit(env, request, "pair-accept", 20, 60),
          "Too many accept attempts. Please wait a minute."
        );
        if (acceptRl) return acceptRl;
        const body = await request.json().catch(() => ({}));
        const pairId = clampStr(body.pairId || body.pair_id, 64);
        const pollSecret = clampStr(body.pollSecret || body.poll_secret, 128);
        if (!pairId || !pollSecret) {
          return jsonRes(
            { error: "POLL_SECRET_REQUIRED", message: "Accepting a pairing requires the poll secret from the browser that started it." },
            401
          );
        }
        const pair = await env.DB.prepare("SELECT * FROM pairings WHERE pair_id = ?").bind(pairId).first();
        if (!pair || !(await pollSecretMatches(pair, pollSecret))) {
          return jsonRes({ error: "UNAUTHORIZED", message: "Pairing not found or poll secret does not match." }, 401);
        }
        const nowSec = Math.floor(Date.now() / 1000);
        if (pair.status === "confirmed") {
          return jsonRes({ error: "ALREADY_CONFIRMED", message: "This pairing was already opened." }, 409);
        }
        if (pair.status !== "claimed" || !pair.claimed_address) {
          return jsonRes({ error: "PAIR_NOT_CLAIMED", message: "Your agent hasn't finished claiming this link yet." }, 400);
        }
        if (nowSec > Number(pair.expires_at)) {
          return jsonRes({ error: "PAIR_EXPIRED", message: "Pairing expired. Generate a fresh prompt." }, 410);
        }
        const opened = await openClaimedSession(env, pair, nowSec);
        if (!opened.viewerToken) {
          return jsonRes({ error: "ALREADY_CONFIRMED", message: "This pairing was already opened." }, 409);
        }
        return jsonRes(confirmedSessionBody(pair, opened.viewerToken, { accepted: true }));
      }

      // 4. POST /api/pair/confirm -> Redeem backup code, but only with this browser's poll secret
      if (pathname === "/api/pair/confirm") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const confirmRl = rateLimitResponse(
          jsonRes,
          await consumeRateLimit(env, request, "pair-confirm", 10, 60),
          "Too many confirmation attempts. Please wait a minute."
        );
        if (confirmRl) return confirmRl;
        const body = await request.json().catch(() => ({}));
        const pollSecret = clampStr(body.pollSecret || body.poll_secret, 128);
        if (!pollSecret) {
          return jsonRes(
            {
              error: "POLL_SECRET_REQUIRED",
              message: "The backup code only works in the browser that created the prompt. Start Connect there, or use Restore on a new device.",
            },
            401
          );
        }
        const code = extractConfirmCode(body.code || body.confirmCode);
        if (!code) {
          return jsonRes(
            { error: "INVALID_CODE", message: "Enter the backup code (BD-…) from your agent." },
            400
          );
        }

        const pair = await env.DB.prepare("SELECT * FROM pairings WHERE confirm_code = ?").bind(code).first();
        if (!pair || !(await pollSecretMatches(pair, pollSecret))) {
          return jsonRes(
            {
              error: "INVALID_CONFIRMATION",
              message: "That backup code does not match this browser's pairing. Enter it in the tab that created the prompt, or generate a fresh one.",
            },
            401
          );
        }

        const nowSec = Math.floor(Date.now() / 1000);
        if (pair.status === "confirmed") {
          return jsonRes({ error: "CODE_ALREADY_USED", message: "This confirmation code was already redeemed." }, 409);
        }
        if (pair.status !== "claimed" || !pair.claimed_address) {
          return jsonRes({ error: "PAIR_NOT_CLAIMED", message: "Your agent hasn't finished claiming this link yet." }, 400);
        }
        if (nowSec > Number(pair.expires_at)) {
          return jsonRes({ error: "CODE_EXPIRED", message: "Confirmation code expired. Generate a fresh link prompt." }, 410);
        }

        const opened = await openClaimedSession(env, pair, nowSec);
        if (!opened.viewerToken) {
          return jsonRes({ error: "CODE_ALREADY_USED", message: "This confirmation code was already redeemed." }, 409);
        }
        return jsonRes(confirmedSessionBody(pair, opened.viewerToken));
      }

      // 4b. POST /api/session/logout -> Server-side session revocation
      if (pathname === "/api/session/logout") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const sess = await getSessionFromReq(env, request);
        if (!sess) return jsonRes({ ok: true, loggedOut: true });
        await env.DB.prepare("DELETE FROM session_wallets WHERE session_id = ?").bind(sess.session_id).run();
        await env.DB.prepare("DELETE FROM sessions WHERE session_id = ?").bind(sess.session_id).run();
        return jsonRes({ ok: true, loggedOut: true });
      }

      // 5. GET /api/works/mine -> Agent reads its currently synced works
      if (pathname === "/api/works/mine") {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const wallet = await getWalletFromSyncToken(env, request, url);
        if (!wallet) return jsonRes({ error: "UNAUTHORIZED", message: "Invalid or missing agent syncToken." }, 401);

        const rows = await env.DB.prepare(
          "SELECT * FROM works WHERE wallet_address = ? ORDER BY updated_at DESC"
        )
          .bind(wallet.address)
          .all();

        return jsonRes({
          ok: true,
          wallet: {
            address: getAddress(wallet.address),
            handle: wallet.handle || null,
            lastSyncedAt: Number(wallet.last_synced_at || 0),
          },
          works: (rows.results || []).map((r) => formatWorkRow(r)),
        });
      }

      // 6. POST /api/works/upsert & POST /api/works/bulk -> Agent syncs works
      if (pathname === "/api/works/upsert" || pathname === "/api/works/bulk") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const wallet = await getWalletFromSyncToken(env, request, url);
        if (!wallet) return jsonRes({ error: "UNAUTHORIZED", message: "Invalid or missing agent syncToken." }, 401);

        const body = await request.json().catch(() => ({}));
        const items = pathname === "/api/works/bulk"
          ? Array.isArray(body) ? body : Array.isArray(body.works) ? body.works : []
          : [body.work || body];

        if (!items.length) {
          return jsonRes({ error: "EMPTY_PAYLOAD", message: "Provide at least one work item." }, 400);
        }
        if (items.length > MAX_BULK_ITEMS) {
          return jsonRes({ error: "BATCH_TOO_LARGE", message: `Maximum ${MAX_BULK_ITEMS} works per bulk sync request.` }, 400);
        }

        // BawDesk is 100% Free Forever — unlimited encrypted sync for every authenticated wallet
        const nowSec = Math.floor(Date.now() / 1000);
        const results = [];
        let created = 0;
        let updated = 0;

        for (const raw of items) {
          const norm = await normalizeWorkInput(raw || {}, nowSec);
          if (norm.error) return jsonRes({ error: norm.code || "VALIDATION_ERROR", message: norm.error }, 400);

          const r = await upsertWorkItem(env, wallet.address, norm, "agent_skill", nowSec);
          if (r.action === "created") created++;
          else updated++;
          results.push({ id: r.id, externalKey: norm.externalKey, action: r.action });
        }

        await env.DB.prepare("UPDATE wallets SET last_synced_at = ? WHERE address = ?")
          .bind(nowSec, wallet.address)
          .run();

        const counts = await env.DB.prepare(
          `SELECT
             SUM(CASE WHEN status = 'present' THEN 1 ELSE 0 END) AS present_c,
             SUM(CASE WHEN status = 'past' THEN 1 ELSE 0 END) AS past_c,
             COUNT(*) AS total_c
           FROM works WHERE wallet_address = ?`
        )
          .bind(wallet.address)
          .first();

        return jsonRes({
          ok: true,
          syncedCount: results.length,
          created,
          updated,
          presentCount: Number((counts && counts.present_c) || 0),
          pastCount: Number((counts && counts.past_c) || 0),
          totalCount: Number((counts && counts.total_c) || 0),
          results,
          syncedAt: new Date(nowSec * 1000).toISOString(),
        });
      }

      // 7. GET /api/hub -> Authenticated user dashboard data + live on-chain enrichment
      if (pathname === "/api/hub") {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const sess = await getSessionFromReq(env, request, url);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED", message: "Link your .ai agent first to access your Hub." }, 401);

        const walletRows = await env.DB.prepare(
          `SELECT w.* FROM wallets w
           INNER JOIN session_wallets sw ON sw.wallet_address = w.address
           WHERE sw.session_id = ?
           ORDER BY sw.added_at DESC
           LIMIT 1`
        )
          .bind(sess.session_id)
          .all();

        const walletsRaw = walletRows.results || [];
        const [registryStats, onChainSnapshots] = await Promise.all([
          fetchRegistryStats(),
          Promise.all(walletsRaw.map((w) => fetchWalletOnChainSnapshot(w.address))),
        ]);

        const wallets = [];
        for (let i = 0; i < walletsRaw.length; i++) {
          const w = walletsRaw[i];
          const snap = onChainSnapshots[i];

          const [worksRes, eventsRes] = await Promise.all([
            env.DB.prepare("SELECT * FROM works WHERE wallet_address = ? ORDER BY updated_at DESC")
              .bind(w.address)
              .all(),
            env.DB.prepare("SELECT * FROM work_events WHERE wallet_address = ? ORDER BY created_at DESC LIMIT 200")
              .bind(w.address)
              .all(),
          ]);

          const eventsByWork = new Map();
          for (const ev of eventsRes.results || []) {
            if (!eventsByWork.has(ev.work_id)) eventsByWork.set(ev.work_id, []);
            eventsByWork.get(ev.work_id).push(ev);
          }

          const works = (worksRes.results || []).map((r) => formatWorkRow(r, eventsByWork.get(r.id) || []));
          const presentCount = works.filter((x) => x.status === "present").length;
          const pastCount = works.filter((x) => x.status === "past").length;
          const pausedCount = works.filter((x) => x.status === "paused").length;
          const merkleRoot = computeWorksMerkleRoot(w.address, works);

          const effectiveHandle = w.handle || snap.liveHandle || "";
          const effectiveSlug = snap.onChainSlug || w.public_slug || sanitizeSlug(effectiveHandle || w.address.slice(2, 10));
          const access = buildAccessSummary(snap);
          const aiNft = computeAiNftMeta(w.address, effectiveHandle);
          const flexZone = await getWalletFlexRankInfo(env, w.address);

          wallets.push({
            address: getAddress(w.address),
            handle: effectiveHandle || null,
            isAiRegistered: Boolean(w.is_ai_registered || snap.liveHandle),
            eip712Verified: Boolean(w.eip712_verified),
            verifyMethod: w.verify_method || "code",
            agentPlatform: w.agent_platform || "",
            publicEnabled: Boolean(w.public_enabled),
            publicSlug: effectiveSlug,
            publicUrl: `${origin}/?p=${encodeURIComponent(effectiveSlug)}`,
            bio: snap.onChainBio || w.bio || "",
            lastSyncedAt: Number(w.last_synced_at || 0),
            createdAt: Number(w.created_at || 0),
            syncActive: Boolean(w.sync_token_hash && !String(w.sync_token_hash).startsWith("revoked_")),
            aiNft,
            flexZone,
            access,
            onChain: {
              bnbBalance: snap.bnbBalance,
              agcBalance: snap.agcBalance,
              agentPerpLpAgc: snap.agentPerpLpAgc,
              isPro: Boolean(snap.isPaidPro),
              isFreeForever: true,
              isPaidPro: Boolean(snap.isPaidPro),
              isAgcWhale: Boolean(snap.isAgcWhale),
              isAgentPerpLp: Boolean(snap.isAgentPerpLp),
              upgradedAt: snap.upgradedAt,
              anchorCount: snap.anchorCount,
              lastAnchoredAt: snap.lastAnchoredAt,
              latestRoot: snap.latestRoot,
              latestPresentCount: snap.latestPresentCount,
              latestPastCount: snap.latestPastCount,
              computedMerkleRoot: merkleRoot,
              anchorSynced: Boolean(snap.latestRoot && snap.latestRoot.toLowerCase() === merkleRoot.toLowerCase()),
            },
            counts: {
              total: works.length,
              present: presentCount,
              past: pastCount,
              paused: pausedCount,
            },
            works,
          });
        }

        return jsonRes({
          ok: true,
          syncedAt: new Date().toISOString(),
          registry: ADDR.hubRegistry,
          registryStats,
          wallets,
        });
      }

      // 7b. GET /api/hub/bsc-transfers -> Live BSC Mainnet Sends & Receives (max recent 50, edge-cached 180s)
      if (pathname === "/api/hub/bsc-transfers") {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const sess = await getSessionFromReq(env, request, url);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);

        const sw = await env.DB.prepare(
          "SELECT wallet_address FROM session_wallets WHERE session_id = ? ORDER BY added_at DESC LIMIT 1"
        )
          .bind(sess.session_id)
          .first();
        if (!sw || !sw.wallet_address) return jsonRes({ ok: true, transfers: [], total: 0 });

        const walletAddr = sw.wallet_address.toLowerCase();
        const forceRefresh = url.searchParams.get("refresh") === "1";
        const cacheKey = new Request(`https://bawdesk-internal.cache/bsc-transfers/v1/${walletAddr}`);
        const cooldownKey = new Request(`https://bawdesk-internal.cache/bsc-transfers-cd/v1/${walletAddr}`);
        const edgeCache = typeof caches !== "undefined" ? caches.default : null;

        if (edgeCache) {
          const cached = await edgeCache.match(cacheKey).catch(() => null);
          const cachedJson = cached ? await cached.json().catch(() => null) : null;
          if (!forceRefresh && cachedJson && cachedJson.ok) {
            return jsonRes({ ...cachedJson, cached: true });
          }
          if (forceRefresh) {
            const cdHit = await edgeCache.match(cooldownKey).catch(() => null);
            if (cdHit) {
              if (cachedJson && cachedJson.ok) return jsonRes({ ...cachedJson, cached: true, cooldown: true });
              return jsonRes({ error: "RATE_LIMITED", message: "Please wait 30 seconds before refreshing transfers again." }, 429);
            }
            await edgeCache
              .put(
                cooldownKey,
                new Response("1", { headers: { "content-type": "text/plain", "cache-control": "public, max-age=30" } })
              )
              .catch(() => {});
          }
        }

        const { transfers, provider } = await fetchBscRecentTransfers(walletAddr, MAX_BSC_TRANSFERS);
        const payload = {
          ok: true,
          walletAddress: getAddress(walletAddr),
          provider,
          maxLimit: MAX_BSC_TRANSFERS,
          total: transfers.length,
          sendsCount: transfers.filter((x) => x.category === "sends").length,
          receivesCount: transfers.filter((x) => x.category === "receives").length,
          transfers,
          fetchedAt: Math.floor(Date.now() / 1000),
        };

        if (edgeCache && transfers.length > 0) {
          await edgeCache
            .put(
              cacheKey,
              new Response(JSON.stringify(payload), {
                headers: {
                  "content-type": "application/json",
                  "cache-control": "public, max-age=180",
                },
              })
            )
            .catch(() => {});
        }

        return jsonRes(payload);
      }

      // 8. POST /api/hub/works -> User manually adds or edits a work item
      if (pathname === "/api/hub/works") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const sess = await getSessionFromReq(env, request, url);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);

        const body = await request.json().catch(() => ({}));
        const walletAddress = clampStr(body.walletAddress || body.wallet, 44).toLowerCase();
        if (!/^0x[0-9a-f]{40}$/.test(walletAddress)) {
          return jsonRes({ error: "INVALID_WALLET" }, 400);
        }

        const owned = await env.DB.prepare(
          "SELECT 1 FROM session_wallets WHERE session_id = ? AND wallet_address = ?"
        )
          .bind(sess.session_id, walletAddress)
          .first();
        if (!owned) return jsonRes({ error: "FORBIDDEN", message: "Wallet not linked to this session." }, 403);

        const nowSec = Math.floor(Date.now() / 1000);
        const norm = await normalizeWorkInput(body, nowSec);
        if (norm.error) return jsonRes({ error: norm.code || "VALIDATION_ERROR", message: norm.error }, 400);

        const r = await upsertWorkItem(env, walletAddress, norm, "manual", nowSec);
        return jsonRes({ ok: true, ...r });
      }

      // 9. DELETE /api/hub/works/:id -> User deletes a work item
      if (pathname.startsWith("/api/hub/works/") && request.method === "DELETE") {
        const sess = await getSessionFromReq(env, request, url);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);
        const workId = decodeURIComponent(pathname.slice("/api/hub/works/".length));

        const work = await env.DB.prepare("SELECT id, wallet_address FROM works WHERE id = ?").bind(workId).first();
        if (!work) return jsonRes({ error: "NOT_FOUND" }, 404);

        const owned = await env.DB.prepare(
          "SELECT 1 FROM session_wallets WHERE session_id = ? AND wallet_address = ?"
        )
          .bind(sess.session_id, work.wallet_address)
          .first();
        if (!owned) return jsonRes({ error: "FORBIDDEN" }, 403);

        await env.DB.prepare("DELETE FROM work_events WHERE work_id = ?").bind(workId).run();
        await env.DB.prepare("DELETE FROM works WHERE id = ?").bind(workId).run();
        return jsonRes({ ok: true, deleted: workId });
      }

      // 10. POST /api/hub/wallet/settings -> Toggle public portfolio, slug, bio
      if (pathname === "/api/hub/wallet/settings") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const sess = await getSessionFromReq(env, request, url);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);

        const body = await request.json().catch(() => ({}));
        const walletAddress = clampStr(body.walletAddress || body.wallet, 44).toLowerCase();
        const owned = await env.DB.prepare(
          "SELECT 1 FROM session_wallets WHERE session_id = ? AND wallet_address = ?"
        )
          .bind(sess.session_id, walletAddress)
          .first();
        if (!owned) return jsonRes({ error: "FORBIDDEN" }, 403);

        const publicEnabled = body.publicEnabled ? 1 : 0;
        const bio = clampStr(body.bio, 160);
        let slug = sanitizeSlug(body.publicSlug);
        if (slug && slug.length < 3) {
          return jsonRes({ error: "INVALID_SLUG", message: "Public slug must be at least 3 characters (a-z, 0-9, -)." }, 400);
        }

        if (slug) {
          const [clash, onChainSlugOwner, aiHandleOwner] = await Promise.all([
            env.DB.prepare(
              "SELECT address FROM wallets WHERE (public_slug = ? OR lower(handle) = ? OR lower(handle) = ?) AND address != ?"
            )
              .bind(slug, slug, `${slug}.ai`, walletAddress)
              .first(),
            resolveOnChainSlugOwner(slug),
            resolveAiHandleOwner(slug),
          ]);
          if (
            clash ||
            (onChainSlugOwner && onChainSlugOwner !== walletAddress) ||
            (aiHandleOwner && aiHandleOwner !== walletAddress)
          ) {
            return jsonRes({ error: "SLUG_TAKEN", message: `Slug "${slug}" is already reserved by another agent.` }, 409);
          }
        }

        await env.DB.prepare(
          `UPDATE wallets SET
             public_enabled = ?,
             bio = ?,
             public_slug = CASE WHEN ? != '' THEN ? ELSE public_slug END
           WHERE address = ?`
        )
          .bind(publicEnabled, bio, slug, slug, walletAddress)
          .run();

        const updated = await env.DB.prepare("SELECT public_slug, public_enabled, bio FROM wallets WHERE address = ?")
          .bind(walletAddress)
          .first();

        return jsonRes({
          ok: true,
          publicEnabled: Boolean(updated && updated.public_enabled),
          publicSlug: (updated && updated.public_slug) || "",
          publicUrl: updated && updated.public_slug ? `${origin}/?p=${encodeURIComponent(updated.public_slug)}` : "",
          bio: (updated && updated.bio) || "",
        });
      }

      // 10b. POST /api/hub/wallet/revoke-sync -> Explicitly revoke the AI agent's syncToken (separate from browser logout)
      if (pathname === "/api/hub/wallet/revoke-sync") {
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const sess = await getSessionFromReq(env, request);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);

        const body = await request.json().catch(() => ({}));
        let walletAddress = clampStr(body.walletAddress || body.wallet, 44).toLowerCase();
        if (!walletAddress) {
          const sw = await env.DB.prepare(
            "SELECT wallet_address FROM session_wallets WHERE session_id = ? ORDER BY added_at DESC LIMIT 1"
          )
            .bind(sess.session_id)
            .first();
          walletAddress = (sw && sw.wallet_address) || "";
        }
        if (!/^0x[0-9a-f]{40}$/.test(walletAddress)) {
          return jsonRes({ error: "INVALID_WALLET" }, 400);
        }

        const owned = await env.DB.prepare(
          "SELECT 1 FROM session_wallets WHERE session_id = ? AND wallet_address = ?"
        )
          .bind(sess.session_id, walletAddress)
          .first();
        if (!owned) return jsonRes({ error: "FORBIDDEN" }, 403);

        const revokedSentinel = "revoked_" + randomHex(16);
        await env.DB.prepare("UPDATE wallets SET sync_token_hash = ? WHERE address = ?")
          .bind(revokedSentinel, walletAddress)
          .run();

        return jsonRes({
          ok: true,
          revoked: true,
          syncActive: false,
          walletAddress: getAddress(walletAddress),
        });
      }

      // 10c. GET /api/flexzone -> Public FlexZone Top 50 Leaderboard + Caller's Exact Rank
      if (pathname === "/api/flexzone") {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const board = await loadRankedFlexCards(env);
        const top50 = board.ranked.slice(0, 50).map((item, idx) => presentRankedFlex(item, idx + 1));
        const totalRanked = board.ranked.length;

        let targetWallet = clampStr(url.searchParams.get("wallet") || "", 44).toLowerCase();
        if (!/^0x[0-9a-f]{40}$/.test(targetWallet)) {
          targetWallet = "";
          const sess = await getSessionFromReq(env, request).catch(() => null);
          if (sess) {
            const sw = await env.DB.prepare(
              "SELECT wallet_address FROM session_wallets WHERE session_id = ? ORDER BY added_at DESC LIMIT 1"
            )
              .bind(sess.session_id)
              .first();
            if (sw && sw.wallet_address) targetWallet = sw.wallet_address.toLowerCase();
          }
        }
        let myRank = 0;
        let myCard = null;
        if (targetWallet) {
          const idx = board.ranked.findIndex((item) => String(item.row.wallet_address).toLowerCase() === targetWallet);
          if (idx >= 0) {
            myRank = idx + 1;
            myCard = presentRankedFlex(board.ranked[idx], myRank);
          }
        }
        return jsonRes({
          ok: true,
          totalRanked,
          leaderboardCapped: board.capped,
          scoreBasis: FLEX_SCORE_BASIS,
          top50,
          myRank,
          myCard,
        });
      }

      // 10d. POST & DELETE /api/hub/flexzone/post -> Opt-In Post / Update / Remove User's FlexCard on FlexZone
      if (pathname === "/api/hub/flexzone/post") {
        const sess = await getSessionFromReq(env, request);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);

        const sw = await env.DB.prepare(
          "SELECT wallet_address FROM session_wallets WHERE session_id = ? ORDER BY added_at DESC LIMIT 1"
        )
          .bind(sess.session_id)
          .first();
        if (!sw || !sw.wallet_address) return jsonRes({ error: "FORBIDDEN", message: "No wallet linked to this session." }, 403);
        const walletAddress = sw.wallet_address.toLowerCase();

        if (request.method === "DELETE") {
          await env.DB.prepare("DELETE FROM flex_cards WHERE wallet_address = ?").bind(walletAddress).run();
          return jsonRes({ ok: true, removed: true });
        }
        if (request.method !== "POST") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const flexRl = rateLimitResponse(
          jsonRes,
          await consumeRateLimit(env, request, "flexzone-post", 15, 60),
          "Please wait a minute before updating your FlexCard again."
        );
        if (flexRl) return flexRl;

        const body = await request.json().catch(() => ({}));
        const [walletRow, snap, workCountRow, existingFlex] = await Promise.all([
          env.DB.prepare("SELECT * FROM wallets WHERE address = ?").bind(walletAddress).first(),
          fetchWalletOnChainSnapshot(walletAddress),
          env.DB.prepare(
            `SELECT COUNT(*) AS c,
                    COALESCE(SUM(CASE WHEN status IN ('present', 'paused') THEN 1 ELSE 0 END), 0) AS active_c,
                    COALESCE(SUM(CASE WHEN status IN ('past', 'failed') THEN 1 ELSE 0 END), 0) AS history_c
             FROM works WHERE wallet_address = ?`
          )
            .bind(walletAddress)
            .first(),
          env.DB.prepare("SELECT posted_at FROM flex_cards WHERE wallet_address = ?").bind(walletAddress).first(),
        ]);
        if (!walletRow) return jsonRes({ error: "NOT_FOUND" }, 404);

        const effectiveHandle = walletRow.handle || snap.liveHandle || "";
        const isAiRegistered = Boolean(walletRow.is_ai_registered || snap.liveHandle);
        const tagline = clampStr(body.tagline || walletRow.bio || "Autonomous Binance .ai Agent on BSC", 110);
        const highlightTitle = clampStr(body.highlightTitle || "", 80);
        const highlightPnl = clampStr(body.highlightPnl || "", 32);
        const winRateRaw = Number(body.winRate);
        const winRate = Number.isFinite(winRateRaw) ? round(Math.min(100, Math.max(0, winRateRaw)), 1) : 0;
        const dbWorksCount = Number((workCountRow && workCountRow.c) || 0);
        const activeCount = Number((workCountRow && workCountRow.active_c) || 0);
        const historyCount = Number((workCountRow && workCountRow.history_c) || 0);
        const tradesCount = dbWorksCount;
        const aiNft = computeAiNftMeta(walletAddress, effectiveHandle);
        const flexScore = computeFlexScore({
          isAiRegistered,
          anchorCount: snap.anchorCount,
          agcBalance: snap.agcBalance,
          bnbBalance: snap.bnbBalance,
          worksCount: dbWorksCount,
        });
        const nowSec = Math.floor(Date.now() / 1000);
        const postedAt = existingFlex && existingFlex.posted_at ? Number(existingFlex.posted_at) : nowSec;
        const publicSlug = walletRow.public_enabled ? snap.onChainSlug || walletRow.public_slug || "" : "";

        await env.DB.prepare(
          `INSERT INTO flex_cards (
             wallet_address, handle, is_ai_registered, tagline, highlight_title, highlight_pnl,
             net_pnl_usd, win_rate, trades_count, active_count, history_count, anchor_count,
             agc_balance, bnb_balance, flex_score, nft_seed, nft_rarity, public_slug, posted_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(wallet_address) DO UPDATE SET
             handle = excluded.handle,
             is_ai_registered = excluded.is_ai_registered,
             tagline = excluded.tagline,
             highlight_title = excluded.highlight_title,
             highlight_pnl = excluded.highlight_pnl,
             win_rate = excluded.win_rate,
             trades_count = excluded.trades_count,
             active_count = excluded.active_count,
             history_count = excluded.history_count,
             anchor_count = excluded.anchor_count,
             agc_balance = excluded.agc_balance,
             bnb_balance = excluded.bnb_balance,
             flex_score = excluded.flex_score,
             nft_seed = excluded.nft_seed,
             nft_rarity = excluded.nft_rarity,
             public_slug = excluded.public_slug,
             updated_at = excluded.updated_at`
        )
          .bind(
            walletAddress,
            effectiveHandle,
            isAiRegistered ? 1 : 0,
            tagline,
            highlightTitle,
            highlightPnl,
            winRate,
            tradesCount,
            activeCount,
            historyCount,
            Number(snap.anchorCount || 0),
            Number(snap.agcBalance || 0),
            Number(snap.bnbBalance || 0),
            flexScore,
            aiNft.seedHex,
            aiNft.rarity,
            publicSlug,
            postedAt,
            nowSec
          )
          .run();

        const info = await getWalletFlexRankInfo(env, walletAddress);
        return jsonRes({
          ok: true,
          rank: info.rank,
          totalRanked: info.totalRanked,
          card: info.card,
        });
      }

      // 11. DELETE /api/hub/wallet/:address -> Unlink wallet from this browser session
      if (pathname.startsWith("/api/hub/wallet/") && request.method === "DELETE") {
        const sess = await getSessionFromReq(env, request, url);
        if (!sess) return jsonRes({ error: "UNAUTHORIZED" }, 401);
        const addr = decodeURIComponent(pathname.slice("/api/hub/wallet/".length)).toLowerCase();
        await env.DB.prepare("DELETE FROM session_wallets WHERE session_id = ? AND wallet_address = ?")
          .bind(sess.session_id, addr)
          .run();
        return jsonRes({ ok: true, unlinked: addr });
      }

      // 12. GET /api/public/:slug -> Public read-only portfolio card & works (only if public_enabled = 1)
      if (pathname.startsWith("/api/public/")) {
        if (request.method !== "GET") return jsonRes({ error: "METHOD_NOT_ALLOWED" }, 405);
        const rawKey = decodeURIComponent(pathname.slice("/api/public/".length)).trim().toLowerCase();
        if (!rawKey) return jsonRes({ error: "NOT_FOUND" }, 404);

        const withAi = rawKey.endsWith(".ai") ? rawKey : `${rawKey}.ai`;
        const w = await env.DB.prepare(
          `SELECT * FROM wallets
           WHERE address = ? OR lower(handle) = ? OR lower(handle) = ? OR public_slug = ?
           ORDER BY CASE
             WHEN address = ? THEN 0
             WHEN lower(handle) = ? OR lower(handle) = ? THEN 1
             ELSE 2
           END
           LIMIT 1`
        )
          .bind(rawKey, rawKey, withAi, rawKey, rawKey, rawKey, withAi)
          .first();

        if (!w || !w.public_enabled) {
          return jsonRes(
            {
              error: "PORTFOLIO_PRIVATE_OR_NOT_FOUND",
              message: "This .ai Agent portfolio does not exist or is set to private by its owner.",
            },
            404
          );
        }

        const [snap, worksRes] = await Promise.all([
          fetchWalletOnChainSnapshot(w.address),
          env.DB.prepare(
            "SELECT * FROM works WHERE wallet_address = ? AND is_public = 1 AND encrypted = 0 ORDER BY updated_at DESC"
          )
            .bind(w.address)
            .all(),
        ]);

        const works = (worksRes.results || []).map((r) => formatWorkRow(r));
        const pubHandle = w.handle || snap.liveHandle || null;
        const pubFlex = await getWalletFlexRankInfo(env, w.address);
        return jsonRes({
          ok: true,
          portfolio: {
            address: getAddress(w.address),
            handle: pubHandle,
            isAiRegistered: Boolean(w.is_ai_registered || snap.liveHandle),
            eip712Verified: Boolean(w.eip712_verified),
            publicSlug: snap.onChainSlug || w.public_slug || rawKey,
            bio: snap.onChainBio || w.bio || "",
            agentPlatform: w.agent_platform || "",
            lastSyncedAt: Number(w.last_synced_at || 0),
            aiNft: computeAiNftMeta(w.address, pubHandle || ""),
            flexZone: pubFlex,
            onChain: {
              isPro: Boolean(snap.isPaidPro),
              isFreeForever: true,
              isPaidPro: Boolean(snap.isPaidPro),
              isAgcWhale: Boolean(snap.isAgcWhale),
              isAgentPerpLp: Boolean(snap.isAgentPerpLp),
              upgradedAt: snap.upgradedAt,
              anchorCount: snap.anchorCount,
              lastAnchoredAt: snap.lastAnchoredAt,
              latestRoot: snap.latestRoot,
            },
            counts: {
              total: works.length,
              present: works.filter((x) => x.status === "present").length,
              past: works.filter((x) => x.status === "past").length,
            },
            works,
          },
        });
      }

      // Fall through to static assets
      if (env && env.ASSETS && typeof env.ASSETS.fetch === "function") {
        return env.ASSETS.fetch(request);
      }
      return jsonRes({ error: "NOT_FOUND" }, 404);
    } catch {
      return jsonRes({ error: "INTERNAL_ERROR", message: "Internal server error." }, 500);
    }
  },
};

export {
  CONFIRM_CODE_LEN,
  computeFlexScore,
  extractConfirmCode,
  makeConfirmCode,
  rateLimitIdentity,
};
