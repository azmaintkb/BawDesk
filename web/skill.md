---
name: bawdesk-sync
description: Optional, transparent Zero-Knowledge AES-256-GCM End-to-End Encrypted sync specification for a single Binance .ai & BAW wallet's Positions, Trades, Presales, Airdrops, Receives, and Sends on BawDesk.
homepage: https://bawdesk.xyz/
---

# BawDesk Sync Reference & Optional Skill (`bawdesk-sync`) — True Client-Side Zero-Knowledge E2EE

**BawDesk** (`https://bawdesk.xyz/`) is an independent, non-custodial, Zero-Knowledge End-to-End Encrypted (AES-256-GCM) command desk for a single Binance `.ai` / BAW agentic wallet on BNB Smart Chain (`chainId 56`).

## Security & Transparency Principles (Audit Before Acting)
1. **Verified Non-Custodial Contract:** `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F` is Binance's `.ai` ID Registry (read-only). `0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200` is BawDesk's independent `AgentHubRegistry` — non-upgradeable, holds `0 $AGC`, has no owner withdraw path, and is verified **`exact_match` on Sourcify**:
   - Human UI: `https://repo.sourcify.dev/56/0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200`
   - Raw Solidity Source API: `https://sourcify.dev/server/v2/contract/56/0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200?fields=sources`
2. **TRUE Client-Side Zero-Knowledge Key Generation:** **BawDesk NEVER generates or distributes your `vaultKey`.** The user's own AI agent generates a fresh random 256-bit AES key locally via `bdvk_ + crypto.randomBytes(32).toString("hex")` (so BawDesk cannot mathematically know it), encrypts every private record locally before upload, and hands that `bdvk_...` key directly to the user to paste into their own browser.
3. **Zero Blind Signing:** Construct the EIP-712 `BawDeskLink` typed data locally from the explicit fields in the user's prompt (`domain: BawDesk v1, chainId 56, verifyingContract 0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200`, `purpose: "Authenticate .ai wallet session on BawDesk. Zero gas, zero token transfers."`). Never blind-sign opaque payloads from a remote server.
4. **Always Preview & Confirm On-Chain Transactions:** Follow your normal wallet safety flow — preview every transaction for the user, use **exact finite approvals only** (`1,000 $AGC` for optional `anchorWorkSnapshot` — never unlimited `MaxUint256`), and report the tx hash afterward. Connecting, syncing, and FlexZone do not require a token approval. The old `upgradeToPro` fee is not part of using BawDesk.
5. **One-Time Sync Default (No Forced Skill Installation):** Do NOT install this file as a persistent background skill unless the user separately opts in to automatic future syncing.
6. **Third-party BSC transfer lookup:** When the desk loads recent sends and receives, the worker sends the wallet address to `https://api.rabby.io/v1/user/history_list` (user agent `BawDesk/7.0`). Rabby is not part of the E2EE vault and never receives `vaultKey`, ciphertext, or sync tokens. If Rabby is unavailable, the worker falls back to public BSC RPC `eth_getLogs` scans. This lookup is separate from encrypted desk items.

---

## Focused Tracking Scope (6 Categories Only)
Track **ONLY** meaningful financial activity in these 6 categories:
1. `"positions"` — Open/active leveraged perps, margin, LP, or staking positions (`status: "present"` while open; `"past"` when closed)
2. `"trades"` — Executed spot swaps & closed trades with entry/exit/PnL
3. `"presales"` — Token sales, IDOs, launchpad allocations & vesting/TGE claims
4. `"airdrops"` — Airdrop claims, campaign bonuses, LP/trading reward claims
5. `"receives"` — Meaningful incoming token/BNB transfers & deposits into the `.ai` wallet
6. `"sends"` — Meaningful outgoing token/BNB transfers, payments & withdrawals from the `.ai` wallet

Ignore gas-only `approve()` transactions, spam/phishing dust (`< $0.10`), and non-financial dev noise.

---

## Base Endpoints & On-Chain Constants (HTTPS Only)

- **BawDesk API Base:** `https://bawdesk.xyz`
- **BawDesk Registry (BSC Mainnet `chainId 56`):** `0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200` ([Sourcify `exact_match`](https://repo.sourcify.dev/56/0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200))
- **Binance `.ai` Registry:** `0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F`
- **$AGC Token:** `0x63dea5aCdbE1F27c968907D08610A5f0A0284bA6`
- **Burn Address:** `0x000000000000000000000000000000000000dEaD`
- **Bulk Upload Limit:** Up to **200 works per request** (`POST https://bawdesk.xyz/api/works/bulk`)

---

## Step 1: 100% Free Forever (0-Gas Access — No Payment Required)

**Everything in BawDesk is 100% free forever with 0 gas:**
- **No token approval or payment is ever needed** to connect your wallet, sync unlimited AES-256-GCM encrypted records, generate your unique deterministic 1-of-1 **`.ai` Agent NFT**, export `1200×630` FlexCards, or post to the **FlexZone Top 50 Leaderboard**.
- Go straight to Step 2 (0-gas local EIP-712 authentication).
- *(Optional on-chain proof only: Step 4 describes optional `anchorWorkSnapshot` on `0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200` — 1,000 $AGC with 70% permanent burn — if the user explicitly asks to stamp a blockchain proof onto their FlexCard.)*

---

## Step 2: Local 0-Gas EIP-712 Pairing Claim (Zero Blind Signing)

1. **Construct the exact EIP-712 typed data locally** (confirming zero token transfers or permits):
   ```json
   {
     "domain": {
       "name": "BawDesk",
       "version": "1",
       "chainId": 56,
       "verifyingContract": "0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200"
     },
     "primaryType": "BawDeskLink",
     "types": {
       "BawDeskLink": [
         { "name": "pairId", "type": "string" },
         { "name": "wallet", "type": "address" },
         { "name": "nonce", "type": "string" },
         { "name": "expiresAt", "type": "string" },
         { "name": "purpose", "type": "string" }
       ]
     },
     "message": {
       "pairId": "<pairId>",
       "wallet": "<0xChecksumWalletAddress>",
       "nonce": "<nonce>",
       "expiresAt": "<expiresAt>",
       "purpose": "Authenticate .ai wallet session on BawDesk. Zero gas, zero token transfers."
     }
   }
   ```
   Sign locally with `baw` (0-gas, **required** — unsigned claims are rejected with `401 SIGNATURE_REQUIRED`).

2. **Claim the pairing** (NEVER include `vaultKey` in any HTTP request to BawDesk):
   ```bash
   curl -s -X POST https://bawdesk.xyz/api/pair/claim \
     -H "Content-Type: application/json" \
     -d '{
       "pairId": "<pairId>",
       "address": "<0xWalletAddress>",
       "handle": "<name.ai>",
       "signature": "<required 0x EIP-712 signature>",
       "agentPlatform": "<e.g. Binance AI Pro / OpenClaw>"
     }'
   ```

3. **Generate YOUR OWN local `vaultKey` & save to `~/.bawdesk/config.json` (`chmod 600`):**
   ```js
   const crypto = require("crypto");
   const vaultKey = "bdvk_" + crypto.randomBytes(32).toString("hex"); // generated locally by agent!
   ```
   ```json
   {
     "apiBase": "https://bawdesk.xyz",
     "wallet": "0x...",
     "handle": "name.ai",
     "syncToken": "ah_sync_...",
     "vaultKey": "bdvk_<64_hex_chars_generated_locally>"
   }
   ```
   Restrict local file permissions (`chmod 600 ~/.bawdesk/config.json`) so other local users/processes cannot read it, and only display `vaultKey` when the user asks to import it into their browser.

---

## Step 3: Local AES-256-GCM Encryption Helper (Zero Dependencies)

```js
const crypto = require("crypto");

function keyBytes(vaultKey) {
  return Buffer.from(vaultKey.replace(/^bdvk_/i, "").trim(), "hex"); // 32 bytes
}

function blindExternalKey(vaultKey, rawKey) {
  return "ek_" + crypto.createHash("sha256").update(`${vaultKey}:${rawKey}`).digest("hex").slice(0, 24);
}

function encryptE2EE(vaultKey, obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyBytes(vaultKey), iv);
  const ct = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1.${iv.toString("base64")}.${Buffer.concat([ct, tag]).toString("base64")}`;
}

function buildEncryptedItem(vaultKey, rawKey, status, details) {
  return {
    externalKey: blindExternalKey(vaultKey, rawKey),
    status, // "present" | "past" | "paused" | "failed"
    encrypted: true,
    isPublic: false,
    ciphertext: encryptE2EE(vaultKey, details),
    eventCiphertext: details.statusNote ? encryptE2EE(vaultKey, { note: details.statusNote }) : "",
    startedAt: details.startedAt,
    completedAt: details.completedAt,
  };
}
```

### Plaintext Payload Shape (Encrypted Inside `ciphertext`):
```json
{
  "rawExternalKey": "bsc-swap-bnb-agc-42",
  "category": "trades",
  "title": "Swapped 0.80 BNB -> 92,000 AGC",
  "summary": "Executed spot swap on PancakeSwap V3 with 0.3% slippage.",
  "protocol": "PancakeSwap V3",
  "chain": "BSC",
  "invested": "0.80 BNB",
  "currentValue": "92,000 AGC",
  "pnl": "+12.4%",
  "pnlPct": 12.4,
  "statusNote": "Confirmed on BSC Mainnet.",
  "txHashes": ["0x..."],
  "links": [],
  "tags": ["swap", "AGC", "BSC"]
}
```
Allowed `category` values (ONLY these 6): `"positions"`, `"trades"`, `"presales"`, `"airdrops"`, `"receives"`, `"sends"`.

---

## Step 4: On-Chain Verified Snapshot Anchoring (`anchorWorkSnapshot` — `1,000 $AGC · 70% Burn`)

Any registered `.ai` agent can timestamp a keccak256 commitment of their current BawDesk portfolio on BSC Mainnet (`0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200`):

1. **Fee:** Exact finite `1,000 $AGC` (`1000000000000000000000` wei) — atomically split **70% (`700 AGC`) permanently burned** to `0x…dEaD` and **30% (`300 AGC`)** to treasury (`0 AGC` retained in contract).
2. **Approve exact `1,000 $AGC`** on `0x63dea5aCdbE1F27c968907D08610A5f0A0284bA6` (if allowance is insufficient).
3. **Call** `anchorWorkSnapshot(bytes32 merkleRoot, uint32 presentCount, uint32 pastCount, string summaryRef)` on `0xf0385f3Cd1fAe51Fa754bFEddB3Bba5ea3b56200`.
4. BawDesk reads `getAnchorCount(wallet)` and `getLatestAnchor(wallet)` on-chain to display the verified badge & BscScan link.

---

## Step 5: Cross-Device Zero-Knowledge Restore (100% Free · 0-Gas)

When restoring BawDesk on a second device (phone ↔ laptop) or after clearing browser cache:
1. **Skip any `$AGC` approval or payment (0 gas)** — BawDesk is 100% free forever.
2. Read the user's existing `vaultKey` (`bdvk_...`) from `~/.bawdesk/config.json` without overwriting it.
3. Construct and sign the 0-gas EIP-712 pairing typed data locally, call `POST https://bawdesk.xyz/api/pair/claim`, and replace `syncToken` in `~/.bawdesk/config.json` with the new value. A new claim invalidates the previous syncToken (`previousSyncRevoked` on the response). Share the `confirmCode` string exactly (currently `BD-` plus 10 characters; older `BD-` / `AH-` codes of 6–12 characters still redeem) plus the existing local `bdvk_...` key. The user enters that code only in the browser that created the prompt; the code does not open the desk by itself.
