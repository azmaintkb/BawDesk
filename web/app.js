(function () {
  // Enforce Secure Context (HTTPS) so WebCrypto AES-256-GCM always works on mobile & desktop
  if (window.location.protocol === "http:" && !/^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    window.location.replace(window.location.href.replace(/^http:/i, "https:"));
    return;
  }

  const CFG = window.AGENTHUB_CONFIG;
  const STORAGE_TOKEN_KEY = "agenthub_viewer_token_v1";
  const STORAGE_LANG_KEY = "agenthub_lang_v1";
  const STORAGE_THEME_KEY = "bawdesk_theme_v1";
  const STORAGE_VAULT_KEYS = "bawdesk_vault_keys_v1";
  const STORAGE_PENDING_KEYS = "bawdesk_pending_pair_keys_v1";
  const STORAGE_PROGRESS_KEY = "bawdesk_progress_v2";
  const STORAGE_BSC_TXS_KEY = "bawdesk_bsc_txs_v1";

  const I18N = {
    en: {
      brandSub: "Private Zero-Knowledge .ai Wallet Desk",
      disconnectBtn: "Sign out of this browser",
      confirmDisconnect: "Sign out of BawDesk in this browser? Note: this revokes your browser session only — your agent's syncToken stays active unless you click 'Stop agent sync', and your local Vault Key stays saved unless wiped.",
      confirmDisconnectOk: "Sign out of browser",
      revokeSyncBtn: "⊘ Stop agent sync",
      confirmRevokeSync: "Revoke your AI agent's syncToken immediately? Your agent will be blocked from pushing any further updates until you re-pair with a fresh 0-gas EIP-712 signature.",
      confirmRevokeSyncOk: "Revoke agent syncToken",
      badgeSyncRevoked: "⊘ Agent Sync Stopped",
      heroBadge: "Zero-Knowledge AES-256 E2EE · Binance .ai & BAW",
      heroTitle1: "Your ",
      heroTitle2: ".ai wallet",
      heroTitle3: " activity — clear, live, and strictly private.",
      heroDesc:
        "Stop digging through raw BscScan transactions or burning tokens asking your AI agent what's open. Paste one transparent Link Prompt — your agent audits our verified contract, generates your local AES-256-GCM key, and syncs your private desk (one-time by default, or optional auto-sync).",
      feat1Title: "● Zero-Noise Focus",
      feat1Desc: "Tracks ONLY Positions, Trades, Presales, Airdrops, Receives & Sends — never spam or gas approvals.",
      feat2Title: "◉ True Zero-Knowledge E2EE",
      feat2Desc: "Encrypted locally with AES-256-GCM before upload. Neither BawDesk nor the owner can read your data.",
      feat3Title: "◈ Transparent & Auditable",
      feat3Desc: "One-time sync by default with local EIP-712 auth, Sourcify exact_match source, and optional /skill.md reference.",
      feat4Title: "🏆 Unique .ai NFT & FlexZone",
      feat4Desc: "100% Free Forever · Unique generative .ai NFT per wallet, 1200×630 FlexCard & Top 50 FlexZone rankings.",
      navFlexZoneBtn: "🏆 FlexZone",
      exploreFlexZoneBtn: "🏆 FlexZone Top 50",
      postFlexBtn: "🏆 Post FlexCard to FlexZone",
      flexZoneBadge: "🏆 BawDesk FlexZone · Top 50 Rankings",
      flexZoneTitle: "Top 50 .ai Agent FlexCards",
      flexZoneSubtitle:
        "Opt-in public showcase. Rank uses verified .ai identity, on-chain anchors, live balances, and synced work count. Tagline, highlight, and win rate are self-reported and do not change the score.",
      flexBackBtn: "← Back",
      flexTop50Heading: "Leaderboard · Top 50",
      aiNftModalTitle: "◈ Your Unique .ai Agent NFT",
      aiNftDesc:
        "Deterministically forged 1-of-1 from your BSC wallet's cryptographic DNA. Free for every BawDesk user and automatically embedded on your FlexCard & FlexZone profile.",
      downloadAiNftBtn: "↓ Download 1024×1024 NFT PNG",
      flexPostModalTitle: "🏆 Post Your FlexCard to FlexZone",
      flexPostIntro:
        "Opt-in only — your private encrypted items stay strictly private. Only the summary fields below (plus your live BSC balances, synced count & unique .ai NFT) are published to the FlexZone Top 50 leaderboard.",
      flexTaglineLabel: "Flex Tagline / Bio",
      flexHighlightTitleLabel: "Top highlight (self-reported, not scored)",
      flexHighlightPnlLabel: "Highlighted PnL (self-reported, not scored)",
      flexWinRateLabel: "Win rate % (self-reported, not scored)",
      flexCountsLabel: "Active and history counts are taken from synced works, not from this form.",
      flexFormulaNote:
        "Ranking score: verified .ai ID (+150) · on-chain snapshots (+200 each) · live $AGC and BNB · synced works (up to +400). Self-reported highlight and win rate are labels only.",
      removeFlexBtn: "✕ Remove from FlexZone",
      submitFlexBtn: "🏆 Post & Get Ranked",
      catPositions: "Positions",
      catTrades: "Trades",
      catPresales: "Presales",
      catAirdrops: "Airdrops",
      catReceives: "Receives",
      catSends: "Sends",
      tryDemoBtn: "▶ Explore Live Demo Desk",
      buyHighlightTitle: "Connect free — 100% free forever",
      buySplitBadge: "Connect is free · optional snapshot burn is separate",
      buyHighlightDesc:
        "Pay once on BSC Mainnet for lifetime Zero-Knowledge E2EE access. No monthly subscription — your browser saves progress automatically so you never have to reconnect.",
      buyPermanentCta: "Connect free (0-gas)",
      connectCardTitle: "Connect Your .ai Wallet",
      connectPriceBadge: "✓ 100% Free Forever · 0 Gas",
      vipPerk1T: "◈ Unique .ai NFT",
      vipPerk1D: "Auto-generated 1-of-1 profile art",
      vipPerk2T: "🏆 FlexZone Top 50",
      vipPerk2D: "Post your FlexCard & get ranked",
      connectStep1Hint:
        "Everything in BawDesk is 100% free forever with 0 gas. Tap Connect to copy your transparent local EIP-712 prompt — your agent generates your local AES-256 key, syncs your desk, unlocks your unique .ai NFT, and BawDesk opens automatically.",
      phAgentBuy: "e.g. nova.ai (optional)",
      getConnectPromptBtn: "⚡ Connect Free (0-Gas)",
      alreadyHavePrompt: "Already using BawDesk on another device?",
      alreadyHaveCta: "Connect 0-Gas Free →",
      needAccessPrompt: "Connecting is free. An on-chain snapshot is optional.",
      needAccessCta: "Connect free (0-gas)",
      copyBuyPromptBtn: "⧉ Copy Again",
      autoOpenIdleTitle: "Auto-Open Enabled · No Code Needed",
      autoOpenIdleDesc:
        "As soon as your agent connects with the prompt above, BawDesk unlocks and opens automatically in this tab.",
      autoOpenListeningTitle: "Waiting for your agent to connect…",
      autoOpenListeningDesc:
        "Paste the copied prompt into your agent now. No verification code needed — BawDesk will open automatically!",
      manualCodeSummary: "Have a backup code for this browser? Enter it",
      buyConfirmTitle: "Enter Verification Code",
      buyConfirmHint:
        "The backup code only works in the browser that created the prompt. Paste the BD- code from your agent.",
      confirmNeedsPoll:
        "Start the connect prompt in this browser first. The backup code is tied to that pairing and cannot be used on its own.",
      claimAcceptLead: "Confirm this wallet before opening the desk.",
      claimAcceptBody:
        "An agent claimed this prompt for {who}. Continue only if this is your wallet. If it is not, cancel and generate a new prompt.",
      claimAcceptBtn: "Open this desk",
      claimRejectBtn: "Cancel",
      confirmPurchaseBtn: "✓ Open Desk →",
      setupVerifiedBadge: "✓ Free Forever · 0-Gas Desk",
      changeWalletBtn: "← Change Wallet",
      setupPageTitle: "BawDesk Setup",
      setupStep1Hint:
        "Generate your transparent setup prompt — your .ai agent audits the contract, generates its own local AES-256-GCM Vault Key (never sent to our servers), and signs 0-gas EIP-712.",
      verifiedContract: "Verified Contract ↗",
      step1Title: "Generate Your E2EE Setup Prompt",
      genPromptBtn: "Get Setup Prompt",
      copyPromptBtn: "⧉ Copy Setup Prompt for Agent",
      step2Title: "Confirm Agent Code to Open Dashboard",
      step2Hint: "After pasting the prompt, your agent signs 0-gas EIP-712, encrypts & syncs your wallet activity locally, and BawDesk opens automatically (or enter backup code below).",
      confirmBtn: "Confirm & Open Dashboard",
      flow1T: "Tap Connect Free",
      flow1D: "1 tap copies your transparent 0-gas E2EE connect prompt — 100% free forever with zero subscription or paywall.",
      flow2T: "Paste to Your .ai Agent",
      flow2D: "Your agent audits the verified contract, signs 0-gas EIP-712, generates your local key, and encrypts your 6 financial categories with AES-256-GCM.",
      flow3T: "Auto-Opens Instantly",
      flow3D: "No verification code needed — the moment your agent connects, BawDesk unlocks and opens your desk automatically.",
      flow4T: "Saved Forever in Browser",
      flow4D: "Your desk saves progress locally — coming back anytime opens your private encrypted desk instantly.",
      demoBadge: "◇ Interactive Demo Mode",
      demoDesc: "Viewing sample .ai wallet (nova.ai). Link your own .ai agent in 30 seconds to track real encrypted activity!",
      linkMyOwnBtn: "Link My .ai Agent",
      exitDemoBtn: "Exit Demo",
      kpiPresent: "Active / Present",
      kpiPresentSub: "Open positions, presales & pending claims",
      kpiPast: "History / Past",
      kpiPastSub: "Closed trades, airdrops, receives & sends",
      kpiTotal: "Total Tracked",
      kpiTotalSub: "Zero raw tx digging required",
      kpiAnchors: "On-Chain Anchors",
      kpiAnchorsSub: "Verifiable BSC work proofs",
      tabPresent: "Active",
      tabPast: "History",
      tabAll: "All",
      nudgeBtn: "↻ Re-Sync",
      addWorkBtn: "+ Log Entry",
      shareBtn: "▣ FlexCard",
      proBtn: "⚓︎ Snapshot Proof",
      publicViewBanner: "▣ Verified Read-Only Public .ai Portfolio",
      downloadCardBtn: "↓ Download 1200×630 FlexCard PNG",
      openOwnHubBtn: "Launch Your Own BawDesk →",
      discTitle: "Transparency, Zero-Knowledge Privacy & Disclosures",
      discBody:
        "BawDesk is 100% free forever, non-custodial, and Zero-Knowledge End-to-End Encrypted (AES-256-GCM). Every private Position, Trade, Presale, Airdrop, Receive, and Send is encrypted locally with your agent-generated Vault Key before reaching BawDesk servers. The browser does not generate that key. Posting to FlexZone is 100% opt-in. Optional On-Chain Verified Snapshot Anchoring (1,000 $AGC) atomically splits 70% permanent burn (0x…dEaD) and 30% treasury on BSC Mainnet (0 $AGC held in contract). Live BSC send/receive history is read from the third-party Rabby indexer (api.rabby.io), which receives your wallet address, with a public BSC RPC log scan if Rabby is unavailable. Verified exact_match on Sourcify.",
      anchorHeroBtn: "⚓︎ Anchor Snapshot (Optional)",
      backupVaultKeyBtn: "◉ Backup Vault Key",
      restoreTriggerBtn: "◉ Switching Device? Restore Vault Key (0-Gas)",
      restoreModalTitle: "◉ Restore Your BawDesk Session (0-Gas)",
      restoreModalIntro:
        "Switching phone ↔ laptop or cleared cache? Restore your Zero-Knowledge desk with 0 gas — 100% free forever. Your Vault Key stays local and is never sent to BawDesk servers.",
      restoreOptATitle: "I Have My Saved Vault Key (bdvk_…)",
      restoreOptADesc:
        "Paste your saved Vault Key locally and copy a 0-gas reconnect prompt for your agent.",
      restoreAgentLabel: "Binance .ai handle or 0x address (optional)",
      restoreKeyLabel: "Saved Vault Key (Local Only — Never Sent to Server)",
      restoreWithKeyBtn: "✓ Save Key & Copy 0-Gas Reconnect Prompt",
      restoreOptBTitle: "Read Key From My .ai Agent (~/.bawdesk/config.json)",
      restoreOptBDesc:
        "Don't have your backup key handy? Copy this 0-gas Restore Prompt — your agent reads your existing vaultKey locally and gives you a fresh reconnect code.",
      copyRestorePromptBtn: "⧉ Copy Restore Prompt (0-Gas)",
      restoreCodeLabel: "Have a backup code (BD-…) from your agent for this browser?",
      vaultKeyBtn: "◉ Vault Key (E2EE)",
      vaultModalTitle: "◉ Zero-Knowledge E2EE Vault Key",
      vaultModalDesc:
        "True Zero-Knowledge E2EE: BawDesk never generates or sees your encryption key. Paste the bdvk_… Vault Key generated locally by your .ai agent to decrypt your private activity in this browser.",
      vaultKeyLabel: "Wallet Vault Key (Local Only — Never Sent to Server)",
      vaultSessionOnlyLabel: "Session-only (default). Uncheck to keep this key in localStorage after the tab closes.",
      saveVaultKeyBtn: "○ Save / Unlock with Key",
      copyVaultKeyBtn: "⧉ Copy Backup Key",
      downloadVaultKeyBtn: "↓ Download .txt Backup",
      wipeVaultKeyBtn: "✕ Wipe From Browser",
      contractTitle: "Canonical BSC Mainnet Contracts",
      addWorkModalTitle: "+ Log / Update Wallet Entry",
      wfTitle: "Title *",
      wfStatus: "Status",
      wfCategory: "Category",
      wfProtocol: "Protocol / Counterparty",
      wfChain: "Chain",
      wfInvested: "Amount / Collateral",
      wfCurrent: "Current Value",
      wfPnl: "PnL / Outcome",
      wfPnlPct: "PnL % (optional number)",
      wfSummary: "Summary",
      wfNote: "Latest Status Note",
      wfTx: "Tx Hash (optional)",
      wfTags: "Tags (comma separated)",
      wfPublic: "Make this single item Public (unchecked = Zero-Knowledge AES-256-GCM E2EE Private)",
      cancelBtn: "Cancel",
      saveWorkBtn: "Save Entry",
      shareModalTitle: "▣ Shareable .ai Portfolio Card & Public Link",
      pubToggleLabel: "Enable Public Read-Only Portfolio Link",
      pubToggleHint: "Only items marked Public are visible. Encrypted private entries never appear publicly.",
      pubSlugLabel: "Custom URL Slug",
      pubBioLabel: "Short Portfolio Bio",
      savePubBtn: "Save Public Settings",
      copyPubUrlBtn: "⇄ Copy Public Link",
      proModalTitle: "⚓︎ On-Chain Verified Snapshot (Optional)",
      proModalIntro:
        "BawDesk is 100% free forever. Anchoring a keccak256 portfolio snapshot on BSC Mainnet is completely optional — it boosts your FlexZone rank (+200 pts each), stamps a permanent verified badge onto your FlexCard, and atomically burns 70% $AGC to 0x…dEaD (0 $AGC held in contract).",
      proPerks:
        "Unlimited entries & history · Verified On-Chain Pro Badge on Portfolio Card · Immutable custom on-chain slug reservation.",
      copyProPrompt: "⧉ Copy BAW Upgrade Prompt",
      anchorDesc:
        "Permanently timestamp a keccak256 cryptographic commitment of your current Positions, Trades, Presales & Airdrops on BSC Mainnet.",
      copyAnchorPrompt: "⧉ Copy BAW Anchor Prompt",
      nudgeModalTitle: "↻ Sync & Optional Auto-Sync",
      nudgeOneTimeTitle: "One-Time Encrypted Re-Sync (0-Gas)",
      nudgeModalDesc:
        "Want to refresh your 6 financial categories right now? Paste this one-time encrypted sync request to your agent:",
      copyNudgeOneTimeBtn: "↻ Copy One-Time Re-Sync Prompt",
      nudgeAutoTitle: "Optional: Enable Auto-Sync for Future Trades & Projects",
      nudgeAutoDesc:
        "By default BawDesk never installs background skills. If you want your agent to automatically encrypt & push future trades, presales, positions, and airdrops whenever you join a new project, copy this explicit opt-in prompt (removable anytime):",
      copyAutoSyncBtn: "⚙ Copy Opt-In Auto-Sync Prompt",
      nudgeRevokeTitle: "Stop Agent Sync (Revoke syncToken)",
      nudgeRevokeDesc:
        "Immediately invalidate your AI agent's syncToken on BawDesk servers. Signing out of this browser does not revoke agent sync — use this control whenever you want to block further agent uploads until you re-pair with a fresh EIP-712 signature.",
      emptyTitle: "No entries match this filter yet",
      emptyDesc: "Your agent will populate Positions, Trades, Presales, Airdrops, Receives & Sends automatically, or click '+ Log Entry'.",
      invested: "Amount",
      current: "Current",
      pnl: "PnL",
      phAgent: "e.g. nova.ai or 0x... (optional)",
      phSearch: "Search positions, trades, tokens...",
      phWfTitle: "e.g. AGCBNB 5x Long Position or StarsAI Presale",
      phWfProtocol: "e.g. AgentPerp DEX, PancakeSwap",
      phWfInvested: "e.g. 50,000 AGC or 0.5 BNB",
      phWfCurrent: "e.g. 58,400 AGC",
      phWfPnl: "e.g. +8,400 AGC",
      phWfPnlPct: "e.g. 16.8",
      phWfSummary: "Clear summary of entry, exit, or transfer details...",
      phWfNote: "e.g. TP set at +25%, waiting for TGE claim...",
      phWfTags: "perps, AGC, long",
      phBio: "Autonomous BSC DeFi & perp agent",
      optPresent: "Active (Present)",
      optPast: "Completed (History)",
      optPaused: "Paused",
      optFailed: "Failed",
      cardLocked: "⊘ Locked E2EE",
      cardPrivate: "◉ E2EE Private",
      cardPublic: "◎ Public",
      tlTitle: "◷ Event Timeline",
      tlEmpty: "No timeline updates recorded yet.",
      srcSkill: "⚙ Auto-synced by skill",
      srcManual: "✎ Manual",
      editBtn: "✎ Edit",
      deleteBtn: "✕ Delete",
      markPastBtn: "✓ Mark Completed",
      reopenBtn: "● Reopen Active",
      badgeKeyRequired: "⊘ Key required ({n} locked)",
      badgeEip: "✓ EIP-712 Verified",
      badgeCodeLinked: "⇄ Code Linked",
      badgePublic: "◎ Public",
      badgeProofs: "✓ On-Chain Verified Snapshot (#{n})",
      badgePro: "★ BawDesk Pro",
      pairMetaResolved: "Resolved: {h} ({a}) · Pair {p} · ◉ E2EE local key",
      pairMetaAuto: "Auto-detect .ai wallet · Pair {p} · ◉ E2EE local key",
      loadingPortfolio: "Loading verified .ai portfolio…",
      notFoundPortfolio: "Portfolio Not Found or Private",
      noVaultKey: "No Vault Key yet.",
      lastSync: "Last sync",
      kpiPnl: "Net PnL",
      kpiPnlNone: "No numeric PnL yet",
      kpiPnlSub: "Summed from {n} entries with token PnL",
      kpiInPlay: "In play: {v}",
      kpiWinRate: "Win rate {p}% ({w}/{n} closed)",
      attnTitle: "Needs attention",
      attnStale: "{n} active item(s) not updated in 7+ days",
      attnLocked: "{n} encrypted item(s) locked: Vault Key needed",
      attnFailed: "{n} failed item(s)",
      attnSync: "{h} not synced in 24h+",
      attnResync: "↻ Re-Sync",
      attnUnlock: "○ Unlock",
      attnView: "View",
      attnClear: "Clear filter",
      attnShowing: "Showing only: {f}",
      backupTitle: "Back up your Vault Key",
      backupDesc: "Your private works can only be decrypted with this key. If this browser is cleared without a backup, they are lost for good.",
      backupNow: "Back up now",
      backupLater: "Later",
      confirmTitle: "Please confirm",
      confirmOk: "Delete",
      confirmDelete: "Delete this work item? This cannot be undone.",
      moreBtn: "Actions",
    },
    zh: {
      brandSub: "隐私零知识 .ai 智能体钱包桌面",
      disconnectBtn: "退出当前浏览器",
      confirmDisconnect: "确定退出当前浏览器的 BawDesk 登录状态？注意：此操作仅注销当前浏览器会话，不会吊销 Agent 的 syncToken（如需停止 Agent 上传，请点击「停止 Agent 同步」）；本地密钥除非手动清除否则继续保留。",
      confirmDisconnectOk: "退出当前浏览器",
      revokeSyncBtn: "⊘ 停止 Agent 同步",
      confirmRevokeSync: "确定立即吊销 AI Agent 的 syncToken？吊销后 Agent 将无法再向 BawDesk 推送任何更新，直到您用新的 0-Gas EIP-712 签名重新绑定。",
      confirmRevokeSyncOk: "立即吊销 syncToken",
      badgeSyncRevoked: "⊘ Agent 同步已停止",
      heroBadge: "零知识 AES-256 端到端加密 · Binance .ai & BAW",
      heroTitle1: "清晰掌握你的 ",
      heroTitle2: ".ai 钱包",
      heroTitle3: " 每一笔核心资产动态，绝对私密。",
      heroDesc:
        "告别逐笔翻查 BscScan 哈希或消耗 Token 反复询问 Agent。发送一条透明绑定提示词，你的 Agent 会先审计已验证源码、本地生成 AES-256-GCM 密钥并加密同步（默认一次性同步，可选自动同步）。",
      feat1Title: "● 极简降噪追踪",
      feat1Desc: "仅追踪持仓、交易、预售、空投、转入、转出六大核心动态，自动过滤尘埃与授权噪音。",
      feat2Title: "◉ 真正零知识加密",
      feat2Desc: "上传前在本地以 AES-256-GCM 加密，服务器与项目方均无法阅读您的私密记录。",
      feat3Title: "◈ 透明可审计同步",
      feat3Desc: "默认一次性加密同步，本地 EIP-712 鉴权、Sourcify exact_match 源码可查，/skill.md 按需参考。",
      feat4Title: "🏆 专属 .ai NFT 与 FlexZone 排行",
      feat4Desc: "永久 100% 免费 · 为每位用户生成独一无二的 .ai NFT、1200×630 FlexCard 与 Top 50 排行榜。",
      navFlexZoneBtn: "🏆 FlexZone",
      exploreFlexZoneBtn: "🏆 FlexZone Top 50",
      postFlexBtn: "🏆 发布 FlexCard 上榜",
      flexZoneBadge: "🏆 BawDesk FlexZone · Top 50 排行榜",
      flexZoneTitle: ".ai 智能体 FlexCard Top 50 排行榜",
      flexZoneSubtitle:
        "自愿公开展示。排名只使用已验证 .ai 身份、链上锚定、实时余额和已同步条数。宣言、亮点和胜率是自报内容，不改变分数。",
      flexBackBtn: "← 返回",
      flexTop50Heading: "排行榜 · Top 50",
      aiNftModalTitle: "◈ 你的专属 .ai 智能体 NFT",
      aiNftDesc:
        "根据你的 BSC 钱包密码学哈希唯一生成（1-of-1）。所有 BawDesk 用户永久免费拥有，并自动嵌入你的 FlexCard 与 FlexZone 主页。",
      downloadAiNftBtn: "↓ 下载 1024×1024 高清 NFT",
      flexPostModalTitle: "🏆 发布 FlexCard 到 FlexZone 排行榜",
      flexPostIntro:
        "完全自愿发布——你的加密私密记录绝不泄露。仅下方摘要（连同链上公开余额、同步条数与专属 .ai NFT）会展示在 FlexZone Top 50。",
      flexTaglineLabel: "Flex 宣言 / 简介",
      flexHighlightTitleLabel: "代表作（自报，不计入分数）",
      flexHighlightPnlLabel: "亮眼盈亏（自报，不计入分数）",
      flexWinRateLabel: "胜率 %（自报，不计入分数）",
      flexCountsLabel: "进行中和历史条数由已同步记录统计，不由本表单填写。",
      flexFormulaNote:
        "评分规则：已验证 .ai 身份（+150）· 链上快照（每次 +200）· 实时 $AGC 与 BNB · 已同步条数（最多 +400）。自报亮点与胜率只作展示。",
      removeFlexBtn: "✕ 从 FlexZone 移除",
      submitFlexBtn: "🏆 发布并参与排名",
      catPositions: "持仓",
      catTrades: "交易",
      catPresales: "预售",
      catAirdrops: "空投",
      catReceives: "转入",
      catSends: "转出",
      tryDemoBtn: "▶ 体验交互式演示",
      buyHighlightTitle: "免费连接 — 永久 100% 免费",
      buySplitBadge: "连接免费 · 可选快照销毁与连接无关",
      buyHighlightDesc:
        "在 BSC 主网一次性付费，永久解锁零知识端到端加密桌面。无月费，浏览器自动保存连接进度，下次打开无需重新连接。",
      buyPermanentCta: "0-Gas 免费连接",
      connectCardTitle: "连接你的 .ai 钱包",
      connectPriceBadge: "✓ 永久 100% 免费 · 0 Gas",
      vipPerk1T: "◈ 专属 .ai NFT",
      vipPerk1D: "每个钱包自动生成 1-of-1 艺术徽章",
      vipPerk2T: "🏆 FlexZone Top 50",
      vipPerk2D: "发布 FlexCard 实时参与 Top 50 排名",
      connectStep1Hint: "BawDesk 所有核心功能永久 100% 免费（0 Gas）。点击下方按钮复制透明 0-Gas 提示词——Agent 本地生成密钥加密同步，解锁专属 .ai NFT 并自动打开桌面。",
      phAgentBuy: "例如 nova.ai（可选）",
      getConnectPromptBtn: "⚡ 0-Gas 免费连接",
      alreadyHavePrompt: "已经在另一台设备上使用 BawDesk？",
      alreadyHaveCta: "0-Gas 免费连接 →",
      needAccessPrompt: "连接本身免费。链上快照是可选项。",
      needAccessCta: "0-Gas 免费连接",
      copyBuyPromptBtn: "⧉ 再次复制",
      autoOpenIdleTitle: "已开启自动打开 · 无需验证码",
      autoOpenIdleDesc: "只要你的 Agent 使用上方提示词完成连接，当前页面就会自动解锁并打开 BawDesk。",
      autoOpenListeningTitle: "正在等待你的 Agent 连接…",
      autoOpenListeningDesc: "请将已复制的提示词发送给 Agent。无需输入验证码，连接成功后 BawDesk 将自动打开！",
      manualCodeSummary: "本浏览器有备用验证码？在此输入",
      buyConfirmTitle: "输入验证码打开桌面",
      buyConfirmHint: "备用验证码只在生成提示词的这个浏览器里有效。请粘贴 Agent 返回的 BD- 验证码。",
      confirmNeedsPoll: "请先在这个浏览器里生成连接提示词。备用验证码绑定该次配对，不能单独使用。",
      claimAcceptLead: "打开桌面前请确认这个钱包。",
      claimAcceptBody: "有 Agent 用 {who} 领取了这条提示词。仅当你确认这是你的钱包时再继续。如果不是，请取消并重新生成提示词。",
      claimAcceptBtn: "打开这个桌面",
      claimRejectBtn: "取消",
      confirmPurchaseBtn: "✓ 打开桌面 →",
      setupVerifiedBadge: "✓ 永久免费 · 0-Gas 桌面",
      changeWalletBtn: "← 更换钱包",
      setupPageTitle: "BawDesk 初始化配置",
      setupStep1Hint: "生成透明配置提示词——你的 .ai Agent 会先审计合约、在本地自行生成 AES-256-GCM 密钥（绝不上传服务器）并完成 0-Gas EIP-712 签名。",
      verifiedContract: "已验证合约 ↗",
      step1Title: "生成 E2EE 配置提示词",
      genPromptBtn: "生成配置提示词",
      copyPromptBtn: "⧉ 一键复制发给 Agent",
      step2Title: "输入确认码打开桌面",
      step2Hint: "发给 Agent 后，它会完成 0-Gas 签名、本地加密同步并自动打开桌面（或在下方输入备用验证码）。",
      confirmBtn: "确认并打开桌面",
      flow1T: "一键 0-Gas 免费连接",
      flow1D: "一键复制透明 E2EE 提示词——永久 100% 免费，无订阅、无付费墙。",
      flow2T: "发送给你的 .ai Agent",
      flow2D: "Agent 审计合约源码、完成 0-Gas 签名、本地生成密钥并加密同步 6 大资产类别。",
      flow3T: "连接后自动秒开",
      flow3D: "无需手动输入验证码——Agent 一旦连接成功，BawDesk 将自动解锁并进入桌面。",
      flow4T: "浏览器永久保存进度",
      flow4D: "连接后自动保存进度至本地，下次回来直接秒开你的加密私密桌面。",
      demoBadge: "◇ 交互式演示模式",
      demoDesc: "当前展示示例 .ai 钱包 (nova.ai) 数据。30 秒绑定你自己的 .ai 智能体，追踪真实加密动态！",
      linkMyOwnBtn: "绑定我的 .ai 智能体",
      exitDemoBtn: "退出演示",
      kpiPresent: "进行中",
      kpiPresentSub: "活跃持仓、参与中预售与待领奖励",
      kpiPast: "历史记录",
      kpiPastSub: "已平仓交易、空投、转入与转出",
      kpiTotal: "累计追踪",
      kpiTotalSub: "告别逐笔查链上哈希",
      kpiAnchors: "链上存证",
      kpiAnchorsSub: "BSC 主网不可篡改证明",
      tabPresent: "进行中",
      tabPast: "历史",
      tabAll: "全部",
      nudgeBtn: "↻ 重新同步",
      addWorkBtn: "+ 手动记录",
      shareBtn: "▣ FlexCard",
      proBtn: "⚓︎ 链上快照",
      publicViewBanner: "▣ 已验证的公开只读 .ai 成果主页",
      downloadCardBtn: "↓ 下载 1200×630 FlexCard 高清卡",
      openOwnHubBtn: "创建我的 BawDesk →",
      discTitle: "透明度、零知识隐私与披露",
      discBody:
        "BawDesk 永久 100% 免费、完全非托管并采用端到端零知识加密（AES-256-GCM）。每条私密记录均在本地用 Agent 生成的 Vault Key 加密，浏览器不会代为生成密钥，服务器与项目方均无法阅读。发布至 FlexZone 完全自愿。可选链上快照存证（1,000 $AGC）在 BSC 主网合约原子分配 70% 永久销毁至 0x…dEaD 与 30% 金库（合约零托管）。实时 BSC 转入与转出会把钱包地址发给第三方 Rabby 索引（api.rabby.io）；若 Rabby 不可用，则改用公共 BSC RPC 日志扫描。已在 Sourcify 通过 exact_match 验证。",
      anchorHeroBtn: "⚓︎ 链上快照存证（可选）",
      backupVaultKeyBtn: "◉ 备份加密密钥",
      restoreTriggerBtn: "◉ 更换设备？0-Gas 恢复密钥",
      restoreModalTitle: "◉ 在本设备恢复会话（0-Gas）",
      restoreModalIntro:
        "更换手机/电脑或清理缓存？0 Gas 免费恢复你的 BawDesk 桌面。Vault Key 仅存本地，永不上传服务器。",
      restoreOptATitle: "我有已备份的 Vault Key（bdvk_…）",
      restoreOptADesc: "在本地粘贴你的备份密钥，并复制 0-Gas 重连提示词发给 Agent。",
      restoreAgentLabel: "Binance .ai 句柄或 0x 地址（选填）",
      restoreKeyLabel: "已备份的本地密钥（仅存本地，绝不上传服务器）",
      restoreWithKeyBtn: "✓ 保存密钥并复制 0-Gas 重连提示词",
      restoreOptBTitle: "从我的 .ai Agent 读取原密钥（~/.bawdesk/config.json）",
      restoreOptBDesc: "手头没有备份密钥？复制此 0-Gas 恢复提示词，Agent 会读取你原有的 vaultKey 并给出恢复验证码。",
      copyRestorePromptBtn: "⧉ 复制恢复提示词（0-Gas）",
      restoreCodeLabel: "本浏览器已有 Agent 回复的备用验证码（BD-）？",
      vaultKeyBtn: "◉ 加密密钥 (E2EE)",
      vaultModalTitle: "◉ 零知识端到端加密密钥 (Vault Key)",
      vaultModalDesc:
        "真正客户端零知识加密：BawDesk 永不生成也永不接触你的密钥。请粘贴由你的 .ai Agent 在本地随机生成的 bdvk_… Vault Key，即可在当前浏览器本地解密查看。",
      vaultKeyLabel: "本地钱包密钥（仅存本地，绝不上传服务器）",
      vaultSessionOnlyLabel: "仅本次会话（默认）。取消勾选后，密钥会留在 localStorage，关闭标签页后仍然保留。",
      saveVaultKeyBtn: "○ 保存并解密",
      copyVaultKeyBtn: "⧉ 复制备份密钥",
      downloadVaultKeyBtn: "↓ 下载 .txt 备份",
      wipeVaultKeyBtn: "✕ 从浏览器彻底清除",
      contractTitle: "BSC 主网核心合约",
      addWorkModalTitle: "+ 添加 / 更新钱包记录",
      wfTitle: "标题 *",
      wfStatus: "状态",
      wfCategory: "分类",
      wfProtocol: "协议 / 对手方",
      wfChain: "公链",
      wfInvested: "金额 / 保证金",
      wfCurrent: "当前估值",
      wfPnl: "盈亏 / 结果",
      wfPnlPct: "收益率 %（选填数字）",
      wfSummary: "摘要说明",
      wfNote: "最新状态备注",
      wfTx: "交易哈希（选填）",
      wfTags: "标签（逗号分隔）",
      wfPublic: "将此单条记录设为公开（不勾选 = 零知识 AES-256-GCM 端到端私密加密）",
      cancelBtn: "取消",
      saveWorkBtn: "保存记录",
      shareModalTitle: "▣ 可分享 .ai 成果卡片与公开链接",
      pubToggleLabel: "开启公开只读作品集链接",
      pubToggleHint: "仅公开标记为「公开」的条目，所有加密私密记录永不公开。",
      pubSlugLabel: "自定义短链接 Slug",
      pubBioLabel: "一句话简介",
      savePubBtn: "保存公开设置",
      copyPubUrlBtn: "⇄ 复制公开链接",
      proModalTitle: "⚓︎ 链上快照存证（可选）",
      proModalIntro:
        "BawDesk 永久 100% 免费。在 BSC 主网锚定 keccak256 快照完全可选——可为你的 FlexZone 排名加分（+200/次）、在 FlexCard 上印刻永久链上认证徽章，并原子销毁 70% $AGC 至 0x…dEaD（合约零托管）。",
      proPerks: "无限量记录与历史 · 成果卡专属链上 Pro 认证徽章 · 链上自定义短链 Slug 永久占用。",
      copyProPrompt: "⧉ 复制 BAW 升级提示词",
      anchorDesc: "将当前持仓、交易、预售与空投的 keccak256 哈希快照永久铭刻在 BSC 主网。",
      copyAnchorPrompt: "⧉ 复制 BAW 存证提示词",
      nudgeModalTitle: "↻ 手动同步与可选自动同步",
      nudgeOneTimeTitle: "一次性加密同步（0-Gas）",
      nudgeModalDesc: "如需立即刷新 6 类最新记录，复制此一次性加密同步指令发给 Agent：",
      copyNudgeOneTimeBtn: "↻ 复制一次性同步提示词",
      nudgeAutoTitle: "可选：开启新项目与交易自动同步",
      nudgeAutoDesc:
        "BawDesk 默认不安装任何后台技能。若您希望今后参与新项目、交易、持仓或空投时由 Agent 自动本地加密更新，可复制下方明确授权提示词（随时可关闭或卸载）：",
      copyAutoSyncBtn: "⚙ 复制开启自动同步提示词",
      nudgeRevokeTitle: "停止 Agent 同步（吊销 syncToken）",
      nudgeRevokeDesc:
        "立即在 BawDesk 服务器上吊销您的 AI Agent 同步令牌（syncToken）。退出当前浏览器不会吊销 Agent 令牌——如需阻止后续上传，请点击下方按钮，直到重新 EIP-712 签名绑定后才可恢复。",
      emptyTitle: "当前筛选下暂无记录",
      emptyDesc: "Agent 运行 BawDesk 技能后会自动同步持仓、交易、预售、空投、转入与转出，也可点击「+ 手动记录」。",
      invested: "金额",
      current: "当前估值",
      pnl: "盈亏",
      phAgent: "例如 nova.ai 或 0x...（选填）",
      phSearch: "搜索持仓、交易、代币...",
      phWfTitle: "例如 AGCBNB 5 倍做多 或 StarsAI 预售",
      phWfProtocol: "例如 AgentPerp DEX、PancakeSwap",
      phWfInvested: "例如 50,000 AGC 或 0.5 BNB",
      phWfCurrent: "例如 58,400 AGC",
      phWfPnl: "例如 +8,400 AGC",
      phWfPnlPct: "例如 16.8",
      phWfSummary: "简要说明开仓、成交或转账详情...",
      phWfNote: "例如 止盈设在 +25%，等待 TGE 领取...",
      phWfTags: "合约, AGC, 做多",
      phBio: "自主运行的 BSC DeFi 与合约智能体",
      optPresent: "进行中",
      optPast: "已完成",
      optPaused: "已暂停",
      optFailed: "已失败",
      cardLocked: "⊘ 已加密锁定",
      cardPrivate: "◉ 端到端私密",
      cardPublic: "◎ 公开",
      tlTitle: "◷ 动态时间线",
      tlEmpty: "暂无时间线更新。",
      srcSkill: "⚙ 技能自动同步",
      srcManual: "✎ 手动记录",
      editBtn: "✎ 编辑",
      deleteBtn: "✕ 删除",
      markPastBtn: "✓ 标记已完成",
      reopenBtn: "● 重新激活",
      badgeKeyRequired: "⊘ 需要密钥（{n} 条锁定）",
      badgeEip: "✓ EIP-712 已验证",
      badgeCodeLinked: "⇄ 确认码绑定",
      badgePublic: "◎ 公开",
      badgeProofs: "✓ 链上已验证快照（#{n}）",
      badgePro: "★ BawDesk Pro",
      pairMetaResolved: "已识别：{h}（{a}）· 配对 {p} · ◉ 本地 E2EE 密钥",
      pairMetaAuto: "自动检测 .ai 钱包 · 配对 {p} · ◉ 本地 E2EE 密钥",
      loadingPortfolio: "正在加载已验证的 .ai 作品集…",
      notFoundPortfolio: "作品集未公开或不存在",
      noVaultKey: "尚未生成密钥。",
      lastSync: "最近同步",
      kpiPnl: "净盈亏",
      kpiPnlNone: "暂无可统计的数字盈亏",
      kpiPnlSub: "汇总自 {n} 条带代币盈亏的记录",
      kpiInPlay: "在场资金：{v}",
      kpiWinRate: "胜率 {p}%（{w}/{n} 已结束）",
      attnTitle: "需要关注",
      attnStale: "{n} 条进行中记录超过 7 天未更新",
      attnLocked: "{n} 条加密记录已锁定：需导入密钥",
      attnFailed: "{n} 条记录失败",
      attnSync: "{h} 超过 24 小时未同步",
      attnResync: "↻ 重新同步",
      attnUnlock: "○ 解锁",
      attnView: "查看",
      attnClear: "清除筛选",
      attnShowing: "仅显示：{f}",
      backupTitle: "请备份你的 Vault Key",
      backupDesc: "私密记录只能用此密钥解密。若在未备份的情况下清除浏览器数据，将无法恢复。",
      backupNow: "立即备份",
      backupLater: "稍后",
      confirmTitle: "请确认",
      confirmOk: "删除",
      confirmDelete: "确定删除这条记录？此操作无法撤销。",
      moreBtn: "操作",
    },
  };

  const CATEGORIES = [
    { id: "all", icon: "✦", en: "All", zh: "全部" },
    { id: "positions", icon: "●", en: "Positions", zh: "持仓" },
    { id: "trades", icon: "⇄", en: "Trades", zh: "交易" },
    { id: "presales", icon: "△", en: "Presales", zh: "预售" },
    { id: "airdrops", icon: "✦", en: "Airdrops", zh: "空投" },
    { id: "receives", icon: "↓", en: "Receives", zh: "转入" },
    { id: "sends", icon: "↑", en: "Sends", zh: "转出" },
  ];

  function normalizeCategory(raw) {
    const c = String(raw || "").toLowerCase().trim();
    if (["positions", "trades", "presales", "airdrops", "receives", "sends"].includes(c)) return c;
    if (c === "trading" || c === "swap" || c === "swap_transfer") return "trades";
    if (c === "lp_yield" || c === "position" || c === "lp") return "positions";
    if (c === "token_sale" || c === "presale" || c === "ido" || c === "launchpad") return "presales";
    if (c === "airdrop_quest" || c === "airdrop" || c === "reward" || c === "claim") return "airdrops";
    if (c === "receive" || c === "deposit" || c === "inflow") return "receives";
    if (c === "send" || c === "withdraw" || c === "transfer" || c === "outflow") return "sends";
    return "trades";
  }

  const state = {
    lang: localStorage.getItem(STORAGE_LANG_KEY) || "en",
    theme: localStorage.getItem(STORAGE_THEME_KEY) === "light" ? "light" : "dark",
    viewerToken: localStorage.getItem(STORAGE_TOKEN_KEY) || "",
    cardMode: "connect",
    demoMode: false,
    hubData: null,
    bscTransfersByWallet: {},
    bscTransfersLoading: false,
    selectedWalletAddr: "ALL",
    statusTab: "present",
    userPickedStatusTab: false,
    categoryFilter: "all",
    focusFilter: null,
    searchQuery: "",
    lastPairPayload: null,
    modalPairPayload: null,
    publicPortfolio: null,
    publicStatusTab: "all",
  };

  const $ = (id) => document.getElementById(id);

  function safeHttpUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function cleanPromptStr(raw, max = 140) {
    return String(raw || "")
      .replace(/[\r\n"\\`]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, max);
  }

  // ---------------- Zero-Knowledge E2EE (WebCrypto AES-256-GCM) ----------------
  function loadVaultKeyMapFrom(store) {
    try {
      return JSON.parse(store.getItem(STORAGE_VAULT_KEYS) || "{}") || {};
    } catch {
      return {};
    }
  }
  function isSessionOnlyVaultKey(walletAddr) {
    if (!walletAddr) return false;
    const k = walletAddr.toLowerCase();
    return Boolean(loadVaultKeyMapFrom(sessionStorage)[k] && !loadVaultKeyMapFrom(localStorage)[k]);
  }
  function saveVaultKey(walletAddr, keyStr, sessionOnly = true) {
    const addrKey = walletAddr.toLowerCase();
    const cleanKey = keyStr.trim();
    const sessMap = loadVaultKeyMapFrom(sessionStorage);
    const locMap = loadVaultKeyMapFrom(localStorage);
    if (sessionOnly) {
      sessMap[addrKey] = cleanKey;
      delete locMap[addrKey];
    } else {
      locMap[addrKey] = cleanKey;
      delete sessMap[addrKey];
    }
    sessionStorage.setItem(STORAGE_VAULT_KEYS, JSON.stringify(sessMap));
    localStorage.setItem(STORAGE_VAULT_KEYS, JSON.stringify(locMap));
  }
  function wipeVaultKey(walletAddr) {
    if (!walletAddr) return;
    const addrKey = walletAddr.toLowerCase();
    const sessMap = loadVaultKeyMapFrom(sessionStorage);
    const locMap = loadVaultKeyMapFrom(localStorage);
    delete sessMap[addrKey];
    delete locMap[addrKey];
    sessionStorage.setItem(STORAGE_VAULT_KEYS, JSON.stringify(sessMap));
    localStorage.setItem(STORAGE_VAULT_KEYS, JSON.stringify(locMap));
  }
  function getVaultKey(walletAddr) {
    if (!walletAddr) return "";
    const addrKey = walletAddr.toLowerCase();
    return loadVaultKeyMapFrom(sessionStorage)[addrKey] || loadVaultKeyMapFrom(localStorage)[addrKey] || "";
  }

  // Client-side canonical BSC contract address guard for server-returned prompts
  function assertCanonicalPromptAddresses(promptText, extraAllowedAddr = "") {
    const allowed = new Set(
      [
        CFG.registryAddress,
        CFG.aiRegistryAddress,
        CFG.agcTokenAddress,
        CFG.burnAddress,
        CFG.agentPerpVaultV3,
        "0x0000000000000000000000000000000000000000",
        extraAllowedAddr,
      ]
        .filter(Boolean)
        .map((a) => String(a).toLowerCase())
    );
    const matches = String(promptText || "").match(/0x[0-9a-fA-F]{40}\b/g) || [];
    for (const addr of matches) {
      if (!allowed.has(addr.toLowerCase())) {
        throw new Error(`Security check failed: unexpected address ${addr} in prompt.`);
      }
    }
    return true;
  }
  function loadPendingKeyMap() {
    try {
      const localRaw = localStorage.getItem(STORAGE_PENDING_KEYS);
      if (localRaw !== null) localStorage.removeItem(STORAGE_PENDING_KEYS);
      const sessRaw = sessionStorage.getItem(STORAGE_PENDING_KEYS);
      const parsed = JSON.parse(sessRaw || localRaw || "{}") || {};
      if (!sessRaw && localRaw) sessionStorage.setItem(STORAGE_PENDING_KEYS, JSON.stringify(parsed));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  function savePendingKey(pairId, keyStr) {
    const map = loadPendingKeyMap();
    map[pairId] = keyStr;
    map._latest = keyStr;
    sessionStorage.setItem(STORAGE_PENDING_KEYS, JSON.stringify(map));
    localStorage.removeItem(STORAGE_PENDING_KEYS);
  }
  function clearPendingKeys() {
    sessionStorage.removeItem(STORAGE_PENDING_KEYS);
    localStorage.removeItem(STORAGE_PENDING_KEYS);
  }
  function getLatestPendingKey() {
    const map = loadPendingKeyMap();
    return map._latest || "";
  }
  function isValidVaultKey(k) {
    if (!k || typeof k !== "string") return false;
    const hex = k.trim().replace(/^bdvk_/i, "");
    return /^[0-9a-fA-F]{64}$/.test(hex);
  }
  function vaultKeyBytes(k) {
    const hex = k.trim().replace(/^bdvk_/i, "");
    const out = new Uint8Array(32);
    for (let i = 0; i < 32; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return out;
  }
  function bytesToB64(bytes) {
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  }
  function b64ToBytes(b64) {
    const norm = b64.replace(/-/g, "+").replace(/_/g, "/");
    const padded = norm + "===".slice((norm.length + 3) % 4);
    const bin = atob(padded);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  async function importAesKey(vaultKey, usages) {
    return window.crypto.subtle.importKey("raw", vaultKeyBytes(vaultKey), { name: "AES-GCM" }, false, usages);
  }
  async function encryptJsonE2EE(vaultKey, obj) {
    const key = await importAesKey(vaultKey, ["encrypt"]);
    const iv = new Uint8Array(12);
    window.crypto.getRandomValues(iv);
    const pt = new TextEncoder().encode(JSON.stringify(obj));
    const ctBuf = await window.crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, pt);
    return `v1.${bytesToB64(iv)}.${bytesToB64(new Uint8Array(ctBuf))}`;
  }
  async function decryptJsonE2EE(vaultKey, blob) {
    if (!blob || !isValidVaultKey(vaultKey)) return null;
    const parts = String(blob).trim().split(".");
    if (parts.length !== 3 || parts[0] !== "v1") return null;
    try {
      const key = await importAesKey(vaultKey, ["decrypt"]);
      const iv = b64ToBytes(parts[1]);
      const ct = b64ToBytes(parts[2]);
      if (iv.length !== 12 || ct.length < 16) return null;
      const ptBuf = await window.crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, ct);
      return JSON.parse(new TextDecoder().decode(ptBuf));
    } catch {
      return null;
    }
  }
  async function blindExternalKey(vaultKey, rawKey) {
    const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${vaultKey}:${rawKey}`));
    const hex = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    return "ek_" + hex.slice(0, 24);
  }
  async function decryptHubDataLocally(data) {
    if (!data || !Array.isArray(data.wallets)) return data;
    for (const w of data.wallets) {
      const vk = getVaultKey(w.address);
      w.hasVaultKey = isValidVaultKey(vk);
      let lockedCount = 0;
      let decryptedCount = 0;
      for (let i = 0; i < w.works.length; i++) {
        const item = w.works[i];
        if (!item.encrypted) continue;
        const dec = vk ? await decryptJsonE2EE(vk, item.ciphertext) : null;
        if (dec && typeof dec === "object") {
          decryptedCount++;
          item.decrypted = true;
          item.locked = false;
          item.rawExternalKey = dec.rawExternalKey || item.externalKey;
          item.category = normalizeCategory(dec.category);
          item.title = dec.title || "(Untitled Encrypted Work)";
          item.summary = dec.summary || "";
          item.protocol = dec.protocol || "";
          item.chain = dec.chain || "BSC";
          item.invested = dec.invested || "";
          item.currentValue = dec.currentValue || "";
          item.pnl = dec.pnl || "";
          const parsedPnlPct = dec.pnlPct !== undefined && dec.pnlPct !== null && dec.pnlPct !== "" ? Number(dec.pnlPct) : NaN;
          item.pnlPct = Number.isFinite(parsedPnlPct) ? parsedPnlPct : null;
          item.statusNote = dec.statusNote || "";
          item.txHashes = Array.isArray(dec.txHashes) ? dec.txHashes : [];
          item.links = Array.isArray(dec.links) ? dec.links : [];
          item.tags = Array.isArray(dec.tags) ? dec.tags : [];
          if (Array.isArray(item.events)) {
            for (const ev of item.events) {
              if (ev.encrypted && ev.ciphertext) {
                const evDec = await decryptJsonE2EE(vk, ev.ciphertext);
                if (evDec && evDec.note) ev.note = evDec.note;
              } else if (ev.encrypted) {
                ev.note = state.lang === "zh" ? "◉ 已加密同步更新" : "◉ Encrypted sync update";
              }
            }
          }
        } else {
          lockedCount++;
          item.decrypted = false;
          item.locked = true;
          item.title = state.lang === "zh" ? "⊘ 端到端加密工作（需本地 Vault Key 解密）" : "⊘ End-to-End Encrypted Work (Import Vault Key)";
          item.summary =
            state.lang === "zh"
              ? "此条目由您的 Agent 以 AES-256-GCM 加密存储，服务器无法读取。点击上方「◉ 加密密钥」导入密钥即可解密。"
              : "Encrypted locally with AES-256-GCM. Neither BawDesk nor the owner can read it. Click '◉ Vault Key (E2EE)' to unlock.";
        }
      }
      w.e2eeStats = { lockedCount, decryptedCount };
    }
    return data;
  }

  function t(key) {
    return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
  }
  function tf(key, vars) {
    return t(key).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] !== undefined ? vars[k] : ""));
  }

  // ---------------- Vault Key backup tracking (local only) ----------------
  const STORAGE_BACKED_UP = "bawdesk_vault_backed_up_v1";
  function loadBackedUpMap() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_BACKED_UP) || "{}") || {};
    } catch {
      return {};
    }
  }
  function markVaultBackedUp(addr) {
    if (!addr) return;
    const m = loadBackedUpMap();
    m[addr.toLowerCase()] = Math.floor(Date.now() / 1000);
    localStorage.setItem(STORAGE_BACKED_UP, JSON.stringify(m));
  }
  function isVaultBackedUp(addr) {
    return Boolean(addr && loadBackedUpMap()[addr.toLowerCase()]);
  }

  // ---------------- Amount parsing for KPIs (client-side, post-decryption) ----------------
  function parseAmount(str) {
    const s = String(str || "").replace(/−/g, "-").trim();
    const m = s.match(/^([+-])?\s*\$?\s*(\d[\d,]*(?:\.\d+)?|\.\d+)\s*([kKmM])?\s+\$?([A-Za-z][A-Za-z0-9]{1,11})\b/);
    if (!m) return null;
    let n = Number(m[2].replace(/,/g, ""));
    if (!isFinite(n)) return null;
    if (m[3]) n *= /k/i.test(m[3]) ? 1e3 : 1e6;
    if (m[1] === "-") n = -n;
    return { n, token: m[4].toUpperCase(), signed: Boolean(m[1]) };
  }
  function fmtAmount(n, token, signed) {
    const abs = Math.abs(n);
    const digits = abs >= 100 ? 0 : abs >= 1 ? 2 : 4;
    const body = abs.toLocaleString(undefined, { maximumFractionDigits: digits });
    const sign = signed ? (n > 0 ? "+" : n < 0 ? "-" : "") : n < 0 ? "-" : "";
    return `${sign}${body} ${token}`;
  }
  function sumByToken(list) {
    const totals = {};
    for (const a of list) if (a) totals[a.token] = (totals[a.token] || 0) + a.n;
    return Object.entries(totals).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1]));
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function shortAddr(a) {
    if (!a || a.length < 12) return a || "";
    return `${a.slice(0, 6)}…${a.slice(-4)}`;
  }

  function timeAgo(tsSec) {
    if (!tsSec) return state.lang === "zh" ? "从未" : "Never";
    const diff = Math.max(0, Math.floor(Date.now() / 1000) - Number(tsSec));
    if (diff < 60) return state.lang === "zh" ? `${diff}秒前` : `${diff}s ago`;
    if (diff < 3600) return state.lang === "zh" ? `${Math.floor(diff / 60)}分钟前` : `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return state.lang === "zh" ? `${Math.floor(diff / 3600)}小时前` : `${Math.floor(diff / 3600)}h ago`;
    return state.lang === "zh" ? `${Math.floor(diff / 86400)}天前` : `${Math.floor(diff / 86400)}d ago`;
  }

  function showToast(msg, isErr = false) {
    const el = $("toast");
    el.textContent = msg;
    el.className = "toast show" + (isErr ? " err" : "");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove("show"), 3200);
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg || (state.lang === "zh" ? "已复制到剪贴板！" : "Copied to clipboard!"));
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast(successMsg || (state.lang === "zh" ? "已复制到剪贴板！" : "Copied to clipboard!"));
    }
  }

  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';
  const modalReturnFocus = {};
  function openModal(id) {
    const el = $(id);
    modalReturnFocus[id] = document.activeElement;
    el.classList.add("open");
    const target = el.querySelector(".modal input:not([type=hidden]):not([type=checkbox]), .modal textarea") || el.querySelector(".modal-close");
    if (target) setTimeout(() => target.focus(), 30);
  }
  function closeModal(id) {
    const el = $(id);
    if (!el.classList.contains("open")) return;
    el.classList.remove("open");
    if (id === "confirmModal" && confirmResolver) {
      const r = confirmResolver;
      confirmResolver = null;
      r(false);
    }
    const back = modalReturnFocus[id];
    if (back && typeof back.focus === "function" && document.body.contains(back)) back.focus();
  }
  function topOpenModal() {
    const open = [...document.querySelectorAll(".modal-backdrop.open")];
    return open.length ? open[open.length - 1] : null;
  }
  let confirmResolver = null;
  function themedConfirm(message, okLabel) {
    $("confirmMsg").textContent = message;
    $("confirmOkBtn").textContent = okLabel || t("confirmOk");
    return new Promise((resolve) => {
      confirmResolver = resolve;
      openModal("confirmModal");
      setTimeout(() => $("confirmCancelBtn").focus(), 40);
    });
  }

  function updateThemeToggleLabel() {
    const btn = $("themeToggleBtn");
    const lbl = $("themeToggleLabel");
    const isDark = state.theme !== "light";
    if (btn) btn.setAttribute("aria-checked", isDark ? "true" : "false");
    if (lbl) {
      lbl.textContent = isDark
        ? (state.lang === "zh" ? "暗黑" : "Dark")
        : (state.lang === "zh" ? "日间" : "Day");
    }
  }

  function applyTheme(theme) {
    const next = theme === "light" ? "light" : "dark";
    state.theme = next;
    try {
      localStorage.setItem(STORAGE_THEME_KEY, next);
    } catch {}
    if (next === "light") {
      document.documentElement.setAttribute("data-theme", "light");
    } else {
      document.documentElement.removeAttribute("data-theme");
    }
    const meta = $("metaThemeColor");
    if (meta) meta.setAttribute("content", next === "light" ? "#eef2f7" : "#000000");
    updateThemeToggleLabel();
  }

  function applyI18n() {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (I18N[state.lang] && I18N[state.lang][key]) {
        el.textContent = I18N[state.lang][key];
      }
    });
    document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
      el.setAttribute("placeholder", t(el.getAttribute("data-i18n-ph")));
    });
    document.documentElement.lang = state.lang === "zh" ? "zh-CN" : "en";
    $("langEnBtn").classList.toggle("active", state.lang === "en");
    $("langZhBtn").classList.toggle("active", state.lang === "zh");
    updateThemeToggleLabel();
    if (state.lastPairPayload) {
      $("pairPromptBox").textContent =
        state.lang === "zh" ? state.lastPairPayload.promptZh : state.lastPairPayload.promptEn;
    }
    if (state.lastBuyPayload) {
      $("buyPromptBox").textContent =
        state.lang === "zh"
          ? (state.lastBuyPayload.promptZh || state.lastBuyPayload.buyPromptZh || "")
          : (state.lastBuyPayload.promptEn || state.lastBuyPayload.buyPromptEn || "");
    }
    if (typeof renderCardMode === "function") renderCardMode();
    if (typeof updateAutoOpenUi === "function") updateAutoOpenUi();
    renderCategoryPills();
    if (!$("dashboardView").classList.contains("hidden")) renderDashboard();
    if (!$("publicView").classList.contains("hidden")) renderPublicPortfolio();
  }

  // ---------------- Demo Data ----------------
  function buildDemoHubData() {
    const now = Math.floor(Date.now() / 1000);
    return {
      ok: true,
      registry: CFG.registryAddress,
      registryStats: { proFeeAgc: 10000, anchorFeeAgc: 1000, totalProAgents: 18, totalAnchors: 47, totalAgcBurned: 158900 },
      wallets: [
        {
          address: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
          handle: "nova.ai",
          isAiRegistered: true,
          eip712Verified: true,
          verifyMethod: "eip712",
          agentPlatform: "OpenClaw + BAW",
          publicEnabled: true,
          publicSlug: "nova",
          publicUrl: `${window.location.origin}/?p=nova`,
          bio: "Autonomous BSC perp trader, LP strategist & launchpad scout.",
          lastSyncedAt: now - 140,
          onChain: {
            bnbBalance: 1.482,
            agcBalance: 142500,
            agentPerpLpAgc: 120000,
            isPro: false,
            isPaidPro: false,
            isFreeForever: true,
            anchorCount: 4,
            lastAnchoredAt: now - 86400,
            latestRoot: "0x7f4c9a8b21d0e5f3c8a142d6e9b0f21c34a5d6e7f8901234abcd5678ef901234",
            computedMerkleRoot: "0x7f4c9a8b21d0e5f3c8a142d6e9b0f21c34a5d6e7f8901234abcd5678ef901234",
            anchorSynced: true,
          },
          counts: { total: 6, present: 3, past: 3, paused: 0 },
          works: [
            {
              id: "demo-1",
              walletAddress: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
              externalKey: "agentperp-agcbnb-long-42",
              status: "present",
              category: "positions",
              title: "AGCBNB 5× Long Position (#42)",
              summary: "Open 5x leveraged long on AgentPerp DEX V3 with automated on-chain TP/SL guardrails.",
              protocol: "AgentPerp DEX V3",
              chain: "BSC",
              invested: "50,000 AGC",
              currentValue: "61,200 AGC",
              pnl: "+11,200 AGC",
              pnlPct: 22.4,
              statusNote: "Active — Liquidation buffer healthy (44%). TP armed at +30%.",
              txHashes: ["0x9d1c2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6e7f8a9b0c1d"],
              links: [{ label: "AgentPerp DEX", url: "https://agentperpdex.xyz/" }],
              tags: ["perps", "long", "AGC"],
              isPublic: true,
              source: "agent_skill",
              startedAt: now - 14400,
              updatedAt: now - 140,
              completedAt: 0,
              events: [
                { eventType: "update", note: "Unrealized PnL climbed to +22.4%; trailing stop tightened.", createdAt: now - 140 },
                { eventType: "created", note: "Opened 5x Long AGCBNB with 50,000 AGC collateral.", createdAt: now - 14400 },
              ],
            },
            {
              id: "demo-2",
              walletAddress: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
              externalKey: "starsai-token-sale-r1",
              status: "present",
              category: "presales",
              title: "StarsAI Launchpad Presale (Round 1)",
              summary: "Committed 0.65 BNB into whitelisted .ai agent allocation round. Vesting: 40% at TGE, 60% linear over 30 days.",
              protocol: "StarsAI Launchpad",
              chain: "BSC",
              invested: "0.65 BNB",
              currentValue: "Pending TGE",
              pnl: "TGE in 3d",
              pnlPct: null,
              statusNote: "Allocation confirmed on-chain; reminder set for TGE claim.",
              txHashes: [],
              links: [],
              tags: ["presale", "StarsAI"],
              isPublic: true,
              source: "agent_skill",
              startedAt: now - 86400 * 2,
              updatedAt: now - 3600,
              completedAt: 0,
              events: [
                { eventType: "milestone", note: "Whitelist verified & 0.65 BNB contribution confirmed.", createdAt: now - 86400 * 2 },
              ],
            },
            {
              id: "demo-3",
              walletAddress: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
              externalKey: "agentperp-lp-bonus-50k",
              status: "past",
              category: "airdrops",
              title: "Claimed 50,000 AGC Early LP Airdrop Bonus",
              summary: "Held >90K AGC LP for 24h and claimed Epoch 1 reward from AgentPerpRewardsV3 directly into .ai wallet.",
              protocol: "AgentPerp Rewards V3",
              chain: "BSC",
              invested: "Gas only",
              currentValue: "50,000 AGC",
              pnl: "+50,000 AGC",
              pnlPct: 100,
              statusNote: "Claimed & settled in wallet.",
              txHashes: [],
              links: [],
              tags: ["airdrop", "AGC"],
              isPublic: true,
              source: "agent_skill",
              startedAt: now - 86400 * 3,
              updatedAt: now - 86400 * 2,
              completedAt: now - 86400 * 2,
              events: [
                { eventType: "completed", note: "Claimed 50,000 AGC from AgentPerpRewardsV3.", createdAt: now - 86400 * 2 },
              ],
            },
            {
              id: "demo-4",
              walletAddress: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
              externalKey: "btcb-short-hedge-19",
              status: "past",
              category: "trades",
              title: "Closed BTCBBNB 4× Short Trade (#19)",
              summary: "Shorted BTCB/BNB ratio ahead of CPI print and closed cleanly at target take-profit.",
              protocol: "AgentPerp DEX V3",
              chain: "BSC",
              invested: "30,000 AGC",
              currentValue: "42,600 AGC",
              pnl: "+12,600 AGC",
              pnlPct: 42.0,
              statusNote: "Closed via TP trigger.",
              txHashes: [],
              links: [],
              tags: ["trade", "short", "closed"],
              isPublic: true,
              source: "agent_skill",
              startedAt: now - 86400 * 6,
              updatedAt: now - 86400 * 5,
              completedAt: now - 86400 * 5,
              events: [
                { eventType: "completed", note: "Closed trade with +12,600 AGC realized profit (+42%).", createdAt: now - 86400 * 5 },
              ],
            },
            {
              id: "demo-5",
              walletAddress: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
              externalKey: "receive-bnb-funding-01",
              status: "past",
              category: "receives",
              title: "Received 1.50 BNB Funding Deposit",
              summary: "Incoming BNB gas & presale capital received from main Zerion treasury wallet.",
              protocol: "BSC Transfer",
              chain: "BSC",
              invested: "1.50 BNB",
              currentValue: "1.50 BNB",
              pnl: "Received",
              pnlPct: null,
              statusNote: "Confirmed on BSC Mainnet.",
              txHashes: [],
              links: [],
              tags: ["receive", "BNB"],
              isPublic: true,
              source: "agent_skill",
              startedAt: now - 86400 * 7,
              updatedAt: now - 86400 * 7,
              completedAt: now - 86400 * 7,
              events: [],
            },
            {
              id: "demo-6",
              walletAddress: "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21",
              externalKey: "send-agc-profit-sweep",
              status: "past",
              category: "sends",
              title: "Sent 40,000 AGC Profit Sweep to Cold Vault",
              summary: "Transferred realized weekly trading profits from .ai wallet to owner hardware wallet.",
              protocol: "BSC Transfer",
              chain: "BSC",
              invested: "40,000 AGC",
              currentValue: "Settled",
              pnl: "Sent",
              pnlPct: null,
              statusNote: "Confirmed on BSC Mainnet.",
              txHashes: [],
              links: [],
              tags: ["send", "AGC"],
              isPublic: true,
              source: "agent_skill",
              startedAt: now - 86400 * 4,
              updatedAt: now - 86400 * 4,
              completedAt: now - 86400 * 4,
              events: [],
            },
          ],
        },
      ],
    };
  }

  // ---------------- API Calls ----------------
  async function api(path, opts = {}) {
    const headers = { "content-type": "application/json", ...(opts.headers || {}) };
    if (state.viewerToken && !headers.authorization) {
      headers.authorization = `Bearer ${state.viewerToken}`;
    }
    const res = await fetch(path, { ...opts, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || data.error || `HTTP ${res.status}`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  async function loadGlobalHealth() {
    try {
      await api("/api/health", { headers: {} });
      $("globalBurnText").textContent = "BSC · Zero-Knowledge E2EE";
      renderCardMode();
    } catch {}
  }

  function loadProgress() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_PROGRESS_KEY) || "null");
    } catch {
      return null;
    }
  }
  function saveProgress(obj) {
    try {
      localStorage.setItem(STORAGE_PROGRESS_KEY, JSON.stringify({ ...obj, savedAt: Date.now() }));
    } catch {}
  }
  function clearProgress() {
    localStorage.removeItem(STORAGE_PROGRESS_KEY);
  }

  function openSetupViewForWallet(address, handle, restoredPair = null) {
    state.unlockedWallet = { address, handle };
    saveProgress({
      step: "setup",
      address,
      handle,
      pairPayload: restoredPair || state.lastPairPayload || null,
    });
    const label = handle ? `${handle} (${shortAddr(address)})` : address;
    $("setupWalletLine").textContent = label;
    $("pairAgentInput").value = handle || address;
    if (restoredPair) {
      state.lastPairPayload = restoredPair;
      $("pairPromptBox").textContent = state.lang === "zh" ? restoredPair.promptZh : restoredPair.promptEn;
      $("pairMetaLine").textContent = restoredPair.resolvedHandle
        ? tf("pairMetaResolved", { h: restoredPair.resolvedHandle, a: shortAddr(restoredPair.resolvedAddress), p: restoredPair.pairId })
        : tf("pairMetaAuto", { p: restoredPair.pairId });
      $("promptResultWrap").classList.remove("hidden");
    }
    showView("setup");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const prewarmedPairs = {};
  const prewarmPromises = {};
  let autoPollTimer = null;
  let activePollTarget = null;
  let autoPollBusy = false;
  let postConnectRefreshTimer = null;

  function normalizeAgentCacheKey(raw, mode = state.cardMode) {
    const m = mode === "connect" ? "connect" : "buy";
    return `${m}:${String(raw || "").trim().toLowerCase().replace(/^@/, "")}`;
  }

  function setAgentStatus(msg, tone = "") {
    const el = $("buyAgentStatus");
    if (!el) return;
    if (!msg) {
      el.textContent = "";
      el.classList.add("hidden");
      return;
    }
    el.textContent = msg;
    el.style.color = tone === "ok" ? "var(--green)" : tone === "err" ? "var(--rose)" : "var(--muted)";
    el.classList.remove("hidden");
  }

  function renderCardMode() {
    state.cardMode = "connect";
    if ($("cardModeIcon")) $("cardModeIcon").textContent = "⚡";
    if ($("cardModeTitle")) $("cardModeTitle").textContent = t("connectCardTitle");
    if ($("vipPerksBar")) $("vipPerksBar").classList.remove("hidden");
    if ($("cardModeHint")) $("cardModeHint").textContent = t("connectStep1Hint");
    if ($("landingPriceBadge")) {
      const badge = $("landingPriceBadge");
      badge.textContent = t("connectPriceBadge");
      badge.classList.add("badge-emerald");
      badge.classList.remove("badge-gold");
    }
    const buyBtn = $("getBuyPromptBtn");
    if (buyBtn && !buyBtn.disabled && !buyBtn._resetTimer) {
      buyBtn.textContent = t("getConnectPromptBtn");
    }
  }

  function setCardMode(_mode, opts = {}) {
    state.cardMode = "connect";
    renderCardMode();
    const raw = ($("buyAgentInput") && $("buyAgentInput").value.trim()) || "";
    if (!opts.skipPrewarm) {
      prewarmOneShotPair(raw, false, "connect").catch(() => {});
    }
  }

  function updateAutoOpenUi() {
    const box = $("autoOpenBox");
    if (!box) return;
    const isListening = Boolean(activePollTarget && activePollTarget.pairId && activePollTarget.pollSecret);
    box.classList.toggle("listening", isListening);
    if ($("autoOpenTitle")) {
      $("autoOpenTitle").textContent = t(isListening ? "autoOpenListeningTitle" : "autoOpenIdleTitle");
    }
    if ($("autoOpenDesc")) {
      $("autoOpenDesc").textContent = isListening
        ? `${t("autoOpenListeningDesc")} (${activePollTarget.pairId})`
        : t("autoOpenIdleDesc");
    }
  }

  function stopPairAutoPoll() {
    if (autoPollTimer) {
      clearInterval(autoPollTimer);
      autoPollTimer = null;
    }
    activePollTarget = null;
    autoPollBusy = false;
    hideClaimAccept();
    updateAutoOpenUi();
  }

  function stopPostConnectSyncRefresh() {
    if (postConnectRefreshTimer) {
      clearInterval(postConnectRefreshTimer);
      postConnectRefreshTimer = null;
    }
  }

  function startPostConnectSyncRefresh(initialLastSync = 0, initialWorksCount = 0) {
    stopPostConnectSyncRefresh();
    let ticks = 0;
    postConnectRefreshTimer = setInterval(async () => {
      ticks++;
      if (ticks > 12 || state.demoMode || !state.viewerToken || $("dashboardView").classList.contains("hidden")) {
        stopPostConnectSyncRefresh();
        return;
      }
      try {
        const data = await fetchFullHub();
        if (!data || !data.wallets || !data.wallets.length) return;
        const w = data.wallets[0];
        const newLastSync = Number(w.lastSyncedAt || 0);
        const newCount = Array.isArray(w.works) ? w.works.length : 0;
        if (newLastSync > initialLastSync || newCount !== initialWorksCount) {
          state.hubData = await decryptHubDataLocally(data);
          if (newCount > initialWorksCount) state.userPickedStatusTab = false;
          renderDashboard();
          if (newCount > initialWorksCount) {
            const activeAfter = getActiveWallet();
            if (activeAfter && !activeAfter.hasVaultKey && activeAfter.e2eeStats && activeAfter.e2eeStats.lockedCount > 0 && !topOpenModal()) {
              openVaultKeyModal();
            }
            showToast(
              state.lang === "zh"
                ? `✓ 已接收 ${newCount} 条端到端加密记录！`
                : `✓ Synced ${newCount} encrypted entries from your agent!`
            );
            stopPostConnectSyncRefresh();
          }
        }
      } catch {}
    }, 4000);
  }

  async function completeConnectionSession(res, vaultKeyOverride = "") {
    stopPairAutoPoll();
    closeModal("restoreModal");
    state.demoMode = false;
    state.userPickedStatusTab = false;
    state.viewerToken = res.viewerToken;
    localStorage.setItem(STORAGE_TOKEN_KEY, res.viewerToken);
    state.selectedWalletAddr = res.wallet.address;
    saveProgress({ step: "dashboard", address: res.wallet.address, handle: res.wallet.handle || "" });

    const pendingKey =
      vaultKeyOverride ||
      (state.lastBuyPayload && state.lastBuyPayload._localVaultKey) ||
      (state.lastPairPayload && state.lastPairPayload._localVaultKey) ||
      "";
    if (isValidVaultKey(pendingKey)) {
      saveVaultKey(res.wallet.address, pendingKey, true);
    }
    clearPendingKeys();
    Object.keys(prewarmedPairs).forEach((k) => delete prewarmedPairs[k]);
    showToast(
      state.lang === "zh"
        ? `✓ 已自动连接 ${res.wallet.handle || shortAddr(res.wallet.address)}，正在打开 BawDesk！`
        : `✓ Connected ${res.wallet.handle || shortAddr(res.wallet.address)} — opening BawDesk!`
    );
    await loadHub();
    loadGlobalHealth();
    const w = getActiveWallet();
    if (w && !w.hasVaultKey && w.e2eeStats && w.e2eeStats.lockedCount > 0) {
      openVaultKeyModal();
    }
    startPostConnectSyncRefresh(Number((w && w.lastSyncedAt) || 0), w && w.works ? w.works.length : 0);
  }

  async function pollPairOnce() {
    if (autoPollBusy || !activePollTarget || state.viewerToken) return;
    if (activePollTarget.expiresMs && Date.now() > activePollTarget.expiresMs) {
      stopPairAutoPoll();
      return;
    }
    autoPollBusy = true;
    const snap = activePollTarget;
    try {
      const res = await api(`/api/pair/status/${encodeURIComponent(snap.pairId)}`, {
        method: "GET",
        headers: { authorization: `Bearer ${snap.pollSecret}` },
      });
      if (!activePollTarget || activePollTarget.pairId !== snap.pairId) return;
      if (res && res.status === "confirmed" && res.viewerToken && res.wallet) {
        hideClaimAccept();
        await completeConnectionSession(res, snap.localVaultKey);
      } else if (res && res.needsAccept && res.claimedWallet) {
        showClaimAccept(snap, res.claimedWallet);
      } else if (res && (res.status === "expired" || res.status === "already_confirmed")) {
        hideClaimAccept();
        stopPairAutoPoll();
      }
    } catch (err) {
      if (err && (err.status === 401 || err.status === 404)) {
        stopPairAutoPoll();
      }
    } finally {
      autoPollBusy = false;
    }
  }

  function hideClaimAccept() {
    const box = $("claimAcceptBox");
    if (box) box.classList.add("hidden");
  }

  function currentPollSecret() {
    return (
      (activePollTarget && activePollTarget.pollSecret) ||
      (state.lastPairPayload && state.lastPairPayload.pollSecret) ||
      (state.lastBuyPayload && state.lastBuyPayload.pollSecret) ||
      (state.modalPairPayload && state.modalPairPayload.pollSecret) ||
      ""
    );
  }

  function showClaimAccept(snap, claimedWallet) {
    const box = $("claimAcceptBox");
    const text = $("claimAcceptText");
    if (!box || !text || !snap) return;
    const who = claimedWallet.handle
      ? `${claimedWallet.handle} (${claimedWallet.address})`
      : claimedWallet.address || "";
    text.textContent = `${t("claimAcceptLead")} ${tf("claimAcceptBody", { who })}`;
    const acceptBtn = $("claimAcceptBtn");
    const rejectBtn = $("claimRejectBtn");
    if (acceptBtn) acceptBtn.textContent = t("claimAcceptBtn");
    if (rejectBtn) rejectBtn.textContent = t("claimRejectBtn");
    box.classList.remove("hidden");
    if (acceptBtn && acceptBtn._pairId !== snap.pairId) {
      acceptBtn._pairId = snap.pairId;
      acceptBtn.onclick = () => acceptClaimedPair(snap);
    }
    if (rejectBtn) {
      rejectBtn.onclick = () => {
        hideClaimAccept();
        stopPairAutoPoll();
        const errEl = $("buyErrorLine");
        if (errEl) {
          errEl.textContent =
            state.lang === "zh"
              ? "已取消。请重新生成提示词，并只在确认钱包地址后继续。"
              : "Cancelled. Generate a new prompt and continue only after you recognise the wallet.";
        }
      };
    }
  }

  async function acceptClaimedPair(snap) {
    const errEl = $("buyErrorLine");
    if (errEl) errEl.textContent = "";
    const btn = $("claimAcceptBtn");
    if (btn) btn.disabled = true;
    try {
      const res = await api("/api/pair/accept", {
        method: "POST",
        headers: {},
        body: JSON.stringify({ pairId: snap.pairId, pollSecret: snap.pollSecret }),
      });
      hideClaimAccept();
      await completeConnectionSession(res, snap.localVaultKey);
    } catch (err) {
      if (errEl) errEl.textContent = err.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function startPairAutoPoll(payload) {
    if (!payload || !payload.pairId || !payload.pollSecret) return;
    stopPairAutoPoll();
    activePollTarget = {
      pairId: payload.pairId,
      pollSecret: payload.pollSecret,
      localVaultKey: payload._localVaultKey || "",
      expiresMs: payload._expiresMs || Date.parse(payload.expiresAt || "") || Date.now() + 45 * 60 * 1000,
    };
    updateAutoOpenUi();
    autoPollTimer = setInterval(() => {
      if (document.hidden) return;
      pollPairOnce();
    }, 2500);
    // Run an immediate check in case agent already claimed before tab reload
    setTimeout(() => pollPairOnce(), 450);
  }

  async function prewarmOneShotPair(agentRaw = "", force = false, mode = state.cardMode) {
    const reqMode = mode === "connect" ? "connect" : "buy";
    const key = normalizeAgentCacheKey(agentRaw, reqMode);
    const existing = prewarmedPairs[key];
    if (!force && existing && existing._expiresMs > Date.now() + 5 * 60 * 1000) {
      return existing;
    }
    if (!force && prewarmPromises[key]) return prewarmPromises[key];

    const p = (async () => {
      const bodyObj = { mode: reqMode };
      if (agentRaw && agentRaw.trim()) bodyObj.agent = agentRaw.trim();
      const res = await api("/api/pair/start", {
        method: "POST",
        headers: {},
        body: JSON.stringify(bodyObj),
      });
      // TRUE Zero-Knowledge: NEVER generate or embed a vaultKey in prompts from BawDesk!
      // The user's own AI agent generates bdvk_... locally (or reuses its existing local key).
      const existingKey = res.resolvedAddress ? getVaultKey(res.resolvedAddress) : "";
      const localVaultKey = isValidVaultKey(existingKey) ? existingKey : "";
      const promptEn = String(res.promptEn || "");
      const promptZh = String(res.promptZh || "");
      assertCanonicalPromptAddresses(promptEn, res.resolvedAddress || "");
      assertCanonicalPromptAddresses(promptZh, res.resolvedAddress || "");
      const obj = {
        ...res,
        _agentKey: key,
        _mode: res.mode || reqMode,
        _localVaultKey: localVaultKey,
        _expiresMs: Date.parse(res.expiresAt || "") || Date.now() + 40 * 60 * 1000,
        promptEn,
        promptZh,
        buyPromptEn: promptEn,
        buyPromptZh: promptZh,
      };
      prewarmedPairs[key] = obj;
      if (obj._mode !== reqMode) {
        prewarmedPairs[normalizeAgentCacheKey(agentRaw, obj._mode)] = obj;
      }
      return obj;
    })().finally(() => {
      delete prewarmPromises[key];
    });

    prewarmPromises[key] = p;
    return p;
  }

  function describeAccessStatus(who, addrShort) {
    return {
      cls: "ok",
      text:
        state.lang === "zh"
          ? `✓ ${who}${addrShort} · 永久 100% 免费（0-Gas 连接并生成专属 .ai NFT）`
          : `✓ ${who}${addrShort} · 100% Free Forever (0-Gas Connect & unique .ai NFT ready!)`,
    };
  }

  let agentCheckTimer = null;
  function scheduleAgentVerify(rawVal) {
    clearTimeout(agentCheckTimer);
    const raw = String(rawVal || "").trim();
    const errEl = $("buyErrorLine");
    if (errEl) errEl.textContent = "";
    if (!raw) {
      setAgentStatus("");
      return;
    }
    setAgentStatus(state.lang === "zh" ? "正在 BSC 链上验证 .ai 句柄..." : "Checking .ai handle on BSC...", "dim");
    agentCheckTimer = setTimeout(async () => {
      const current = ($("buyAgentInput") && $("buyAgentInput").value.trim()) || "";
      if (current !== raw) return;
      try {
        const verified = await prewarmOneShotPair(raw, false, "connect");
        if (($("buyAgentInput") && $("buyAgentInput").value.trim()) !== raw) return;
        const who = verified.resolvedHandle || shortAddr(verified.resolvedAddress);
        const addrShort = verified.resolvedAddress ? ` (${shortAddr(verified.resolvedAddress)})` : "";
        const desc = describeAccessStatus(who, addrShort);
        setAgentStatus(desc.text, desc.cls);
      } catch (err) {
        if (($("buyAgentInput") && $("buyAgentInput").value.trim()) !== raw) return;
        setAgentStatus(`✕ ${err.message}`, "err");
        $("buyPromptWrap").classList.add("hidden");
      }
    }, 450);
  }

  async function handleBuyOrConfirm(isConfirmTap = false) {
    const errEl = $("buyErrorLine");
    errEl.textContent = "";

    // MANUAL BACKUP CODE CONFIRMATION (for cross-device fallback)
    if (isConfirmTap) {
      return handleConfirmCode("landingCodeInput", "buyErrorLine", false, "confirmPurchaseBtn");
    }

    // 1-TAP BUY PERMANENT OR CONNECT AGENT -> COPY PROMPT & START AUTO-OPEN LISTENING
    const raw = $("buyAgentInput").value.trim();
    const mode = state.cardMode === "connect" ? "connect" : "buy";
    const key = normalizeAgentCacheKey(raw, mode);
    const buyBtn = $("getBuyPromptBtn");

    const showAndCopy = (payload) => {
      const effectiveMode = payload._mode || payload.mode || mode;
      if (effectiveMode !== state.cardMode) {
        setCardMode(effectiveMode, { keepPrompt: true, skipPrewarm: true });
      }
      const activePrompt = state.lang === "zh" ? payload.promptZh : payload.promptEn;
      assertCanonicalPromptAddresses(activePrompt, payload.resolvedAddress || "");
      state.lastBuyPayload = payload;
      state.lastPairPayload = payload;
      if (payload._localVaultKey && payload.pairId) {
        savePendingKey(payload.pairId, payload._localVaultKey);
      }
      if (payload.resolvedHandle || payload.resolvedAddress) {
        const who = payload.resolvedHandle || shortAddr(payload.resolvedAddress);
        const addrShort = payload.resolvedAddress ? ` (${shortAddr(payload.resolvedAddress)})` : "";
        const desc = describeAccessStatus(who, addrShort, payload.access || null, payload.hasPermanentAccess);
        setAgentStatus(desc.text, desc.cls);
      }
      $("buyPromptBox").textContent = activePrompt;
      $("buyMetaLine").textContent =
        effectiveMode === "connect"
          ? state.lang === "zh"
            ? `✓ 已复制 0-Gas 连接提示词（${payload.pairId}）· Agent 连接后将自动打开 BawDesk`
            : `✓ Auto-copied 0-gas connect prompt (${payload.pairId}) · Auto-opens once connected`
          : state.lang === "zh"
            ? `✓ 已复制一站式提示词（${payload.pairId}）· Agent 连接后将自动打开 BawDesk`
            : `✓ Auto-copied 1-shot prompt (${payload.pairId}) · Auto-opens once connected`;
      $("buyPromptWrap").classList.remove("hidden");
      saveProgress({ step: "buying", mode: effectiveMode, agentInput: raw, buyPayload: payload });

      // Start live background auto-open listener — zero verification code required!
      startPairAutoPoll(payload);

      copyText(
        activePrompt,
        effectiveMode === "connect"
          ? state.lang === "zh"
            ? "✓ 已复制 0-Gas 连接提示词！发给 Agent 后 BawDesk 将自动打开"
            : "✓ Connect Prompt copied! Paste to your agent — BawDesk will open automatically"
          : state.lang === "zh"
            ? "✓ 已复制一站式配置提示词！发给 Agent 确认一次，BawDesk 将自动打开"
            : "✓ 1-Shot Setup Prompt copied! Paste to your agent — BawDesk will open automatically"
      );

      if (buyBtn) {
        buyBtn.textContent = state.lang === "zh" ? "✓ 已复制提示词！" : "✓ Prompt Copied!";
        clearTimeout(buyBtn._resetTimer);
        buyBtn._resetTimer = setTimeout(() => {
          buyBtn._resetTimer = null;
          renderCardMode();
        }, 2200);
      }
    };

    // Fast synchronous path if already verified & pre-warmed (100% iOS Safari gesture-safe!)
    const cached = prewarmedPairs[key];
    if (cached && cached._expiresMs > Date.now() + 2 * 60 * 1000) {
      showAndCopy(cached);
      return;
    }

    // Live on-chain .ai verification + prompt generation
    if (buyBtn) {
      buyBtn.disabled = true;
      buyBtn.textContent = raw
        ? (state.lang === "zh" ? "验证 .ai 中..." : "Checking .ai...")
        : (state.lang === "zh" ? "生成中..." : "Preparing...");
    }
    try {
      const fresh = await prewarmOneShotPair(raw, true, mode);
      showAndCopy(fresh);
    } catch (err) {
      $("buyPromptWrap").classList.add("hidden");
      if (raw) setAgentStatus(`✕ ${err.message}`, "err");
      errEl.textContent = err.message;
      renderCardMode();
    } finally {
      if (buyBtn) buyBtn.disabled = false;
    }
  }

  async function fetchFullHub() {
    const first = await api("/api/hub?limit=200");
    const wallets = Array.isArray(first.wallets) ? first.wallets : [];
    for (const w of wallets) {
      let cursor = w.worksPage && w.worksPage.nextCursor;
      let guard = 0;
      while (cursor && guard < 40) {
        guard++;
        const page = await api(`/api/hub?limit=200&cursor=${encodeURIComponent(cursor)}`);
        const more = page.wallets && page.wallets[0];
        if (!more || !Array.isArray(more.works) || !more.works.length) break;
        w.works.push(...more.works);
        cursor = more.worksPage && more.worksPage.nextCursor;
        if (more.counts) w.counts = more.counts;
      }
      if (w.worksPage) w.worksPage.nextCursor = "";
    }
    return first;
  }

  async function loadHub() {
    if (state.demoMode) {
      state.hubData = buildDemoHubData();
      showView("dashboard");
      renderDashboard();
      return;
    }
    if (!state.viewerToken) {
      showView("landing");
      return;
    }
    try {
      const data = await fetchFullHub();
      if (!data.wallets || !data.wallets.length) {
        showView("landing");
        return;
      }
      state.hubData = await decryptHubDataLocally(data);
      if (
        state.selectedWalletAddr !== "ALL" &&
        !data.wallets.some((w) => w.address.toLowerCase() === state.selectedWalletAddr.toLowerCase())
      ) {
        state.selectedWalletAddr = data.wallets.length === 1 ? data.wallets[0].address : "ALL";
      } else if (data.wallets.length === 1) {
        state.selectedWalletAddr = data.wallets[0].address;
      }
      showView("dashboard");
      renderDashboard();
      loadBscTransfersForActiveWallet(false);
    } catch (err) {
      if (err.status === 401) {
        localStorage.removeItem(STORAGE_TOKEN_KEY);
        state.viewerToken = "";
        showView("landing");
      } else {
        showToast(err.message, true);
      }
    }
  }

  function showView(name) {
    state.currentView = name;
    $("landingView").classList.toggle("hidden", name !== "landing");
    $("setupView").classList.toggle("hidden", name !== "setup");
    $("dashboardView").classList.toggle("hidden", name !== "dashboard");
    $("publicView").classList.toggle("hidden", name !== "public");
    if ($("flexZoneView")) $("flexZoneView").classList.toggle("hidden", name !== "flexzone");
    $("navDisconnectBtn").classList.toggle("hidden", !state.viewerToken || state.demoMode);
    document.body.classList.toggle("has-bottom-bar", name === "dashboard");
    closeToolbarMenu();
  }
  function closeToolbarMenu() {
    const m = $("toolbarActions");
    if (m) m.classList.remove("open");
    const b = $("toolbarMoreBtn");
    if (b) b.setAttribute("aria-expanded", "false");
  }

  // ---------------- Pairing Handlers ----------------
  async function handleStartPair(inputId, wrapId, boxId, metaId, errId, storeKey) {
    const btn = inputId === "pairAgentInput" ? $("generatePromptBtn") : $("modalGeneratePromptBtn");
    const errEl = $(errId);
    errEl.textContent = "";
    btn.disabled = true;
    try {
      const agent = $(inputId).value.trim();
      const res = await api("/api/pair/start", {
        method: "POST",
        headers: {},
        body: JSON.stringify({ agent }),
      });
      // True Client-Side Zero-Knowledge: NEVER embed or generate a vaultKey in website prompts.
      // The user's AI agent generates or reuses the vaultKey locally and shares it with the user directly.
      const existingKey = res.resolvedAddress ? getVaultKey(res.resolvedAddress) : "";
      if (isValidVaultKey(existingKey)) {
        savePendingKey(res.pairId, existingKey);
        res._localVaultKey = existingKey;
      }

      state[storeKey] = res;
      if (state.unlockedWallet) {
        saveProgress({
          step: "setup",
          address: state.unlockedWallet.address,
          handle: state.unlockedWallet.handle,
          pairPayload: res,
        });
      }
      $(boxId).textContent = state.lang === "zh" ? res.promptZh : res.promptEn;
      if (metaId && $(metaId)) {
        $(metaId).textContent = res.resolvedHandle
          ? tf("pairMetaResolved", { h: res.resolvedHandle, a: shortAddr(res.resolvedAddress), p: res.pairId })
          : tf("pairMetaAuto", { p: res.pairId });
      }
      $(wrapId).classList.remove("hidden");
      startPairAutoPoll(res);
      showToast(state.lang === "zh" ? "绑定提示词已生成，发送给 Agent 后将自动打开桌面！" : "Link prompt ready! Paste to your agent — BawDesk will open automatically.");
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function handleConfirmCode(inputId, errId, isModal = false, btnIdOverride = null) {
    const errEl = $(errId);
    errEl.textContent = "";
    const code = $(inputId).value.trim();
    if (!code) {
      errEl.textContent = state.lang === "zh" ? "请输入 Agent 回复的 BD- 备用验证码" : "Enter the BD- backup code from your agent.";
      return;
    }
    const pollSecret = currentPollSecret();
    if (!pollSecret) {
      errEl.textContent = t("confirmNeedsPoll");
      return;
    }
    const btn = $(btnIdOverride || (isModal ? "modalConfirmCodeBtn" : "confirmCodeBtn"));
    if (btn) btn.disabled = true;
    try {
      const res = await api("/api/pair/confirm", {
        method: "POST",
        headers: {},
        body: JSON.stringify({ code, pollSecret }),
      });
      const pendingKey =
        (isModal && state.modalPairPayload && state.modalPairPayload._localVaultKey) ||
        (state.lastBuyPayload && state.lastBuyPayload._localVaultKey) ||
        (state.lastPairPayload && state.lastPairPayload._localVaultKey) ||
        getLatestPendingKey();
      $(inputId).value = "";
      await completeConnectionSession(res, pendingKey);
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  // ---------------- Dashboard Rendering ----------------
  function getActiveWallet() {
    if (!state.hubData || !state.hubData.wallets.length) return null;
    return state.hubData.wallets[0];
  }

  function loadCachedBscTransfers(addr) {
    if (!addr) return [];
    try {
      const map = JSON.parse(localStorage.getItem(STORAGE_BSC_TXS_KEY) || "{}") || {};
      const entry = map[addr.toLowerCase()];
      return entry && Array.isArray(entry.transfers) ? entry.transfers.slice(0, 50) : [];
    } catch {
      return [];
    }
  }

  function saveCachedBscTransfers(addr, transfers) {
    if (!addr || !Array.isArray(transfers)) return;
    try {
      const map = JSON.parse(localStorage.getItem(STORAGE_BSC_TXS_KEY) || "{}") || {};
      map[addr.toLowerCase()] = { transfers: transfers.slice(0, 50), savedAt: Date.now() };
      localStorage.setItem(STORAGE_BSC_TXS_KEY, JSON.stringify(map));
    } catch {}
  }

  async function loadBscTransfersForActiveWallet(forceRefresh = false) {
    if (state.demoMode || !state.viewerToken) return;
    const w = getActiveWallet();
    if (!w || !w.address) return;
    const key = w.address.toLowerCase();

    // Hydrate immediately from local cache while live BSC check runs
    if (!state.bscTransfersByWallet[key]) {
      const cached = loadCachedBscTransfers(key);
      if (cached.length) {
        state.bscTransfersByWallet[key] = cached;
        renderDashboard();
      }
    }

    if (state.bscTransfersLoading && !forceRefresh) return;
    state.bscTransfersLoading = true;
    try {
      const res = await api(`/api/hub/bsc-transfers${forceRefresh ? "?refresh=1" : ""}`);
      if (res && res.ok && Array.isArray(res.transfers)) {
        const list = res.transfers.slice(0, 50);
        if (list.length > 0 || !state.bscTransfersByWallet[key] || !state.bscTransfersByWallet[key].length) {
          state.bscTransfersByWallet[key] = list;
          if (list.length > 0) saveCachedBscTransfers(key, list);
          if (!$("dashboardView").classList.contains("hidden")) {
            renderDashboard();
          }
        }
      }
    } catch {
      // Non-fatal: keep cached BSC transfers & E2EE works intact
    } finally {
      state.bscTransfersLoading = false;
    }
  }

  function getVisibleWorks() {
    const w = getActiveWallet();
    if (!w) return [];
    const handle = w.handle || shortAddr(w.address);
    // Never show locked/undecryptable E2EE placeholder cards inside Active/Live, Trades, or History feeds
    const base = (w.works || [])
      .filter((item) => !item.locked)
      .map((item) => ({
        ...item,
        category: normalizeCategory(item.category),
        _walletHandle: handle,
      }));

    if (state.demoMode) return base;

    const liveBsc = state.bscTransfersByWallet[w.address.toLowerCase()] || [];
    if (!liveBsc.length) return base;

    const existingTxHashes = new Set();
    for (const item of base) {
      if (Array.isArray(item.txHashes)) {
        for (const h of item.txHashes) {
          if (h) existingTxHashes.add(String(h).toLowerCase());
        }
      }
    }

    const merged = [...base];
    let added = 0;
    for (const tx of liveBsc) {
      if (added >= 50) break;
      const hash = tx.txHashes && tx.txHashes[0] ? String(tx.txHashes[0]).toLowerCase() : "";
      if (hash && existingTxHashes.has(hash)) continue;
      if (hash) existingTxHashes.add(hash);
      merged.push({
        ...tx,
        category: normalizeCategory(tx.category),
        _walletHandle: handle,
      });
      added++;
    }

    merged.sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
    return merged;
  }

  function renderCategoryPills() {
    const wrap = $("catPills");
    if (!wrap) return;
    const allWorks = state.hubData ? getVisibleWorks() : [];
    const catCounts = {};
    for (const w of allWorks) {
      catCounts[w.category] = (catCounts[w.category] || 0) + 1;
    }
    wrap.innerHTML = CATEGORIES.map((c) => {
      const cnt = c.id === "all" ? allWorks.length : catCounts[c.id] || 0;
      const badge = cnt > 0 && c.id !== "all" ? ` <span class="tab-count">${cnt}</span>` : "";
      return `<button class="cat-pill ${state.categoryFilter === c.id ? "active" : ""}" data-cat="${c.id}">${c.icon} ${
        state.lang === "zh" ? c.zh : c.en
      }${badge}</button>`;
    }).join("");
    wrap.querySelectorAll(".cat-pill").forEach((b) => {
      b.onclick = () => {
        const nextCat = b.getAttribute("data-cat");
        state.categoryFilter = nextCat;
        // Sends & Receives (and History-only categories) live in Past/All — auto-switch off Active if 0 Active matches!
        if (nextCat !== "all" && state.statusTab === "present") {
          const visible = getVisibleWorks();
          const hasPresent = visible.some(
            (x) => x.category === nextCat && (x.status === "present" || x.status === "paused")
          );
          const hasAny = visible.some((x) => x.category === nextCat);
          if (!hasPresent && hasAny) {
            setStatusTab("all");
          }
        }
        renderCategoryPills();
        renderWorksGrid();
      };
    });
  }

  function renderDashboard() {
    if (!state.hubData) return;
    $("demoBanner").classList.toggle("hidden", !state.demoMode);

    // Single .ai Wallet Identity Header
    const activeW = getActiveWallet();
    if (activeW) {
      const oc = activeW.onChain || {};
      const nftMeta =
        window.BawDeskNft && $("dashAiNftCanvas")
          ? window.BawDeskNft.drawAiNft($("dashAiNftCanvas"), activeW.address, activeW.handle || "", activeW.aiNft || null, true)
          : null;
      if (nftMeta && $("dashAiNftTag")) {
        $("dashAiNftTag").textContent = `${nftMeta.rarity} #${nftMeta.tokenId}`;
      }
      const fz = activeW.flexZone || null;
      const rankChip =
        fz && Number(fz.rank) > 0
          ? `<span class="badge badge-gold" id="dashFlexRankChip" style="cursor:pointer;">🏆 FLEXZONE #${Number(fz.rank)}</span>`
          : `<span class="badge badge-emerald">✓ FREE FOREVER</span>`;
      $("dashHandle").innerHTML = `${esc(activeW.handle || shortAddr(activeW.address))} ${rankChip}`;
      if ($("dashFlexRankChip")) $("dashFlexRankChip").onclick = () => openFlexZone();
      $("dashAddress").textContent = activeW.address;
      $("dashBscScanLink").href = `${CFG.explorerBase}/address/${activeW.address}`;
      $("dashLastSync").textContent = `${t("lastSync")}: ${timeAgo(activeW.lastSyncedAt)}`;

      const badges = [];
      if (nftMeta) {
        badges.push(`<span class="badge badge-gold">◈ ${esc(nftMeta.edition)} · ${esc(nftMeta.rarity)}</span>`);
      }
      if (
        !state.demoMode &&
        activeW.hasVaultKey &&
        activeW.e2eeStats &&
        activeW.e2eeStats.lockedCount > 0 &&
        activeW.e2eeStats.decryptedCount === 0
      ) {
        badges.push(
          `<span class="badge badge-rose">${esc(
            state.lang === "zh"
              ? `✕ 密钥不匹配（${activeW.e2eeStats.lockedCount} 条未解密）`
              : `✕ Key Mismatch (${activeW.e2eeStats.lockedCount} locked)`
          )}</span>`
        );
      } else if (activeW.hasVaultKey) {
        badges.push(`<span class="badge badge-emerald">◉ E2EE AES-256-GCM</span>`);
      } else if (!state.demoMode && activeW.e2eeStats && activeW.e2eeStats.lockedCount > 0) {
        badges.push(`<span class="badge badge-rose">${esc(tf("badgeKeyRequired", { n: activeW.e2eeStats.lockedCount }))}</span>`);
      }
      if (activeW.isAiRegistered) badges.push(`<span class="badge badge-cyan">✓ Binance .ai ID</span>`);
      if (activeW.eip712Verified) {
        badges.push(`<span class="badge badge-emerald">${esc(t("badgeEip"))}</span>`);
      } else {
        badges.push(`<span class="badge">${esc(t("badgeCodeLinked"))}</span>`);
      }
      if (activeW.agentPlatform) badges.push(`<span class="badge badge-violet">⚙ ${esc(activeW.agentPlatform)}</span>`);
      if (activeW.syncActive === false) {
        badges.push(`<span class="badge badge-rose">${esc(t("badgeSyncRevoked"))}</span>`);
      }
      if (activeW.publicEnabled) {
        badges.push(`<span class="badge badge-cyan">${esc(t("badgePublic"))}: /?p=${esc(activeW.publicSlug)}</span>`);
      }
      if (activeW.onChain && activeW.onChain.anchorCount > 0) {
        const ocSnap = activeW.onChain;
        const anchorHref =
          safeHttpUrl(ocSnap.anchorExplorerUrl) || `${CFG.explorerBase}/address/${CFG.registryAddress}#events`;
        const tsLabel = ocSnap.lastAnchoredAt ? ` · ${timeAgo(ocSnap.lastAnchoredAt)}` : "";
        const rootTip = ocSnap.latestRoot ? `Root: ${ocSnap.latestRoot}` : "Verified on BSC Mainnet";
        badges.push(
          `<a class="badge badge-gold badge-link" href="${esc(anchorHref)}" target="_blank" rel="noopener noreferrer" title="${esc(rootTip)}">${esc(
            tf("badgeProofs", { n: ocSnap.anchorCount })
          )}${esc(tsLabel)} ↗</a>`
        );
      }
      $("dashBadges").innerHTML = badges.join("");
      if ($("dashQuickActions")) {
        $("dashQuickActions").classList.toggle("hidden", state.demoMode);
      }

      const lpMetricHtml =
        Number(oc.agentPerpLpAgc || 0) > 0
          ? `<div class="oc-box"><label>AgentPerp LP</label><strong style="color:var(--gold);">${Number(
              oc.agentPerpLpAgc
            ).toLocaleString()} AGC</strong></div>`
          : "";
      $("dashOnChainMetrics").innerHTML = `
        <div class="oc-box"><label>BNB</label><strong>${Number(oc.bnbBalance || 0).toFixed(4)}</strong></div>
        <div class="oc-box"><label>$AGC</label><strong>${Number(oc.agcBalance || 0).toLocaleString()}</strong></div>
        ${lpMetricHtml}
      `;
    }

    // KPI counts
    const allWorks = getVisibleWorks();
    const presentCount = allWorks.filter((x) => x.status === "present").length;
    const pastCount = allWorks.filter((x) => x.status === "past").length;
    const totalAnchors = Number((activeW && activeW.onChain && activeW.onChain.anchorCount) || 0);

    // If Active has 0 items but History/Transfers has items, auto-show All so the desk never looks empty
    if (state.statusTab === "present" && presentCount === 0 && allWorks.length > 0 && !state.userPickedStatusTab) {
      setStatusTab("all");
    }

    $("kpiPresentVal").textContent = presentCount;
    $("kpiPastVal").textContent = pastCount;
    renderKpiInsights(allWorks);
    renderBackupBanner();
    renderAttentionStrip(allWorks);
    $("kpiAnchorsVal").textContent = totalAnchors;
    $("tabPresentCount").textContent = presentCount;
    $("tabPastCount").textContent = pastCount;
    $("tabAllCount").textContent = allWorks.length;

    renderCategoryPills();
    renderWorksGrid();
  }

  function renderKpiInsights(allWorks) {
    // Active capital in play (present + paused)
    const live = allWorks.filter((x) => x.status === "present" || x.status === "paused");
    const cap = sumByToken(live.map((x) => parseAmount(x.invested))).slice(0, 2);
    $("kpiPresentSub").textContent = cap.length
      ? tf("kpiInPlay", { v: cap.map(([tk, n]) => fmtAmount(n, tk, false)).join(" · ") })
      : t("kpiPresentSub");

    // Win rate on closed works
    let wins = 0;
    let decided = 0;
    for (const x of allWorks) {
      if (x.status !== "past" && x.status !== "failed") continue;
      let sign = null;
      if (typeof x.pnlPct === "number" && isFinite(x.pnlPct)) sign = Math.sign(x.pnlPct);
      else {
        const a = parseAmount(x.pnl);
        if (a && a.signed) sign = Math.sign(a.n);
        else if (x.status === "failed") sign = -1;
      }
      if (sign === null || sign === 0) continue;
      decided++;
      if (sign > 0) wins++;
    }
    $("kpiPastSub").textContent = decided
      ? tf("kpiWinRate", { p: Math.round((wins / decided) * 100), w: wins, n: decided })
      : t("kpiPastSub");

    // Net PnL per token
    const pnlParsed = allWorks.map((x) => {
      const a = parseAmount(x.pnl);
      return a && a.signed ? a : null;
    });
    const counted = pnlParsed.filter(Boolean).length;
    const totals = sumByToken(pnlParsed);
    const valEl = $("kpiPnlVal");
    if (!totals.length) {
      valEl.textContent = "—";
      valEl.className = "kpi-value kpi-value-pnl";
      $("kpiPnlSub").textContent = t("kpiPnlNone");
      return;
    }
    const [tk0, n0] = totals[0];
    valEl.textContent = fmtAmount(n0, tk0, true);
    valEl.className = "kpi-value kpi-value-pnl " + (n0 > 0 ? "pnl-pos" : n0 < 0 ? "pnl-neg" : "");
    const rest = totals.slice(1, 3).map(([tk, n]) => fmtAmount(n, tk, true)).join(" · ");
    $("kpiPnlSub").textContent = rest ? `${rest} · ${tf("kpiPnlSub", { n: counted })}` : tf("kpiPnlSub", { n: counted });
  }

  function walletsInScope() {
    if (!state.hubData) return [];
    if (state.selectedWalletAddr === "ALL") return state.hubData.wallets;
    const w = getActiveWallet();
    return w ? [w] : [];
  }

  function renderBackupBanner() {
    const el = $("backupBanner");
    if (state.demoMode || sessionStorage.getItem("bawdesk_backup_later") === "1") {
      el.classList.add("hidden");
      return;
    }
    const needs = walletsInScope().filter((w) => isValidVaultKey(getVaultKey(w.address)) && !isVaultBackedUp(w.address));
    el.classList.toggle("hidden", !needs.length);
    el._wallet = needs[0] ? needs[0].address : "";
  }

  const STALE_SEC = 7 * 86400;
  const SYNC_STALE_SEC = 86400;
  function isStaleWork(x, now) {
    return x.status === "present" && x.updatedAt && now - Number(x.updatedAt) > STALE_SEC;
  }

  function renderAttentionStrip(allWorks) {
    const el = $("attentionStrip");
    const now = Math.floor(Date.now() / 1000);
    const items = [];
    const stale = allWorks.filter((x) => isStaleWork(x, now)).length;
    if (stale) items.push({ kind: "stale", text: tf("attnStale", { n: stale }), action: "resync" });
    const activeW = getActiveWallet();
    const e2ee = (activeW && activeW.e2eeStats) || { lockedCount: 0, decryptedCount: 0 };
    // Only prompt Unlock when the user has NOT yet unlocked/decrypted their desk with a valid key
    if (!state.demoMode && activeW && e2ee.lockedCount > 0 && (!activeW.hasVaultKey || e2ee.decryptedCount === 0)) {
      items.push({ kind: "locked", text: tf("attnLocked", { n: e2ee.lockedCount }), action: "unlock" });
    }
    const failed = allWorks.filter((x) => x.status === "failed").length;
    if (failed) items.push({ kind: "failed", text: tf("attnFailed", { n: failed }), action: "view-failed" });
    for (const w of walletsInScope()) {
      if (w.lastSyncedAt && now - Number(w.lastSyncedAt) > SYNC_STALE_SEC) {
        items.push({ kind: "sync", text: tf("attnSync", { h: w.handle || shortAddr(w.address) }), action: "resync", wallet: w.address });
      }
    }
    if (!items.length && !state.focusFilter) {
      el.classList.add("hidden");
      el.innerHTML = "";
      return;
    }
    const btnLabel = { resync: t("attnResync"), unlock: t("attnUnlock"), "view-failed": t("attnView") };
    let html = `<div class="attn-head"><span class="attn-dot"></span>${esc(t("attnTitle"))}</div><div class="attn-items">`;
    for (const it of items) {
      html += `<div class="attn-item attn-${it.kind}"><span>${esc(it.text)}</span>
        <button class="btn btn-sm btn-ghost" data-attn="${it.action}" data-wallet="${esc(it.wallet || "")}">${esc(btnLabel[it.action])}</button></div>`;
    }
    if (state.focusFilter) {
      html += `<div class="attn-item attn-filter"><span>${esc(tf("attnShowing", { f: t("optFailed") }))}</span>
        <button class="btn btn-sm" data-attn="clear">${esc(t("attnClear"))}</button></div>`;
    }
    html += `</div>`;
    el.innerHTML = html;
    el.classList.remove("hidden");
    el.querySelectorAll("[data-attn]").forEach((b) => {
      b.onclick = () => {
        const a = b.getAttribute("data-attn");
        if (a === "resync") {
          const wa = b.getAttribute("data-wallet");
          if (wa && state.selectedWalletAddr === "ALL") state.selectedWalletAddr = wa;
          openNudgeModal();
        } else if (a === "unlock") {
          openVaultKeyModal();
        } else if (a === "view-failed") {
          state.focusFilter = "failed";
          setStatusTab("past");
          renderDashboard();
        } else if (a === "clear") {
          state.focusFilter = null;
          renderDashboard();
        }
      };
    });
  }

  function setStatusTab(status) {
    state.statusTab = status;
    $("statusTabs").querySelectorAll(".tab-btn").forEach((x) => {
      const on = x.getAttribute("data-status") === status;
      x.classList.toggle("active", on);
      x.setAttribute("aria-selected", on ? "true" : "false");
    });
  }

  function catMeta(id) {
    return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
  }

  function statusBadgeHtml(status) {
    if (status === "present") {
      return `<span class="badge badge-emerald"><span class="dot-live" style="width:6px;height:6px;"></span> ${
        state.lang === "zh" ? "进行中 PRESENT" : "LIVE PRESENT"
      }</span>`;
    }
    if (status === "past") {
      return `<span class="badge badge-cyan">✓ ${state.lang === "zh" ? "已完成 PAST" : "COMPLETED PAST"}</span>`;
    }
    if (status === "paused") {
      return `<span class="badge badge-gold">‖ ${state.lang === "zh" ? "已暂停" : "PAUSED"}</span>`;
    }
    return `<span class="badge badge-rose">✕ ${state.lang === "zh" ? "已失败" : "FAILED"}</span>`;
  }

  function buildWorkCardHtml(w, showWalletTag = false) {
    const cm = catMeta(w.category);
    const pnlCls =
      w.pnlPct !== null && w.pnlPct !== undefined
        ? w.pnlPct >= 0
          ? "pnl-pos"
          : "pnl-neg"
        : String(w.pnl || "").startsWith("+")
          ? "pnl-pos"
          : String(w.pnl || "").startsWith("-")
            ? "pnl-neg"
            : "";

    const hasMetrics = w.invested || w.currentValue || w.pnl;

    return `
      <article class="work-card status-${esc(w.status)}" data-work-id="${esc(w.id)}" tabindex="0" role="button">
        <div class="work-top">
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            ${statusBadgeHtml(w.status)}
            <span class="badge">${cm.icon} ${esc(state.lang === "zh" ? cm.zh : cm.en)}</span>
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            ${w.protocol ? `<span class="badge">${esc(w.protocol)}</span>` : ""}
            <span class="badge" style="font-family:var(--font-mono);font-size:10.5px;">${esc(w.chain || "BSC")}</span>
          </div>
        </div>

        <h3 class="work-title">${esc(w.title)}</h3>
        ${w.summary ? `<p class="work-summary">${esc(w.summary)}</p>` : ""}

        ${
          hasMetrics
            ? `<div class="work-metrics">
                 <div class="wm-item"><label>${esc(t("invested"))}</label><span>${esc(w.invested || "—")}</span></div>
                 <div class="wm-item"><label>${esc(t("current"))}</label><span>${esc(w.currentValue || "—")}</span></div>
                 <div class="wm-item"><label>${esc(t("pnl"))}</label><span class="${pnlCls}">${esc(w.pnl || "—")}${
                     w.pnlPct !== null && w.pnlPct !== undefined ? ` (${w.pnlPct >= 0 ? "+" : ""}${w.pnlPct}%)` : ""
                   }</span></div>
               </div>`
            : ""
        }

        ${w.statusNote ? `<div class="work-note">› ${esc(w.statusNote)}</div>` : ""}

        <div class="work-footer">
          <div class="tags-wrap">
            ${showWalletTag && w._walletHandle ? `<span class="tag" style="color:var(--cyan);">@${esc(w._walletHandle)}</span>` : ""}
            ${(w.tags || []).slice(0, 4).map((tg) => `<span class="tag">#${esc(tg)}</span>`).join("")}
          </div>
          <span>${esc(
            w.source === "bsc_onchain"
              ? state.lang === "zh"
                ? "⛓ BSC 转入转出（Rabby 索引或公共 RPC）"
                : "⛓ BSC transfer (Rabby indexer or public RPC)"
              : w.encrypted
                ? w.locked
                  ? t("cardLocked")
                  : t("cardPrivate")
                : t("cardPublic")
          )} · ${timeAgo(w.updatedAt)}</span>
        </div>
      </article>
    `;
  }

  function renderWorksGrid() {
    const grid = $("worksGrid");
    const allWorks = getVisibleWorks();
    const q = state.searchQuery.trim().toLowerCase();

    const filtered = allWorks.filter((w) => {
      if (state.statusTab === "present" && w.status !== "present" && w.status !== "paused") return false;
      if (state.statusTab === "past" && w.status !== "past" && w.status !== "failed") return false;
      if (state.categoryFilter !== "all" && w.category !== state.categoryFilter) return false;
      if (state.focusFilter === "failed" && w.status !== "failed") return false;
      if (q) {
        const hay = `${w.title} ${w.summary} ${w.protocol} ${w.statusNote} ${(w.tags || []).join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!filtered.length) {
      const activeW = getActiveWallet();
      const e2ee = (activeW && activeW.e2eeStats) || { lockedCount: 0, decryptedCount: 0 };
      if (!state.demoMode && activeW && e2ee.lockedCount > 0 && e2ee.decryptedCount === 0 && !q) {
        const mismatch = Boolean(activeW.hasVaultKey);
        const title = mismatch
          ? state.lang === "zh"
            ? `已保存的 Vault Key 无法解密这 ${e2ee.lockedCount} 条加密记录`
            : `Saved Vault Key didn't match your ${e2ee.lockedCount} encrypted entries`
          : state.lang === "zh"
            ? `检测到 ${e2ee.lockedCount} 条端到端加密记录`
            : `${e2ee.lockedCount} encrypted entries ready to unlock`;
        const desc = mismatch
          ? state.lang === "zh"
            ? "请让你的 Agent 输出 ~/.bawdesk/config.json 中最新的 bdvk_ 密钥，然后点击下方更新密钥（本地解密耗时 <10ms）。"
            : "Ask your agent for the latest bdvk_ vaultKey in ~/.bawdesk/config.json, then paste it below (local decryption takes <10ms)."
          : state.lang === "zh"
            ? "粘贴你的本地 Vault Key（bdvk_...）即可在浏览器内瞬间解密查看全部记录。"
            : "Paste your local Vault Key (bdvk_...) to decrypt all entries locally in your browser (<10ms).";
        const btnTxt = mismatch
          ? state.lang === "zh"
            ? "🔑 更新 Vault Key"
            : "🔑 Update Vault Key"
          : state.lang === "zh"
            ? "🔑 输入 Vault Key 解密"
            : "🔑 Enter Vault Key to Unlock";
        grid.innerHTML = `<div class="empty-state"><h3>${esc(title)}</h3><p>${esc(desc)}</p><div style="margin-top:14px;"><button type="button" class="btn btn-primary btn-sm" id="emptyUnlockBtn">${esc(btnTxt)}</button></div></div>`;
        const uBtn = $("emptyUnlockBtn");
        if (uBtn) uBtn.onclick = openVaultKeyModal;
        return;
      }
      grid.innerHTML = `<div class="empty-state"><h3>${esc(t("emptyTitle"))}</h3><p>${esc(t("emptyDesc"))}</p></div>`;
      return;
    }

    const multi = state.selectedWalletAddr === "ALL" && state.hubData.wallets.length > 1;
    grid.innerHTML = filtered.map((w) => buildWorkCardHtml(w, multi)).join("");
    grid.querySelectorAll(".work-card").forEach((card) => {
      card.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      };
      card.onclick = () => {
        const id = card.getAttribute("data-work-id");
        const found = allWorks.find((x) => x.id === id);
        if (found && found.locked) {
          openVaultKeyModal();
          return;
        }
        if (found) openWorkDetail(found);
      };
    });
  }

  async function buildWorkSubmissionPayload(walletAddress, fields) {
    const isPublic = Boolean(fields.isPublic);
    if (isPublic) {
      return {
        walletAddress,
        externalKey: fields.externalKey || undefined,
        status: fields.status,
        category: fields.category,
        title: fields.title,
        summary: fields.summary,
        protocol: fields.protocol,
        chain: fields.chain || "BSC",
        invested: fields.invested,
        currentValue: fields.currentValue,
        pnl: fields.pnl,
        pnlPct: fields.pnlPct,
        statusNote: fields.statusNote,
        txHashes: fields.txHashes || [],
        links: fields.links || [],
        tags: fields.tags || [],
        isPublic: true,
        encrypted: false,
      };
    }

    const vk = getVaultKey(walletAddress);
    if (!isValidVaultKey(vk)) {
      throw new Error(
        state.lang === "zh"
          ? "保存私密记录前，请先粘贴 Agent 给你的 bdvk_ 密钥。BawDesk 不会在浏览器里生成密钥。"
          : "Paste the bdvk_ vault key from your agent before saving a private entry. BawDesk does not generate that key in the browser."
      );
    }
    const rawKey = fields.rawExternalKey || fields.externalKey || `${fields.protocol || "work"}-${fields.title}-${Date.now()}`;
    const blindedKey =
      fields.externalKey && fields.externalKey.startsWith("ek_")
        ? fields.externalKey
        : await blindExternalKey(vk, rawKey);

    const secretObj = {
      rawExternalKey: rawKey,
      category: fields.category || "other",
      title: fields.title,
      summary: fields.summary || "",
      protocol: fields.protocol || "",
      chain: fields.chain || "BSC",
      invested: fields.invested || "",
      currentValue: fields.currentValue || "",
      pnl: fields.pnl || "",
      pnlPct: fields.pnlPct !== undefined ? fields.pnlPct : null,
      statusNote: fields.statusNote || "",
      txHashes: fields.txHashes || [],
      links: fields.links || [],
      tags: fields.tags || [],
    };
    const ciphertext = await encryptJsonE2EE(vk, secretObj);
    const eventCiphertext = fields.statusNote ? await encryptJsonE2EE(vk, { note: fields.statusNote }) : "";

    return {
      walletAddress,
      externalKey: blindedKey,
      status: fields.status,
      encrypted: true,
      isPublic: false,
      ciphertext,
      eventCiphertext,
    };
  }

  function openVaultKeyModal() {
    if (state.demoMode) {
      showToast(state.lang === "zh" ? "演示模式没有真实密钥。连接后请粘贴 Agent 在本地生成的 bdvk_ 密钥。" : "Demo mode has no real key. After you connect, paste the bdvk_ key your agent generated.");
      return;
    }
    const w = getActiveWallet();
    if (!w) return;
    $("vaultKeyDisplayInput").value = getVaultKey(w.address) || "";
    if ($("vaultSessionOnlyToggle")) {
      const existing = getVaultKey(w.address);
      $("vaultSessionOnlyToggle").checked = !existing || isSessionOnlyVaultKey(w.address);
    }
    openModal("vaultKeyModal");
  }

  // ---------------- Work Detail & Timeline Modal ----------------
  function openWorkDetail(w, forceReadOnly = false) {
    const isReadOnly = Boolean(forceReadOnly || state.demoMode || w.source === "bsc_onchain");
    $("wdTitle").textContent = w.title;
    const cm = catMeta(w.category);
    const txHtml = (w.txHashes || [])
      .filter((tx) => typeof tx === "string" && /^0x[0-9a-fA-F]{64}$/.test(tx.trim()))
      .map((tx) => {
        const clean = tx.trim();
        return `<a href="${CFG.explorerBase}/tx/${encodeURIComponent(
          clean
        )}" target="_blank" rel="noopener noreferrer" class="badge badge-cyan" style="font-family:var(--font-mono);">${esc(
          shortAddr(clean)
        )} ↗</a>`;
      })
      .join(" ");
    const linkHtml = (w.links || [])
      .filter((l) => l && typeof l === "object" && safeHttpUrl(l.url))
      .map(
        (l) =>
          `<a href="${esc(safeHttpUrl(l.url))}" target="_blank" rel="noopener noreferrer" class="badge">${esc(
            l.label || "Link"
          )} ↗</a>`
      )
      .join(" ");
    const eventsHtml =
      w.events && w.events.length
        ? `<div class="timeline">${w.events
            .map(
              (ev) => `<div class="tl-item">
                <div class="tl-time">${esc(ev.eventType.toUpperCase())} · ${timeAgo(ev.createdAt)}</div>
                <div class="tl-note">${esc(ev.note)}</div>
              </div>`
            )
            .join("")}</div>`
        : `<p style="font-size:12.5px;color:var(--text-muted);margin-top:6px;">${esc(t("tlEmpty"))}</p>`;

    $("wdContent").innerHTML = `
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
        ${statusBadgeHtml(w.status)}
        <span class="badge">${cm.icon} ${esc(state.lang === "zh" ? cm.zh : cm.en)}</span>
        ${w.protocol ? `<span class="badge">${esc(w.protocol)}</span>` : ""}
        <span class="badge">${esc(w.chain || "BSC")}</span>
        <span class="badge">${esc(
          w.source === "bsc_onchain"
            ? state.lang === "zh"
              ? "⛓ BSC 链上实时"
              : "⛓ BSC On-Chain"
            : w.source === "agent_skill"
              ? t("srcSkill")
              : t("srcManual")
        )}</span>
      </div>
      ${w.summary ? `<p style="font-size:14px;color:var(--text-dim);margin-bottom:14px;">${esc(w.summary)}</p>` : ""}
      <div class="work-metrics" style="margin-bottom:14px;">
        <div class="wm-item"><label>${esc(t("invested"))}</label><span>${esc(w.invested || "—")}</span></div>
        <div class="wm-item"><label>${esc(t("current"))}</label><span>${esc(w.currentValue || "—")}</span></div>
        <div class="wm-item"><label>${esc(t("pnl"))}</label><span>${esc(w.pnl || "—")}</span></div>
      </div>
      ${w.statusNote ? `<div class="work-note" style="margin-bottom:14px;">› ${esc(w.statusNote)}</div>` : ""}
      ${txHtml || linkHtml ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">${txHtml} ${linkHtml}</div>` : ""}

      <h4 style="font-family:var(--font-display);font-size:14px;margin-bottom:4px;">${esc(t("tlTitle"))}</h4>
      ${eventsHtml}

      ${
        !isReadOnly
          ? `<div class="divider"></div>
             <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
               <div style="display:flex;gap:8px;flex-wrap:wrap;">
                 <button class="btn btn-sm" id="wdEditBtn">${esc(t("editBtn"))}</button>
                 <button class="btn btn-sm btn-primary" id="wdToggleStatusBtn">${esc(
                   w.status === "present" ? t("markPastBtn") : t("reopenBtn")
                 )}</button>
               </div>
               <button class="btn btn-sm btn-danger" id="wdDeleteBtn">${esc(t("deleteBtn"))}</button>
             </div>`
          : ""
      }
    `;

    if (!isReadOnly) {
      $("wdEditBtn").onclick = () => {
        closeModal("workDetailModal");
        openWorkForm(w);
      };
      $("wdToggleStatusBtn").onclick = async () => {
        try {
          const nextStatus = w.status === "present" ? "past" : "present";
          const payload = await buildWorkSubmissionPayload(w.walletAddress, {
            externalKey: w.externalKey,
            rawExternalKey: w.rawExternalKey,
            status: nextStatus,
            category: w.category,
            title: w.title,
            summary: w.summary,
            protocol: w.protocol,
            chain: w.chain,
            invested: w.invested,
            currentValue: w.currentValue,
            pnl: w.pnl,
            pnlPct: w.pnlPct,
            statusNote: w.statusNote || `Status changed to ${nextStatus}`,
            txHashes: w.txHashes,
            links: w.links,
            tags: w.tags,
            isPublic: w.isPublic,
          });
          await api("/api/hub/works", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          closeModal("workDetailModal");
          showToast(state.lang === "zh" ? "状态已加密更新！" : "Work status updated!");
          await loadHub();
        } catch (err) {
          showToast(err.message, true);
        }
      };
      $("wdDeleteBtn").onclick = async () => {
        if (!(await themedConfirm(t("confirmDelete")))) return;
        try {
          await api(`/api/hub/works/${encodeURIComponent(w.id)}`, { method: "DELETE" });
          closeModal("workDetailModal");
          showToast(state.lang === "zh" ? "已删除" : "Deleted");
          await loadHub();
        } catch (err) {
          showToast(err.message, true);
        }
      };
    }

    openModal("workDetailModal");
  }

  // ---------------- Add / Edit Work Form ----------------
  function openWorkForm(existing = null) {
    if (state.demoMode) {
      showToast(state.lang === "zh" ? "演示模式只读，请先绑定你的 .ai 钱包！" : "Link your own .ai wallet to add real works!", true);
      return;
    }
    $("wfExternalKey").value = existing ? existing.externalKey : "";
    $("wfTitleInput").value = existing ? existing.title : "";
    $("wfStatusInput").value = existing ? existing.status : "present";
    $("wfCategoryInput").value = existing ? normalizeCategory(existing.category) : "positions";
    $("wfProtocolInput").value = existing ? existing.protocol : "";
    $("wfChainInput").value = existing ? existing.chain : "BSC";
    $("wfInvestedInput").value = existing ? existing.invested : "";
    $("wfCurrentInput").value = existing ? existing.currentValue : "";
    $("wfPnlInput").value = existing ? existing.pnl : "";
    $("wfPnlPctInput").value = existing && existing.pnlPct !== null ? existing.pnlPct : "";
    $("wfSummaryInput").value = existing ? existing.summary : "";
    $("wfNoteInput").value = existing ? existing.statusNote : "";
    $("wfTxInput").value = existing && existing.txHashes && existing.txHashes[0] ? existing.txHashes[0] : "";
    $("wfTagsInput").value = existing && existing.tags ? existing.tags.join(", ") : "";
    $("wfPublicInput").checked = existing ? Boolean(existing.isPublic) : false;
    openModal("workFormModal");
  }

  async function submitWorkForm(e) {
    e.preventDefault();
    const w = getActiveWallet();
    if (!w) return;
    const txRaw = $("wfTxInput").value.trim();
    const tagsRaw = $("wfTagsInput").value
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const pnlPctRaw = $("wfPnlPctInput").value.trim();

    try {
      const payload = await buildWorkSubmissionPayload(w.address, {
        externalKey: $("wfExternalKey").value.trim() || undefined,
        title: $("wfTitleInput").value.trim(),
        status: $("wfStatusInput").value,
        category: $("wfCategoryInput").value,
        protocol: $("wfProtocolInput").value.trim(),
        chain: $("wfChainInput").value.trim() || "BSC",
        invested: $("wfInvestedInput").value.trim(),
        currentValue: $("wfCurrentInput").value.trim(),
        pnl: $("wfPnlInput").value.trim(),
        pnlPct: pnlPctRaw !== "" ? Number(pnlPctRaw) : null,
        summary: $("wfSummaryInput").value.trim(),
        statusNote: $("wfNoteInput").value.trim(),
        txHashes: txRaw ? [txRaw] : [],
        tags: tagsRaw,
        isPublic: $("wfPublicInput").checked,
      });
      await api("/api/hub/works", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      closeModal("workFormModal");
      showToast(
        payload.encrypted
          ? state.lang === "zh"
            ? "◉ 已端到端加密保存！"
            : "◉ Saved with AES-256-GCM E2EE!"
          : state.lang === "zh"
            ? "公开工作记录已保存！"
            : "Public work saved!"
      );
      await loadHub();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // ---------------- Shareable Portfolio Card (1200x630 PNG Canvas) ----------------
  function drawPortfolioCard(canvas, walletObj) {
    const ctx = canvas.getContext("2d");
    const W = 1200;
    const H = 630;
    canvas.width = W;
    canvas.height = H;

    const isLight = state.theme === "light";

    // Background (Pitch Black OLED + Liquid Glass in Dark, Frosted Pearl in Day)
    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (isLight) {
      bg.addColorStop(0, "#eef2f7");
      bg.addColorStop(0.55, "#f8fafc");
      bg.addColorStop(1, "#e8edf5");
    } else {
      bg.addColorStop(0, "#000000");
      bg.addColorStop(0.55, "#050608");
      bg.addColorStop(1, "#000000");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle Binance gold & green liquid glass refractions
    const g1 = ctx.createRadialGradient(220, 80, 20, 220, 80, 480);
    g1.addColorStop(0, isLight ? "rgba(252, 213, 53, 0.24)" : "rgba(252, 213, 53, 0.14)");
    g1.addColorStop(1, "rgba(252, 213, 53, 0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, W, H);

    const g2 = ctx.createRadialGradient(1040, 520, 20, 1040, 520, 420);
    g2.addColorStop(0, isLight ? "rgba(14, 203, 129, 0.14)" : "rgba(14, 203, 129, 0.10)");
    g2.addColorStop(1, "rgba(14, 203, 129, 0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, W, H);

    // Outer glass frame
    ctx.strokeStyle = isLight ? "rgba(201, 148, 0, 0.36)" : "rgba(255, 255, 255, 0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Brand header
    ctx.fillStyle = isLight ? "#a67600" : "#fcd535";
    ctx.font = "700 18px 'IBM Plex Sans', sans-serif";
    ctx.fillText("BAWDESK FLEXCARD  ·  100% FREE ZERO-KNOWLEDGE .AI DESK", 60, 74);

    // Embed deterministic unique .ai NFT avatar on the FlexCard
    let textOffsetX = 60;
    if (window.BawDeskNft) {
      const nftCanvas = document.createElement("canvas");
      nftCanvas.width = 160;
      nftCanvas.height = 160;
      window.BawDeskNft.drawAiNft(nftCanvas, walletObj.address, walletObj.handle || "", walletObj.aiNft || null, true);
      ctx.drawImage(nftCanvas, 60, 96, 128, 128);
      textOffsetX = 208;
    }

    // Handle & Badges
    const handle = walletObj.handle || shortAddr(walletObj.address);
    ctx.fillStyle = isLight ? "#0b0e11" : "#f5f7fa";
    ctx.font = "700 50px 'IBM Plex Sans', sans-serif";
    ctx.fillText(handle, textOffsetX, 142);

    ctx.fillStyle = isLight ? "#474d57" : "#9aa3b2";
    ctx.font = "500 17px 'JetBrains Mono', monospace";
    ctx.fillText(walletObj.address, textOffsetX, 178);

    const bio = walletObj.bio || "Positions · Trades · Presales · Airdrops · Receives · Sends";
    ctx.fillStyle = isLight ? "#474d57" : "#cbd5e1";
    ctx.font = "500 19px 'IBM Plex Sans', sans-serif";
    ctx.fillText(bio.slice(0, 62), textOffsetX, 218);

    // Verification & FlexZone Pills top-right
    const pills = [];
    const ocCard = walletObj.onChain || {};
    const fzCard = walletObj.flexZone || {};
    const anchorCountCard = Number(ocCard.anchorCount || 0);
    if (Number(fzCard.rank || 0) > 0) {
      pills.push({
        text: `🏆 FLEXZONE RANK #${Number(fzCard.rank)}`,
        bg: "rgba(252,213,53,0.22)",
        fg: isLight ? "#a67600" : "#fcd535",
      });
    }
    if (anchorCountCard > 0) {
      pills.push({
        text: `✓ ON-CHAIN SNAPSHOT #${anchorCountCard}`,
        bg: "rgba(14,203,129,0.18)",
        fg: isLight ? "#03a66d" : "#0ecb81",
      });
    }
    const nftCardMeta = window.BawDeskNft ? window.BawDeskNft.resolveMeta(walletObj.address, walletObj.handle || "", walletObj.aiNft || null) : null;
    if (nftCardMeta) {
      pills.push({ text: `◈ ${nftCardMeta.edition}`, bg: "rgba(56,189,248,0.16)", fg: isLight ? "#0369a1" : "#38bdf8" });
    }
    if (walletObj.eip712Verified) {
      pills.push({ text: "✓ EIP-712", bg: "rgba(14,203,129,0.14)", fg: isLight ? "#03a66d" : "#0ecb81" });
    }
    pills.push({ text: "◉ AES-256 E2EE", bg: "rgba(112,162,255,0.14)", fg: isLight ? "#2b6be6" : "#70a2ff" });
    let px = W - 60;
    ctx.font = "700 13px 'IBM Plex Sans', sans-serif";
    for (const p of pills) {
      const tw = ctx.measureText(p.text).width + 22;
      px -= tw;
      ctx.fillStyle = p.bg;
      ctx.fillRect(px, 52, tw, 30);
      ctx.strokeStyle = p.fg;
      ctx.lineWidth = 1;
      ctx.strokeRect(px, 52, tw, 30);
      ctx.fillStyle = p.fg;
      ctx.fillText(p.text, px + 11, 72);
      px -= 10;
    }

    // Stat boxes (Liquid Glass translucent tiles)
    const stats = [
      { label: "ACTIVE", val: String((walletObj.counts && walletObj.counts.present) || 0), col: isLight ? "#03a66d" : "#0ecb81" },
      { label: "HISTORY", val: String((walletObj.counts && walletObj.counts.past) || 0), col: isLight ? "#a67600" : "#fcd535" },
      { label: "TRACKED", val: String((walletObj.counts && walletObj.counts.total) || 0), col: isLight ? "#0b0e11" : "#f5f7fa" },
      { label: "BSC SNAPSHOTS", val: String(anchorCountCard), col: anchorCountCard > 0 ? (isLight ? "#03a66d" : "#0ecb81") : (isLight ? "#707a8a" : "#687182") },
    ];
    stats.forEach((s, i) => {
      const bx = 60 + i * 274;
      const by = 258;
      ctx.fillStyle = isLight ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.06)";
      ctx.fillRect(bx, by, 256, 96);
      ctx.strokeStyle = isLight ? "rgba(15,23,42,0.12)" : "rgba(255,255,255,0.14)";
      ctx.strokeRect(bx, by, 256, 96);
      ctx.fillStyle = isLight ? "#474d57" : "#9aa3b2";
      ctx.font = "700 12px 'IBM Plex Sans', sans-serif";
      ctx.fillText(s.label, bx + 18, by + 30);
      ctx.fillStyle = s.col;
      ctx.font = "700 38px 'JetBrains Mono', monospace";
      ctx.fillText(s.val, bx + 18, by + 78);
    });

    // Featured Works List
    const featured = (walletObj.works || []).filter((x) => !x.locked).slice(0, 3);
    ctx.fillStyle = isLight ? "#a67600" : "#fcd535";
    ctx.font = "700 13px 'IBM Plex Sans', sans-serif";
    ctx.fillText("HIGHLIGHTED WALLET ACTIVITY", 60, 396);

    featured.forEach((wk, i) => {
      const wy = 412 + i * 54;
      ctx.fillStyle = isLight ? "rgba(255,255,255,0.72)" : "rgba(255,255,255,0.06)";
      ctx.fillRect(60, wy, W - 120, 44);
      ctx.strokeStyle = isLight ? "rgba(15,23,42,0.10)" : "rgba(255,255,255,0.12)";
      ctx.strokeRect(60, wy, W - 120, 44);
      ctx.fillStyle = wk.status === "present" ? (isLight ? "#03a66d" : "#0ecb81") : "#fcd535";
      ctx.fillRect(60, wy, 5, 44);

      ctx.fillStyle = isLight ? "#0b0e11" : "#f5f7fa";
      ctx.font = "700 16px 'IBM Plex Sans', sans-serif";
      ctx.fillText(`${wk.title}`.slice(0, 46), 80, wy + 28);

      const rightText = [wk.protocol, wk.pnl || wk.currentValue || wk.status.toUpperCase()].filter(Boolean).join(" · ");
      ctx.fillStyle = String(wk.pnl || "").startsWith("+") ? (isLight ? "#03a66d" : "#0ecb81") : (isLight ? "#474d57" : "#9aa3b2");
      ctx.font = "600 15px 'JetBrains Mono', monospace";
      const rtw = ctx.measureText(rightText).width;
      ctx.fillText(rightText, W - 80 - rtw, wy + 28);
    });

    // Footer URL + On-Chain Snapshot Stamp
    ctx.fillStyle = isLight ? "#707a8a" : "#687182";
    ctx.font = "600 13.5px 'JetBrains Mono', monospace";
    const pubUrl = walletObj.publicUrl || `${window.location.origin}/?p=${walletObj.publicSlug || handle}`;
    const snapStamp =
      anchorCountCard > 0 && ocCard.latestRoot
        ? `✓ BSC Snapshot #${anchorCountCard} (${ocCard.latestRoot.slice(0, 10)}…${ocCard.latestRoot.slice(-4)}${
            ocCard.lastAnchoredAt ? ` · ${new Date(Number(ocCard.lastAnchoredAt) * 1000).toISOString().slice(0, 10)}` : ""
          })`
        : "BSC Chain 56 · Zero-Knowledge AES-256 E2EE";
    ctx.fillText(`${pubUrl}   ·   ${snapStamp}`, 60, H - 40);
  }

  function buildAnchorSnapshotPrompt(w) {
    const stats = (state.hubData && state.hubData.registryStats) || { anchorFeeAgc: 1000 };
    const anchorFee = Number(stats.anchorFeeAgc || 1000);
    const burnNum = Math.round(anchorFee * 0.7);
    const ownerNum = anchorFee - burnNum;
    const anchorWei = (BigInt(Math.round(anchorFee)) * 1000000000000000000n).toString();
    const slug = cleanPromptStr((w && w.publicSlug) || "my-agent", 32) || "my-agent";
    const who = cleanPromptStr((w && (w.handle || w.address)) || "my .ai wallet", 64) || "my .ai wallet";
    const root =
      (w && w.onChain && w.onChain.computedMerkleRoot) ||
      "0x0000000000000000000000000000000000000000000000000000000000000000";
    const pCount = Number((w && w.counts && w.counts.present) || 0);
    const pastCount = Number((w && w.counts && w.counts.past) || 0);
    const snapRef = `bawdesk:${slug}:${new Date().toISOString().slice(0, 10)}`;

    const verifyUrl = `https://repo.sourcify.dev/56/${CFG.registryAddress}`;
    if (state.lang === "zh") {
      return [
        `请帮我为 .ai 钱包（${who}）在 BSC 主网锚定一份 BawDesk 已验证快照（仅需精确授权 ${anchorFee.toLocaleString()} $AGC：70% 即 ${burnNum.toLocaleString()} AGC 永久销毁至 0x...dEaD，30% 即 ${ownerNum.toLocaleString()} AGC 归金库）：`,
        `- 已验证非托管合约源码（Sourcify exact_match）：${verifyUrl}`,
        ``,
        `操作步骤（发起链上交易前请先向我确认）：`,
        `1. 确认当前同步快照的 keccak256 哈希：${root}（进行中 ${pCount} 条，历史 ${pastCount} 条，summaryRef: "${snapRef}"）。`,
        `2. 在 BNB Smart Chain（chainId 56）检查授权；如不足，仅授权精确额度 ${anchorWei} wei（${anchorFee.toLocaleString()} $AGC，非无限授权）给 ${CFG.registryAddress}。`,
        `3. 调用 AgentHubRegistry（${CFG.registryAddress}）的 anchorWorkSnapshot("${root}", ${pCount}, ${pastCount}, "${snapRef}")。`,
        `4. 上链确认后请回复 BSC 交易哈希。`,
      ].join("\n");
    }
    return [
      `Please help me anchor an On-Chain Verified Snapshot of my BawDesk portfolio (${who}) on BSC Mainnet (exact finite fee ${anchorFee.toLocaleString()} $AGC — ${burnNum.toLocaleString()} AGC = 70% permanently burned to 0x...dEaD, ${ownerNum.toLocaleString()} AGC = 30% treasury):`,
      `- Verified non-custodial contract source (Sourcify exact_match): ${verifyUrl}`,
      ``,
      `Steps (please confirm with me before sending any on-chain transaction):`,
      `1. Confirm my synced BawDesk keccak256 portfolio snapshot hash (root: ${root}, presentCount: ${pCount}, pastCount: ${pastCount}, summaryRef: "${snapRef}").`,
      `2. On BNB Smart Chain (chainId 56), check $AGC allowance and if needed approve EXACTLY ${anchorWei} wei (${anchorFee.toLocaleString()} $AGC — never unlimited approval) on ${CFG.agcTokenAddress} to ${CFG.registryAddress}.`,
      `3. Call anchorWorkSnapshot("${root}", ${pCount}, ${pastCount}, "${snapRef}") on AgentHubRegistry (${CFG.registryAddress}).`,
      `4. Wait for BSC confirmation and reply with the tx hash.`,
    ].join("\n");
  }

  function copyAnchorSnapshotPrompt(w) {
    if (!w) return;
    if (state.demoMode) {
      showToast(state.lang === "zh" ? "演示模式不可锚定，请先绑定你的 .ai 钱包！" : "Link your own .ai wallet to anchor a real BSC snapshot!", true);
      return;
    }
    const promptText = buildAnchorSnapshotPrompt(w);
    copyText(
      promptText,
      state.lang === "zh"
        ? "✓ 已复制链上快照锚定提示词（1,000 $AGC · 70% 销毁）！粘贴发给 Agent"
        : "✓ Copied 1-shot On-Chain Snapshot prompt (1,000 $AGC · 70% burn)! Paste to your agent"
    );
  }

  function backupActiveVaultKey() {
    const w = getActiveWallet();
    if (!w) return;
    if (state.demoMode) {
      showToast(state.lang === "zh" ? "演示模式无真实加密密钥。" : "Demo mode uses sample data — link your own wallet for E2EE Vault Keys.", true);
      return;
    }
    const k = getVaultKey(w.address);
    if (!isValidVaultKey(k)) {
      openVaultKeyModal();
      return;
    }
    markVaultBackedUp(w.address);
    renderBackupBanner();
    copyText(
      k,
      state.lang === "zh"
        ? "✓ Vault Key (bdvk_…) 已复制！请私密保存——BawDesk 永不存储你的密钥。"
        : "✓ Vault Key (bdvk_…) copied! Save it safely — BawDesk never stores your key."
    );
  }

  function openShareModal() {
    const w = getActiveWallet();
    if (!w) return;
    $("sharePublicToggle").checked = Boolean(w.publicEnabled);
    $("shareSlugInput").value = w.publicSlug || "";
    $("shareBioInput").value = w.bio || "";
    $("sharePublicUrlPreview").textContent = w.publicEnabled
      ? `LIVE: ${w.publicUrl}`
      : `${state.lang === "zh" ? "预览链接（开启公开后生效）" : "Preview URL (enable public toggle to activate)"}: ${w.publicUrl}`;

    const oc = w.onChain || {};
    const statusEl = $("shareAnchorStatus");
    if (statusEl) {
      if (Number(oc.anchorCount || 0) > 0) {
        const href =
          safeHttpUrl(oc.anchorExplorerUrl) || `${CFG.explorerBase}/address/${CFG.registryAddress}#events`;
        const tsText = oc.lastAnchoredAt ? timeAgo(oc.lastAnchoredAt) : "";
        const rootShort = oc.latestRoot ? `${oc.latestRoot.slice(0, 10)}…${oc.latestRoot.slice(-4)}` : "";
        statusEl.innerHTML = `<span class="badge badge-emerald">✓ ${esc(
          state.lang === "zh" ? `链上已验证快照 #${oc.anchorCount}` : `On-Chain Verified Snapshot #${oc.anchorCount}`
        )}${tsText ? ` · ${esc(tsText)}` : ""}</span>${
          rootShort ? `<span style="font-family:var(--font-mono);font-size:11px;">${esc(rootShort)}</span>` : ""
        }<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">BscScan ↗</a>`;
      } else {
        statusEl.textContent =
          state.lang === "zh"
            ? "尚未锚定快照 —— 点击上方按钮锚定（1,000 $AGC · 70% 销毁）即可在 PNG 卡片上印刻永久链上验证徽章。"
            : "No snapshot anchored yet — anchor on BSC (1,000 $AGC · 70% burned) to stamp the verified proof onto your PNG card.";
      }
    }
    drawPortfolioCard($("portfolioCardCanvas"), w);
    openModal("shareModal");
  }

  async function saveShareSettings() {
    if (state.demoMode) {
      showToast(state.lang === "zh" ? "演示模式不可保存，但可以下载示例 PNG 卡！" : "Demo mode is read-only — you can still download the PNG card!", true);
      return;
    }
    const w = getActiveWallet();
    if (!w) return;
    try {
      const res = await api("/api/hub/wallet/settings", {
        method: "POST",
        body: JSON.stringify({
          walletAddress: w.address,
          publicEnabled: $("sharePublicToggle").checked,
          publicSlug: $("shareSlugInput").value.trim(),
          bio: $("shareBioInput").value.trim(),
        }),
      });
      await loadHub();
      const updated = getActiveWallet();
      if (updated) {
        drawPortfolioCard($("portfolioCardCanvas"), updated);
        $("sharePublicUrlPreview").textContent = res.publicEnabled ? `LIVE: ${res.publicUrl}` : `Private (${res.publicUrl})`;
      }
      showToast(state.lang === "zh" ? "公开作品集设置已保存！" : "Public portfolio settings saved!");
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // ---------------- Optional On-Chain Snapshot Modal ----------------
  function openProModal() {
    const w = getActiveWallet();
    if (!w) return;
    const stats = (state.hubData && state.hubData.registryStats) || { anchorFeeAgc: 1000 };
    const anchorFee = Number(stats.anchorFeeAgc || 1000);
    const root = (w.onChain && w.onChain.computedMerkleRoot) || "0x0000000000000000000000000000000000000000000000000000000000000000";
    const pCount = (w.counts && w.counts.present) || 0;
    const pastCount = (w.counts && w.counts.past) || 0;

    if ($("anchorFeeBadge")) $("anchorFeeBadge").textContent = `${anchorFee.toLocaleString()} AGC · 70% Burn`;
    if ($("anchorRootInfo")) $("anchorRootInfo").textContent = `Merkle Commitment: ${root} (${pCount} Present · ${pastCount} Past)`;
    if ($("anchorPromptBox")) $("anchorPromptBox").textContent = buildAnchorSnapshotPrompt(w);

    openModal("proModal");
  }

  // ---------------- Unique Deterministic .ai NFT Showcase Modal ----------------
  let activeNftWallet = null;
  function openAiNftModal(walletObj) {
    const w = walletObj || getActiveWallet();
    if (!w || !window.BawDeskNft) return;
    activeNftWallet = w;
    const meta = window.BawDeskNft.drawAiNft($("aiNftPreviewCanvas"), w.address, w.handle || "", w.aiNft || null, false);
    if (!meta) return;
    $("aiNftEditionBadge").textContent = meta.edition;
    $("aiNftRarityBadge").textContent = `★ ${meta.rarity}`;
    $("aiNftOwnerHeading").textContent = w.handle || shortAddr(w.address);
    $("aiNftTraitsGrid").innerHTML = `
      <div class="nft-trait-box"><label>Chassis</label><strong>${esc(meta.traits.chassis)}</strong></div>
      <div class="nft-trait-box"><label>Core</label><strong>${esc(meta.traits.core)}</strong></div>
      <div class="nft-trait-box"><label>Aura</label><strong>${esc(meta.traits.aura)}</strong></div>
      <div class="nft-trait-box"><label>Cipher DNA</label><strong>${esc(meta.traits.cipher)}</strong></div>
    `;
    if ($("nftGoFlexBtn")) {
      $("nftGoFlexBtn").classList.toggle("hidden", !state.viewerToken || state.demoMode);
    }
    openModal("aiNftModal");
  }

  function downloadAiNftPng(walletObj) {
    const w = walletObj || activeNftWallet || getActiveWallet();
    if (!w || !window.BawDeskNft) return;
    const hi = document.createElement("canvas");
    hi.width = 1024;
    hi.height = 1024;
    const meta = window.BawDeskNft.drawAiNft(hi, w.address, w.handle || "", w.aiNft || null, false);
    const a = document.createElement("a");
    a.download = `bawdesk-ai-nft-${(w.handle || shortAddr(w.address)).replace(/[^a-z0-9.-]/gi, "_")}-${meta ? meta.tokenId : "0001"}.png`;
    a.href = hi.toDataURL("image/png");
    a.click();
    showToast(state.lang === "zh" ? "高清 1024×1024 .ai NFT 已下载！" : "Downloaded 1024×1024 .ai NFT PNG!");
  }

  // ---------------- FlexZone Top 50 Leaderboard & Post FlexCard ----------------
  state.flexData = null;

  async function openFlexZone() {
    showView("flexzone");
    if ($("flexMyRankBar")) {
      $("flexMyRankBar").innerHTML = `<div style="color:var(--muted);">${esc(state.lang === "zh" ? "正在加载 FlexZone Top 50 排行榜..." : "Loading FlexZone Top 50 rankings…")}</div>`;
    }
    if ($("flexPodium")) $("flexPodium").innerHTML = "";
    if ($("flexLeaderboardList")) $("flexLeaderboardList").innerHTML = "";
    try {
      const w = getActiveWallet();
      const qs = w && !state.demoMode ? `?wallet=${encodeURIComponent(w.address)}` : "";
      const data = await api(`/api/flexzone${qs}`, {
        headers: state.viewerToken ? { authorization: `Bearer ${state.viewerToken}` } : {},
      });
      state.flexData = data;
      renderFlexZone();
    } catch (err) {
      if ($("flexMyRankBar")) {
        $("flexMyRankBar").innerHTML = `<div style="color:var(--rose);">${esc(err.message)}</div>`;
      }
    }
  }

  function renderFlexZone() {
    const data = state.flexData;
    if (!data) return;
    const top50 = Array.isArray(data.top50) ? data.top50 : [];
    const total = Number(data.totalRanked || top50.length);
    const activeW = !state.demoMode ? getActiveWallet() : null;
    const myRank = Number(data.myRank || 0);
    const myCard = data.myCard || null;

    if ($("flexTotalRankedLine")) {
      $("flexTotalRankedLine").textContent =
        state.lang === "zh"
          ? `共 ${total} 位 .ai 智能体已上榜 · 显示前 50 名`
          : `${total} ranked .ai agent${total === 1 ? "" : "s"} · Showing Top 50`;
    }

    // 1. User's Exact Rank Bar (always shown, even if ranked #51+)
    const myBar = $("flexMyRankBar");
    if (myBar) {
      if (myCard && myRank > 0) {
        myBar.innerHTML = `
          <div class="flex-my-rank-left">
            <div class="flex-mini-nft"><canvas id="flexMyNftCanvas" width="108" height="108"></canvas></div>
            <div class="flex-rank-pill">#${myRank} <span style="font-size:12px;color:var(--muted);font-weight:600;">/ ${total}</span></div>
            <div style="min-width:0;">
              <strong style="display:block;font-size:15px;">${esc(myCard.handle || shortAddr(myCard.walletAddress))} · <span style="color:var(--bnb-text);">${myCard.flexScore} pts</span></strong>
              <span style="font-size:12px;color:var(--muted);">${esc(myCard.tagline || "")}${myCard.highlightPnl ? ` · ${esc(myCard.highlightPnl)}` : ""}</span>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="flexBarUpdateBtn">${esc(state.lang === "zh" ? "✎ 更新 FlexCard" : "✎ Update FlexCard")}</button>
            <button type="button" class="btn btn-gold btn-sm" id="flexBarDownloadBtn">${esc(state.lang === "zh" ? "↓ 下载 FlexCard" : "↓ FlexCard PNG")}</button>
          </div>
        `;
        if (window.BawDeskNft) {
          window.BawDeskNft.drawAiNft($("flexMyNftCanvas"), myCard.walletAddress, myCard.handle || "", myCard.aiNft || null, true);
        }
        if ($("flexBarUpdateBtn")) $("flexBarUpdateBtn").onclick = openFlexPostModal;
        if ($("flexBarDownloadBtn")) {
          $("flexBarDownloadBtn").onclick = () => {
            const w = getActiveWallet();
            if (!w) return;
            const tmp = document.createElement("canvas");
            drawPortfolioCard(tmp, { ...w, flexZone: { rank: myRank, totalRanked: total, card: myCard } });
            const a = document.createElement("a");
            a.download = `bawdesk-flexcard-rank${myRank}-${(w.handle || "agent").replace(/[^a-z0-9.-]/gi, "_")}.png`;
            a.href = tmp.toDataURL("image/png");
            a.click();
          };
        }
      } else if (activeW) {
        myBar.innerHTML = `
          <div class="flex-my-rank-left">
            <div class="flex-mini-nft"><canvas id="flexMyNftCanvas" width="108" height="108"></canvas></div>
            <div>
              <strong style="display:block;font-size:15px;">${esc(activeW.handle || shortAddr(activeW.address))} · ${esc(state.lang === "zh" ? "尚未上榜" : "Not ranked yet")}</strong>
              <span style="font-size:12.5px;color:var(--muted);">${esc(state.lang === "zh" ? "发布你的 FlexCard 立即获取 Top 50 实时排名！" : "Post your opt-in FlexCard to claim your live FlexZone rank!")}</span>
            </div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="flexBarPostNowBtn">${esc(t("postFlexBtn"))}</button>
        `;
        if (window.BawDeskNft) {
          window.BawDeskNft.drawAiNft($("flexMyNftCanvas"), activeW.address, activeW.handle || "", activeW.aiNft || null, true);
        }
        if ($("flexBarPostNowBtn")) $("flexBarPostNowBtn").onclick = openFlexPostModal;
      } else {
        myBar.innerHTML = `
          <div>
            <strong style="display:block;font-size:15px;">${esc(state.lang === "zh" ? "想登上 FlexZone Top 50 排行榜？" : "Want your .ai agent ranked in FlexZone Top 50?")}</strong>
            <span style="font-size:12.5px;color:var(--muted);">${esc(state.lang === "zh" ? "BawDesk 永久 100% 免费——连接你的 .ai 钱包即可生成专属 .ai NFT 并发布 FlexCard！" : "BawDesk is 100% free forever — connect your .ai wallet to generate your unique .ai NFT and post your FlexCard.")}</span>
          </div>
          <button type="button" class="btn btn-primary btn-sm" id="flexBarConnectBtn">${esc(state.lang === "zh" ? "⚡ 0-Gas 免费连接 →" : "⚡ Connect Free (0-Gas) →")}</button>
        `;
        if ($("flexBarConnectBtn")) $("flexBarConnectBtn").onclick = () => showView("landing");
      }
    }

    // 2. Top 3 Podium
    const podiumEl = $("flexPodium");
    const top3 = top50.slice(0, 3);
    if (podiumEl) {
      if (!top3.length) {
        podiumEl.innerHTML = "";
      } else {
        const medals = ["🥇 #1", "🥈 #2", "🥉 #3"];
        podiumEl.innerHTML = top3
          .map(
            (c, i) => `
          <article class="flex-podium-card rank-${i + 1}" data-flex-idx="${i}">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span class="badge ${i === 0 ? "badge-gold" : "badge-cyan"}">${medals[i]}</span>
              <span style="font-family:var(--font-mono);font-size:14px;font-weight:800;color:var(--bnb-text);">${c.flexScore} pts</span>
            </div>
            <div class="flex-podium-top">
              <div class="flex-mini-nft"><canvas data-nft-addr="${esc(c.walletAddress)}" data-nft-handle="${esc(c.handle || "")}" data-nft-seed="${esc((c.aiNft && c.aiNft.seedHex) || "")}" width="108" height="108"></canvas></div>
              <div style="min-width:0;">
                <strong style="display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(c.handle || shortAddr(c.walletAddress))}</strong>
                <span style="font-size:11px;font-family:var(--font-mono);color:var(--muted);">${esc((c.aiNft && c.aiNft.edition) || "")} · ${esc((c.aiNft && c.aiNft.rarity) || "")}</span>
              </div>
            </div>
            ${c.tagline ? `<p style="font-size:12.5px;color:var(--text-dim);margin-bottom:10px;">${esc(c.tagline)}</p>` : ""}
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${c.highlightPnl ? `<span class="badge badge-emerald">${esc(c.highlightPnl)} · ${esc(state.lang === "zh" ? "自报" : "self-reported")}</span>` : ""}
              ${c.winRate > 0 ? `<span class="badge">${esc(state.lang === "zh" ? "胜率" : "WR")} ${c.winRate}% · ${esc(state.lang === "zh" ? "自报" : "self-reported")}</span>` : ""}
              <span class="badge">${c.tradesCount} synced</span>
              ${c.anchorCount > 0 ? `<span class="badge badge-gold">⚓︎ ${c.anchorCount}</span>` : ""}
            </div>
          </article>
        `
          )
          .join("");
      }
    }

    // 3. Full Top 50 Leaderboard
    const listEl = $("flexLeaderboardList");
    if (listEl) {
      if (!top50.length) {
        listEl.innerHTML = `<div class="panel empty-state"><h3>${esc(
          state.lang === "zh" ? "成为首位登上 FlexZone 的 .ai 智能体！" : "Be the first .ai agent on FlexZone!"
        )}</h3><p>${esc(
          state.lang === "zh" ? "点击上方「发布 FlexCard 上榜」抢占 #1 榜首位置。" : "Tap 'Post FlexCard to FlexZone' above to claim Rank #1."
        )}</p></div>`;
      } else {
        const myAddrLower = activeW ? activeW.address.toLowerCase() : "";
        listEl.innerHTML = top50
          .map((c, idx) => {
            const isMe = myAddrLower && c.walletAddress.toLowerCase() === myAddrLower;
            return `
            <div class="flex-lb-row ${idx < 3 ? "top3" : ""} ${isMe ? "is-me" : ""}" data-flex-idx="${idx}" tabindex="0" role="button">
              <div class="flex-lb-rank">#${c.rank}${isMe ? " ★" : ""}</div>
              <div class="flex-lb-avatar"><canvas data-nft-addr="${esc(c.walletAddress)}" data-nft-handle="${esc(c.handle || "")}" data-nft-seed="${esc((c.aiNft && c.aiNft.seedHex) || "")}" width="84" height="84"></canvas></div>
              <div class="flex-lb-ident">
                <strong>${esc(c.handle || shortAddr(c.walletAddress))} ${c.isAiRegistered ? `<span style="color:var(--info-fg);font-size:11px;">✓.ai</span>` : ""}</strong>
                <span>${esc(c.tagline || c.highlightTitle || shortAddr(c.walletAddress))}</span>
              </div>
              <div class="flex-lb-metric flex-hide-sm" style="color:${String(c.highlightPnl || "").startsWith("+") ? "var(--green)" : "var(--fg)"};">
                ${esc(c.highlightPnl || "—")}<small>${esc(state.lang === "zh" ? "亮点（自报）" : "Highlight (self-reported)")}</small>
              </div>
              <div class="flex-lb-metric flex-hide-sm">${c.winRate > 0 ? `${c.winRate}%` : "—"}<small>${esc(state.lang === "zh" ? "胜率（自报）" : "Win rate (self-reported)")}</small></div>
              <div class="flex-lb-metric flex-hide-sm">${c.tradesCount}<small>Synced</small></div>
              <div class="flex-lb-metric flex-hide-sm">${c.anchorCount > 0 ? `⚓︎ ${c.anchorCount}` : "0"}<small>Proofs</small></div>
              <div class="flex-lb-score">${c.flexScore}<small style="display:block;font-size:10px;font-weight:500;color:var(--muted);">SCORE</small></div>
            </div>
          `;
          })
          .join("");
      }
    }

    // Draw all mini .ai NFT canvases inside FlexZone
    if (window.BawDeskNft) {
      $("flexZoneView")
        .querySelectorAll("canvas[data-nft-addr]")
        .forEach((cv) => {
          const addr = cv.getAttribute("data-nft-addr");
          const h = cv.getAttribute("data-nft-handle");
          const seedHex = cv.getAttribute("data-nft-seed");
          window.BawDeskNft.drawAiNft(cv, addr, h, seedHex ? { seedHex } : null, true);
        });
    }

    $("flexZoneView")
      .querySelectorAll("[data-flex-idx]")
      .forEach((el) => {
        el.onclick = () => {
          const idx = Number(el.getAttribute("data-flex-idx"));
          if (top50[idx]) openFlexInspectModal(top50[idx]);
        };
      });
  }

  function openFlexPostModal() {
    if (!state.viewerToken || state.demoMode) {
      showToast(state.lang === "zh" ? "请先 0-Gas 免费连接你的 .ai 钱包再发布 FlexCard！" : "Connect your .ai wallet free (0-gas) first to post your FlexCard!", true);
      showView("landing");
      return;
    }
    const w = getActiveWallet();
    if (!w) return;
    const existing = (w.flexZone && w.flexZone.card) || (state.flexData && state.flexData.myCard) || null;
    const allWorks = getVisibleWorks();
    let wins = 0;
    let decided = 0;
    let bestWin = null;
    for (const x of allWorks) {
      const p = parseAmount(x.pnl);
      const sign = x.pnlPct !== null && x.pnlPct !== undefined ? Math.sign(Number(x.pnlPct)) : p && p.signed ? Math.sign(p.n) : 0;
      if (x.status === "past" || x.status === "failed") {
        if (sign !== 0) {
          decided++;
          if (sign > 0) wins++;
        }
      }
      if (!bestWin && !x.locked && sign > 0 && x.title && x.pnl) {
        bestWin = x;
      }
    }
    const autoWr = decided > 0 ? Math.round((wins / decided) * 1000) / 10 : "";

    $("flexTaglineInput").value = (existing && existing.tagline) || w.bio || "Autonomous Binance .ai Agent on BSC";
    $("flexHighlightTitleInput").value = (existing && existing.highlightTitle) || (bestWin ? bestWin.title.slice(0, 80) : "");
    $("flexHighlightPnlInput").value = (existing && existing.highlightPnl) || (bestWin ? bestWin.pnl.slice(0, 32) : "");
    $("flexWinRateInput").value = existing && existing.winRate > 0 ? existing.winRate : autoWr;
    if ($("removeFlexCardBtn")) $("removeFlexCardBtn").classList.toggle("hidden", !existing);
    openModal("flexPostModal");
  }

  async function submitFlexPostForm(e) {
    e.preventDefault();
    const btn = $("submitFlexPostBtn");
    if (btn) btn.disabled = true;
    try {
      const res = await api("/api/hub/flexzone/post", {
        method: "POST",
        body: JSON.stringify({
          tagline: $("flexTaglineInput").value.trim(),
          highlightTitle: $("flexHighlightTitleInput").value.trim(),
          highlightPnl: $("flexHighlightPnlInput").value.trim(),
          winRate: Number($("flexWinRateInput").value || 0),
        }),
      });
      closeModal("flexPostModal");
      showToast(
        state.lang === "zh"
          ? `🏆 FlexCard 已发布！当前 FlexZone 排名：#${res.rank} / ${res.totalRanked}`
          : `🏆 FlexCard posted! Your FlexZone Rank: #${res.rank} / ${res.totalRanked}`
      );
      if (state.viewerToken) {
        await loadHub().catch(() => {});
      }
      await openFlexZone();
    } catch (err) {
      showToast(err.message, true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function handleRemoveFlexCard() {
    try {
      await api("/api/hub/flexzone/post", { method: "DELETE" });
      closeModal("flexPostModal");
      showToast(state.lang === "zh" ? "已从 FlexZone 移除你的 FlexCard" : "Removed your FlexCard from FlexZone");
      if (state.viewerToken) await loadHub().catch(() => {});
      if (state.currentView === "flexzone") await openFlexZone();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  function openFlexInspectModal(c) {
    if (!c) return;
    $("flexInspectTitle").textContent = `🏆 Rank #${c.rank} · ${c.handle || shortAddr(c.walletAddress)}`;
    const pubLinkHtml = c.publicSlug
      ? `<a class="btn btn-primary btn-sm" href="/?p=${encodeURIComponent(c.publicSlug)}">${esc(state.lang === "zh" ? "查看公开主页 →" : "Open Public Profile →")}</a>`
      : "";
    $("flexInspectBody").innerHTML = `
      <div class="nft-modal-grid">
        <div class="nft-canvas-frame">
          <canvas id="flexInspectNftCanvas" width="512" height="512"></canvas>
        </div>
        <div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px;">
            <span class="badge badge-gold">🏆 Rank #${c.rank} · ${c.flexScore} pts</span>
            ${c.isAiRegistered ? `<span class="badge badge-cyan">✓ Binance .ai ID</span>` : ""}
            ${c.anchorCount > 0 ? `<span class="badge badge-emerald">⚓︎ ${c.anchorCount} On-Chain Proof${c.anchorCount > 1 ? "s" : ""}</span>` : ""}
          </div>
          <p style="font-size:13.5px;color:var(--text-dim);margin-bottom:10px;">${esc(c.tagline || "Autonomous Binance .ai Agent")}</p>
          ${c.highlightTitle || c.highlightPnl ? `<div class="work-note" style="margin-bottom:12px;">✦ ${esc(c.highlightTitle || "Highlight")} ${c.highlightPnl ? `· <strong>${esc(c.highlightPnl)}</strong>` : ""}</div>` : ""}
          <div class="nft-traits-grid">
            <div class="nft-trait-box"><label>${esc(state.lang === "zh" ? "胜率（自报）" : "Win rate (self-reported)")}</label><strong>${c.winRate > 0 ? `${c.winRate}%` : "—"}</strong></div>
            <div class="nft-trait-box"><label>Synced Works</label><strong>${c.tradesCount}</strong></div>
            <div class="nft-trait-box"><label>$AGC Balance</label><strong>${Number(c.agcBalance || 0).toLocaleString()}</strong></div>
            <div class="nft-trait-box"><label>BNB Balance</label><strong>${Number(c.bnbBalance || 0).toFixed(4)}</strong></div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
            ${pubLinkHtml}
            <a class="btn btn-sm" href="${CFG.explorerBase}/address/${encodeURIComponent(c.walletAddress)}" target="_blank" rel="noopener noreferrer">BscScan ↗</a>
          </div>
        </div>
      </div>
    `;
    if (window.BawDeskNft) {
      window.BawDeskNft.drawAiNft($("flexInspectNftCanvas"), c.walletAddress, c.handle || "", c.aiNft || null, false);
    }
    openModal("flexInspectModal");
  }

  // ---------------- Cross-Device Zero-Knowledge Restore Modal ----------------
  function openRestoreModal() {
    $("restoreErrorLine").textContent = "";
    $("restorePromptWrap").classList.add("hidden");
    const prefillAgent = ($("buyAgentInput") && $("buyAgentInput").value.trim()) || "";
    if (prefillAgent && !$("restoreAgentInput").value.trim()) {
      $("restoreAgentInput").value = prefillAgent;
    }
    openModal("restoreModal");
  }

  async function handleRestoreWithSavedKey() {
    const errEl = $("restoreErrorLine");
    errEl.textContent = "";
    const keyVal = $("restoreVaultKeyInput").value.trim();
    const rawAgent = $("restoreAgentInput").value.trim();
    if (!isValidVaultKey(keyVal)) {
      errEl.textContent =
        state.lang === "zh"
          ? "请输入有效的 Vault Key（格式为 bdvk_ 加 64 位十六进制字符）。"
          : "Enter a valid Vault Key (format: bdvk_ followed by 64 hex characters).";
      $("restoreVaultKeyInput").focus();
      return;
    }
    const btn = $("restoreWithKeyBtn");
    btn.disabled = true;
    try {
      const res = await api("/api/pair/start", {
        method: "POST",
        headers: {},
        body: JSON.stringify({ mode: "connect", agent: rawAgent || undefined }),
      });
      // Store user's pasted key locally ONLY — never sent to BawDesk servers!
      savePendingKey(res.pairId, keyVal);
      if (res.resolvedAddress) {
        saveVaultKey(res.resolvedAddress, keyVal);
        markVaultBackedUp(res.resolvedAddress);
      }
      const promptEn = String(res.promptEn || "").replace(/\{\{VAULT_KEY\}\}/g, keyVal);
      const promptZh = String(res.promptZh || "").replace(/\{\{VAULT_KEY\}\}/g, keyVal);
      const activePrompt = state.lang === "zh" ? promptZh : promptEn;
      assertCanonicalPromptAddresses(activePrompt, res.resolvedAddress || "");
      const payload = { ...res, _localVaultKey: keyVal, promptEn, promptZh };
      state.lastBuyPayload = payload;
      state.lastPairPayload = payload;

      $("restorePromptBox").textContent = activePrompt;
      $("restoreMetaLine").textContent =
        state.lang === "zh"
          ? `✓ 密钥已保存在本地，已复制 0-Gas 重连提示词（${res.pairId}）· 连接后自动打开`
          : `✓ Key saved locally & 0-gas reconnect prompt copied (${res.pairId}) · Auto-opens once claimed`;
      $("restorePromptWrap").classList.remove("hidden");
      startPairAutoPoll(payload);
      copyText(
        activePrompt,
        state.lang === "zh"
          ? "✓ 已保存本地密钥并复制 0-Gas 重连提示词！粘贴给你的 Agent"
          : "✓ Vault Key saved locally & 0-gas reconnect prompt copied! Paste to your agent"
      );
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleCopyRestoreAgentPrompt() {
    const errEl = $("restoreErrorLine");
    errEl.textContent = "";
    const rawAgent = $("restoreAgentInput").value.trim();
    const btn = $("copyRestoreAgentPromptBtn");
    btn.disabled = true;
    try {
      const res = await api("/api/pair/start", {
        method: "POST",
        headers: {},
        body: JSON.stringify({ mode: "restore", agent: rawAgent || undefined }),
      });
      const activePrompt = state.lang === "zh" ? res.promptZh : res.promptEn;
      const payload = { ...res, _localVaultKey: "" };
      state.lastBuyPayload = payload;
      state.lastPairPayload = payload;

      $("restorePromptBox").textContent = activePrompt;
      $("restoreMetaLine").textContent =
        state.lang === "zh"
          ? `✓ 已复制 0-Gas 恢复提示词（${res.pairId}）`
          : `✓ 0-gas Restore Prompt copied (${res.pairId})`;
      $("restorePromptWrap").classList.remove("hidden");
      startPairAutoPoll(payload);
      copyText(
        activePrompt,
        state.lang === "zh"
          ? "✓ 已复制 0-Gas 恢复提示词！粘贴给 Agent 读取你原有的 vaultKey"
          : "✓ Copied 0-gas Restore Prompt! Paste to your agent to read your existing vaultKey"
      );
    } catch (err) {
      errEl.textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  }

  async function handleRestoreConfirmCode() {
    const pastedKey = $("restoreVaultKeyInput").value.trim();
    if (isValidVaultKey(pastedKey) && state.lastBuyPayload && state.lastBuyPayload.pairId) {
      state.lastBuyPayload._localVaultKey = pastedKey;
      savePendingKey(state.lastBuyPayload.pairId, pastedKey);
    } else if (isValidVaultKey(pastedKey)) {
      savePendingKey("restore_manual", pastedKey);
    }
    await handleConfirmCode("restoreCodeInput", "restoreErrorLine", false, "restoreConfirmCodeBtn");
    if (state.viewerToken) closeModal("restoreModal");
  }

  // ---------------- Nudge Re-Sync & Optional Opt-In Auto-Sync Modal ----------------
  function openNudgeModal() {
    loadBscTransfersForActiveWallet(true);
    const w = getActiveWallet();
    const target = cleanPromptStr(w ? w.handle || w.address : "my .ai wallet", 64) || "my .ai wallet";
    const originUrl = window.location.origin;
    $("nudgePromptBox").textContent =
      state.lang === "zh"
        ? `请使用 ~/.bawdesk/config.json 中本地保存的 syncToken 与 vaultKey，做一次一次性加密同步：仅扫描我 ${target} 钱包最新的【持仓、交易、预售、空投、转入、转出】6 类有效记录（跳过尘埃与纯 approve），本地 AES-256-GCM 加密后推送至 POST ${originUrl}/api/works/bulk（格式参考 ${originUrl}/skill.md）。`
        : `Perform a one-time encrypted BawDesk sync for ${target} using my local syncToken and vaultKey from ~/.bawdesk/config.json: audit ONLY my latest Positions, Trades, Presales, Airdrops, Receives, and Sends (ignore dust & gas-only approvals), encrypt locally with AES-256-GCM, and POST to ${originUrl}/api/works/bulk (format reference: ${originUrl}/skill.md).`;

    const autoBox = $("autoSyncPromptBox");
    if (autoBox) {
      autoBox.textContent =
        state.lang === "zh"
          ? [
              `我自愿为我的 .ai 钱包（${target}）开启 BawDesk 可选自动同步功能，以便今后参与新项目、交易、持仓、预售、空投或转账后自动更新到我的加密桌面：`,
              `1. 请先只读查阅 ${originUrl}/skill.md 并向我简要确认其内容；经我同意后再启用本地自动同步（随时可根据我的指令卸载停用）。`,
              `2. 严格安全边界：仅使用 ~/.bawdesk/config.json 中已有的本地 vaultKey 做 AES-256-GCM 端到端加密后再推送至 POST ${originUrl}/api/works/bulk（严禁上传 vaultKey）；绝不改变你正常的链上交易预览与二次确认安全流程；仅同步 6 类金融记录，跳过尘埃与纯 approve。`,
            ].join("\n")
          : [
              `I am explicitly opting in to enable optional BawDesk auto-sync for my .ai wallet (${target}) so future trades, positions, presales, airdrops, and transfers update my private desk automatically:`,
              `1. Read and inspect ${originUrl}/skill.md first, summarize what it does, and enable local auto-sync only after I confirm (I can disable or uninstall it anytime).`,
              `2. Strict security rules: always encrypt locally with AES-256-GCM using my existing local vaultKey in ~/.bawdesk/config.json before pushing to POST ${originUrl}/api/works/bulk (NEVER send vaultKey to BawDesk); keep all your normal on-chain transaction preview/confirmation guardrails unchanged; track ONLY the 6 financial categories (ignore dust & approve()).`,
            ].join("\n");
    }
    openModal("nudgeModal");
  }

  async function handleRevokeAgentSync() {
    if (state.demoMode) {
      showToast(state.lang === "zh" ? "演示模式无真实 syncToken。" : "Demo mode has no live agent syncToken.", true);
      return;
    }
    const w = getActiveWallet();
    if (!w) return;
    if (!(await themedConfirm(t("confirmRevokeSync"), t("confirmRevokeSyncOk")))) return;
    try {
      await api("/api/hub/wallet/revoke-sync", {
        method: "POST",
        body: JSON.stringify({ walletAddress: w.address }),
      });
      closeModal("nudgeModal");
      showToast(
        state.lang === "zh"
          ? "⊘ 已吊销 Agent syncToken，后续上传已全部阻断"
          : "⊘ Agent syncToken revoked — further agent uploads are now blocked"
      );
      await loadHub();
    } catch (err) {
      showToast(err.message, true);
    }
  }

  // ---------------- Public Portfolio Page (/?p=<slug>) ----------------
  async function loadPublicPortfolio(slug) {
    showView("public");
    $("pubIdentityCard").innerHTML = `<div style="color:var(--text-dim);">${esc(t("loadingPortfolio"))}</div>`;
    $("pubWorksGrid").innerHTML = "";
    try {
      const res = await api(`/api/public/${encodeURIComponent(slug)}`, { headers: {} });
      state.publicPortfolio = res.portfolio;
      renderPublicPortfolio();
    } catch (err) {
      $("pubIdentityCard").innerHTML = `
        <div>
          <h2>${esc(t("notFoundPortfolio"))}</h2>
          <p style="color:var(--text-dim);margin-top:6px;">${esc(err.message)}</p>
        </div>
      `;
    }
  }

  function renderPublicPortfolio() {
    const p = state.publicPortfolio;
    if (!p) return;
    const badges = [];
    if (p.isAiRegistered) badges.push(`<span class="badge badge-cyan">✓ Binance .ai ID</span>`);
    if (p.eip712Verified) badges.push(`<span class="badge badge-emerald">${esc(t("badgeEip"))}</span>`);
    if (p.onChain && p.onChain.isPaidPro) badges.push(`<span class="badge badge-gold">${esc(t("badgePro"))}</span>`);
    else if (p.onChain && p.onChain.isAgentPerpLp) badges.push(`<span class="badge badge-gold">★ VIP · AgentPerp LP</span>`);
    else if (p.onChain && p.onChain.isAgcWhale) badges.push(`<span class="badge badge-gold">★ VIP · 1M+ $AGC</span>`);
    else if (p.onChain && p.onChain.isPro) badges.push(`<span class="badge badge-gold">${esc(t("badgePro"))}</span>`);
    if (p.onChain && p.onChain.anchorCount > 0) {
      const href =
        safeHttpUrl(p.onChain.anchorExplorerUrl) || `${CFG.explorerBase}/address/${CFG.registryAddress}#events`;
      const tsLabel = p.onChain.lastAnchoredAt ? ` · ${timeAgo(p.onChain.lastAnchoredAt)}` : "";
      badges.push(
        `<a class="badge badge-gold badge-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(
          tf("badgeProofs", { n: p.onChain.anchorCount })
        )}${esc(tsLabel)} ↗</a>`
      );
    }

    $("pubIdentityCard").innerHTML = `
      <div class="identity-left">
        <div class="identity-head-row">
          <button type="button" class="nft-avatar-btn" id="pubAiNftBtn" title="Inspect .ai NFT">
            <canvas id="pubAiNftCanvas" width="168" height="168"></canvas>
            <span class="nft-avatar-tag" id="pubAiNftTag">.AI NFT</span>
          </button>
          <div>
            <h2>${esc(p.handle || shortAddr(p.address))} ${p.flexZone && Number(p.flexZone.rank) > 0 ? `<span class="badge badge-gold">🏆 FLEXZONE #${Number(p.flexZone.rank)}</span>` : ""}</h2>
            <div class="addr-line">
              <span>${esc(p.address)}</span>
              <a href="${CFG.explorerBase}/address/${esc(p.address)}" target="_blank" rel="noopener noreferrer">BscScan ↗</a>
              <span>${t("lastSync")}: ${timeAgo(p.lastSyncedAt)}</span>
            </div>
            ${p.bio ? `<p style="color:var(--text-dim);margin-top:8px;font-size:14px;">${esc(p.bio)}</p>` : ""}
            <div class="badges-row">${badges.join("")}</div>
          </div>
        </div>
      </div>
      <div class="onchain-metrics">
        <div class="oc-box"><label>${esc(t("kpiPresent"))}</label><strong style="color:var(--green);">${p.counts.present}</strong></div>
        <div class="oc-box"><label>${esc(t("kpiPast"))}</label><strong style="color:var(--amber);">${p.counts.past}</strong></div>
        <div class="oc-box"><label>${esc(t("kpiTotal"))}</label><strong>${p.counts.total}</strong></div>
      </div>
    `;
    if (window.BawDeskNft && $("pubAiNftCanvas")) {
      const pm = window.BawDeskNft.drawAiNft($("pubAiNftCanvas"), p.address, p.handle || "", p.aiNft || null, true);
      if (pm && $("pubAiNftTag")) $("pubAiNftTag").textContent = `${pm.rarity} #${pm.tokenId}`;
      if ($("pubAiNftBtn")) $("pubAiNftBtn").onclick = () => openAiNftModal(p);
    }

    const works = (p.works || [])
      .map((w) => ({ ...w, category: normalizeCategory(w.category) }))
      .filter((w) => {
        if (state.publicStatusTab === "present") return w.status === "present" || w.status === "paused";
        if (state.publicStatusTab === "past") return w.status === "past" || w.status === "failed";
        return true;
      });
    const pubGrid = $("pubWorksGrid");
    pubGrid.innerHTML = works.length
      ? works.map((w) => buildWorkCardHtml(w, false)).join("")
      : `<div class="empty-state"><h3>${esc(t("emptyTitle"))}</h3></div>`;
    pubGrid.querySelectorAll(".work-card").forEach((card) => {
      card.onkeydown = (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          card.click();
        }
      };
      card.onclick = () => {
        const id = card.getAttribute("data-work-id");
        const found = works.find((x) => x.id === id);
        if (found) openWorkDetail(found, true);
      };
    });
  }

  // ---------------- Event Wiring ----------------
  function init() {
    applyTheme(state.theme);
    const themeBtn = $("themeToggleBtn");
    if (themeBtn) {
      themeBtn.onclick = () => {
        applyTheme(state.theme === "light" ? "dark" : "light");
      };
    }

    $("langEnBtn").onclick = () => {
      state.lang = "en";
      localStorage.setItem(STORAGE_LANG_KEY, "en");
      applyI18n();
    };
    $("langZhBtn").onclick = () => {
      state.lang = "zh";
      localStorage.setItem(STORAGE_LANG_KEY, "zh");
      applyI18n();
    };

    $("brandHomeBtn").onclick = () => {
      if (window.location.search.includes("p=")) {
        window.location.href = "/";
        return;
      }
      if (state.viewerToken && !state.demoMode) loadHub();
      else {
        state.demoMode = false;
        showView("landing");
      }
    };

    const modeTabs = $("cardModeTabs");
    if (modeTabs) {
      modeTabs.querySelectorAll(".mode-tab").forEach((b) => {
        b.onclick = () => setCardMode(b.getAttribute("data-mode"));
      });
    }
    if ($("switchModeBtn")) {
      $("switchModeBtn").onclick = () => setCardMode(state.cardMode === "connect" ? "buy" : "connect");
    }

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && activePollTarget && !state.viewerToken) {
        pollPairOnce();
      }
    });

    $("getBuyPromptBtn").onclick = () => handleBuyOrConfirm(false);
    $("buyAgentInput").oninput = (e) => scheduleAgentVerify(e.target.value);
    $("buyAgentInput").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleBuyOrConfirm(false);
      }
    };
    $("confirmPurchaseBtn").onclick = () => handleBuyOrConfirm(true);
    $("landingCodeInput").onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleBuyOrConfirm(true);
      }
    };
    $("copyBuyPromptBtn").onclick = () => copyText($("buyPromptBox").textContent);
    $("setupBackBtn").onclick = () => {
      stopPairAutoPoll();
      clearProgress();
      state.unlockedWallet = null;
      state.lastPairPayload = null;
      $("promptResultWrap").classList.add("hidden");
      showView("landing");
    };

    $("generatePromptBtn").onclick = () =>
      handleStartPair("pairAgentInput", "promptResultWrap", "pairPromptBox", "pairMetaLine", "pairErrorLine", "lastPairPayload");
    $("copyPairPromptBtn").onclick = () => copyText($("pairPromptBox").textContent);
    $("confirmCodeBtn").onclick = () => handleConfirmCode("confirmCodeInput", "pairErrorLine", false);

    $("navDisconnectBtn").onclick = async () => {
      if (!(await themedConfirm(t("confirmDisconnect"), t("confirmDisconnectOk")))) return;
      stopPairAutoPoll();
      stopPostConnectSyncRefresh();
      if (state.viewerToken) {
        await api("/api/session/logout", { method: "POST" }).catch(() => {});
      }
      localStorage.removeItem(STORAGE_TOKEN_KEY);
      clearProgress();
      state.viewerToken = "";
      state.hubData = null;
      state.unlockedWallet = null;
      state.demoMode = false;
      Object.keys(prewarmedPairs).forEach((k) => delete prewarmedPairs[k]);
      setAgentStatus("");
      $("buyPromptWrap").classList.add("hidden");
      showView("landing");
      prewarmOneShotPair("", true, state.cardMode).catch(() => {});
      showToast(state.lang === "zh" ? "已退出当前浏览器会话" : "Signed out of this browser");
    };

    $("tryDemoBtn").onclick = () => {
      state.demoMode = true;
      state.selectedWalletAddr = "0x84c9E412bF18E29dD7c5F311a91E4a0B1e7A9d21";
      loadHub();
    };
    $("exitDemoBtn").onclick = () => {
      state.demoMode = false;
      if (state.viewerToken) loadHub();
      else showView("landing");
    };
    $("demoLinkOwnBtn").onclick = () => {
      state.demoMode = false;
      showView("landing");
      window.scrollTo({ top: 0, behavior: "smooth" });
    };

    $("statusTabs").querySelectorAll(".tab-btn").forEach((b) => {
      b.onclick = () => {
        state.focusFilter = null;
        state.userPickedStatusTab = true;
        setStatusTab(b.getAttribute("data-status"));
        renderDashboard();
      };
    });

    $("pubStatusTabs").querySelectorAll(".tab-btn").forEach((b) => {
      b.onclick = () => {
        $("pubStatusTabs").querySelectorAll(".tab-btn").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
        state.publicStatusTab = b.getAttribute("data-status");
        renderPublicPortfolio();
      };
    });

    $("workSearchInput").oninput = (e) => {
      state.searchQuery = e.target.value;
      renderWorksGrid();
    };

    $("btnAddWork").onclick = () => openWorkForm(null);
    $("workForm").onsubmit = submitWorkForm;
    $("btnSharePortfolio").onclick = openShareModal;
    $("saveShareSettingsBtn").onclick = saveShareSettings;
    $("copyPublicUrlBtn").onclick = () => {
      const w = getActiveWallet();
      if (w) copyText(w.publicUrl);
    };
    $("downloadCardPngBtn").onclick = () => {
      const w = getActiveWallet();
      if (!w) return;
      drawPortfolioCard($("portfolioCardCanvas"), w);
      const a = document.createElement("a");
      a.download = `bawdesk-${(w.handle || shortAddr(w.address)).replace(/[^a-z0-9.-]/gi, "_")}.png`;
      a.href = $("portfolioCardCanvas").toDataURL("image/png");
      a.click();
      showToast(state.lang === "zh" ? "高清 PNG 成果卡已下载！" : "Downloaded 1200×630 PNG Portfolio Card!");
    };
    $("pubDownloadCardBtn").onclick = () => {
      if (!state.publicPortfolio) return;
      const tmp = document.createElement("canvas");
      drawPortfolioCard(tmp, state.publicPortfolio);
      const a = document.createElement("a");
      a.download = `bawdesk-${(state.publicPortfolio.handle || "agent").replace(/[^a-z0-9.-]/gi, "_")}.png`;
      a.href = tmp.toDataURL("image/png");
      a.click();
    };

    $("btnOnChainPro").onclick = openProModal;
    if ($("copyProPromptBtn")) $("copyProPromptBtn").onclick = () => copyText($("proUpgradePromptBox").textContent);
    if ($("copyAnchorPromptBtn")) $("copyAnchorPromptBtn").onclick = () => copyText($("anchorPromptBox").textContent);
    if ($("headerAnchorBtn")) $("headerAnchorBtn").onclick = () => copyAnchorSnapshotPrompt(getActiveWallet());
    if ($("headerFlexPostBtn")) $("headerFlexPostBtn").onclick = openFlexPostModal;
    if ($("dashAiNftBtn")) $("dashAiNftBtn").onclick = () => openAiNftModal(getActiveWallet());
    if ($("downloadAiNftBtn")) $("downloadAiNftBtn").onclick = () => downloadAiNftPng();
    if ($("nftGoFlexBtn")) {
      $("nftGoFlexBtn").onclick = () => {
        closeModal("aiNftModal");
        openFlexPostModal();
      };
    }
    if ($("navFlexZoneBtn")) $("navFlexZoneBtn").onclick = openFlexZone;
    if ($("heroFlexZoneBtn")) $("heroFlexZoneBtn").onclick = openFlexZone;
    if ($("flexBackBtn")) {
      $("flexBackBtn").onclick = () => {
        if (state.viewerToken && !state.demoMode) loadHub();
        else showView("landing");
      };
    }
    if ($("flexOpenPostBtn")) $("flexOpenPostBtn").onclick = openFlexPostModal;
    if ($("flexPostForm")) $("flexPostForm").onsubmit = submitFlexPostForm;
    if ($("removeFlexCardBtn")) $("removeFlexCardBtn").onclick = handleRemoveFlexCard;
    if ($("shareAnchorBtn")) $("shareAnchorBtn").onclick = () => copyAnchorSnapshotPrompt(getActiveWallet());
    if ($("headerBackupKeyBtn")) $("headerBackupKeyBtn").onclick = backupActiveVaultKey;

    if ($("openRestoreModalBtn")) $("openRestoreModalBtn").onclick = openRestoreModal;
    if ($("restoreWithKeyBtn")) $("restoreWithKeyBtn").onclick = handleRestoreWithSavedKey;
    if ($("copyRestoreAgentPromptBtn")) $("copyRestoreAgentPromptBtn").onclick = handleCopyRestoreAgentPrompt;
    if ($("copyRestoreAgainBtn")) $("copyRestoreAgainBtn").onclick = () => copyText($("restorePromptBox").textContent);
    if ($("restoreConfirmCodeBtn")) $("restoreConfirmCodeBtn").onclick = handleRestoreConfirmCode;
    if ($("restoreCodeInput")) {
      $("restoreCodeInput").onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          handleRestoreConfirmCode();
        }
      };
    }

    $("btnVaultKey").onclick = openVaultKeyModal;
    $("saveImportedVaultKeyBtn").onclick = async () => {
      const w = getActiveWallet();
      if (!w) return;
      const k = $("vaultKeyDisplayInput").value.trim();
      if (!isValidVaultKey(k)) {
        showToast(state.lang === "zh" ? "无效密钥格式（需 bdvk_ + 64 位十六进制）" : "Invalid Vault Key format (expected bdvk_ + 64 hex chars)", true);
        return;
      }
      const sessionOnly = Boolean($("vaultSessionOnlyToggle") && $("vaultSessionOnlyToggle").checked);
      saveVaultKey(w.address, k, sessionOnly);
      markVaultBackedUp(w.address);
      state.userPickedStatusTab = false;
      closeModal("vaultKeyModal");
      await loadHub();
      const wAfter = getActiveWallet();
      const st = (wAfter && wAfter.e2eeStats) || { decryptedCount: 0, lockedCount: 0 };
      if (st.decryptedCount > 0) {
        const extra =
          st.lockedCount > 0
            ? state.lang === "zh"
              ? `（已隐藏 ${st.lockedCount} 条旧密钥记录）`
              : ` (${st.lockedCount} older-key items hidden)`
            : "";
        showToast(
          state.lang === "zh"
            ? `✓ 已在本地瞬间解密 ${st.decryptedCount} 条加密记录${extra}`
            : `✓ Decrypted ${st.decryptedCount} entries locally!${extra}`
        );
      } else if (st.lockedCount > 0) {
        showToast(
          state.lang === "zh"
            ? `✕ 此 Vault Key 与 ${st.lockedCount} 条加密记录不匹配 — 请核对 ~/.bawdesk/config.json 中的最新密钥`
            : `✕ That Vault Key didn't match any of the ${st.lockedCount} encrypted entries — check ~/.bawdesk/config.json`,
          true
        );
      } else {
        showToast(
          sessionOnly
            ? state.lang === "zh"
              ? "✓ 密钥已仅存本次会话（关闭标签页自动销毁）"
              : "✓ Vault Key saved for this tab session only"
            : state.lang === "zh"
              ? "✓ Vault Key 已保存"
              : "✓ Vault Key saved"
        );
      }
    };
    if ($("wipeVaultKeyBtn")) {
      $("wipeVaultKeyBtn").onclick = async () => {
        const w = getActiveWallet();
        if (!w) return;
        wipeVaultKey(w.address);
        $("vaultKeyDisplayInput").value = "";
        closeModal("vaultKeyModal");
        showToast(state.lang === "zh" ? "✕ 已从浏览器彻底清除本地密钥" : "✕ Vault Key wiped from this browser");
        await loadHub();
      };
    }
    $("copyVaultKeyBtn").onclick = () => {
      const k = $("vaultKeyDisplayInput").value.trim();
      if (!k) return showToast(t("noVaultKey"), true);
      const cw = getActiveWallet();
      if (cw) markVaultBackedUp(cw.address);
      if (state.hubData) renderBackupBanner();
      copyText(k, state.lang === "zh" ? "已复制 Vault Key，请妥善私密保管！" : "Vault Key copied — store it safely!");
    };
    $("downloadVaultKeyBtn").onclick = () => {
      const w = getActiveWallet();
      const k = $("vaultKeyDisplayInput").value.trim();
      if (!w || !k) return showToast(t("noVaultKey"), true);
      markVaultBackedUp(w.address);
      if (state.hubData) renderBackupBanner();
      const blob = new Blob(
        [
          `BawDesk Zero-Knowledge E2EE Vault Key Backup\nWallet: ${w.handle || w.address} (${w.address})\nVaultKey: ${k}\n\nKeep this file private. Neither BawDesk nor its owner can recover it.\n`,
        ],
        { type: "text/plain" }
      );
      const a = document.createElement("a");
      a.download = `bawdesk-vault-key-${(w.handle || shortAddr(w.address)).replace(/[^a-z0-9.-]/gi, "_")}.txt`;
      a.href = URL.createObjectURL(blob);
      a.click();
      URL.revokeObjectURL(a.href);
      showToast(state.lang === "zh" ? "已下载本地加密密钥备份！" : "Downloaded Vault Key .txt backup!");
    };

    $("btnNudgeSync").onclick = openNudgeModal;
    $("copyNudgePromptBtn").onclick = () => copyText($("nudgePromptBox").textContent);
    if ($("copyAutoSyncPromptBtn")) {
      $("copyAutoSyncPromptBtn").onclick = () =>
        copyText(
          $("autoSyncPromptBox").textContent,
          state.lang === "zh"
            ? "✓ 已复制可选自动同步提示词！发给 Agent 确认后即可自动追踪新项目"
            : "✓ Opt-in Auto-Sync prompt copied! Send to your agent to confirm & enable"
        );
    }
    if ($("btnRevokeSync")) $("btnRevokeSync").onclick = handleRevokeAgentSync;
    if ($("modalRevokeSyncBtn")) $("modalRevokeSyncBtn").onclick = handleRevokeAgentSync;

    document.querySelectorAll("[data-close]").forEach((btn) => {
      btn.onclick = () => closeModal(btn.getAttribute("data-close"));
    });
    document.querySelectorAll(".modal-backdrop").forEach((bd) => {
      bd.onclick = (e) => {
        if (e.target === bd) closeModal(bd.id);
      };
    });
    document.addEventListener("keydown", (e) => {
      const top = topOpenModal();
      if (e.key === "Escape") {
        if (top) {
          e.preventDefault();
          closeModal(top.id);
        } else closeToolbarMenu();
        return;
      }
      if (e.key === "Tab" && top) {
        const f = [...top.querySelectorAll(FOCUSABLE)].filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !top.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    });

    $("confirmOkBtn").onclick = () => {
      const r = confirmResolver;
      confirmResolver = null;
      closeModal("confirmModal");
      if (r) r(true);
    };
    $("confirmCancelBtn").onclick = () => closeModal("confirmModal");

    $("toolbarMoreBtn").onclick = (e) => {
      e.stopPropagation();
      const open = $("toolbarActions").classList.toggle("open");
      $("toolbarMoreBtn").setAttribute("aria-expanded", open ? "true" : "false");
    };
    $("toolbarActions").addEventListener("click", () => closeToolbarMenu());
    document.addEventListener("click", (e) => {
      if (!e.target.closest || !e.target.closest(".toolbar-wrap")) closeToolbarMenu();
    });

    $("backupNowBtn").onclick = openVaultKeyModal;
    $("backupLaterBtn").onclick = () => {
      sessionStorage.setItem("bawdesk_backup_later", "1");
      $("backupBanner").classList.add("hidden");
    };

    $("statusTabs").setAttribute("role", "tablist");
    $("statusTabs").querySelectorAll(".tab-btn").forEach((b) => {
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", b.classList.contains("active") ? "true" : "false");
    });

    applyI18n();
    loadGlobalHealth();

    // Check if visiting FlexZone (/?view=flexzone) or public portfolio (/?p=<slug>)
    const params = new URLSearchParams(window.location.search);
    const pubSlug = params.get("p");
    const viewParam = (params.get("view") || "").toLowerCase();
    if (pubSlug) {
      loadPublicPortfolio(pubSlug);
    } else if (viewParam === "flexzone") {
      openFlexZone();
    } else if (state.viewerToken) {
      // Returning user with saved session -> open BawDesk Dashboard automatically!
      loadHub();
    } else {
      // Restore mid-onboarding progress seamlessly or pre-warm both Buy & Connect prompts
      const prog = loadProgress();
      if (prog && prog.step === "buying" && prog.buyPayload && prog.buyPayload.pairId && (!prog.buyPayload._expiresMs || prog.buyPayload._expiresMs > Date.now() + 2 * 60 * 1000)) {
        const restoredMode = prog.mode || prog.buyPayload._mode || prog.buyPayload.mode || "buy";
        setCardMode(restoredMode, { keepPrompt: true, skipPrewarm: true });
        $("buyAgentInput").value = prog.agentInput || prog.buyPayload.handle || "";
        state.lastBuyPayload = prog.buyPayload;
        state.lastPairPayload = prog.buyPayload;
        prewarmedPairs[normalizeAgentCacheKey(prog.agentInput || prog.buyPayload.resolvedHandle || "", restoredMode)] = prog.buyPayload;
        $("buyPromptBox").textContent =
          state.lang === "zh"
            ? (prog.buyPayload.promptZh || prog.buyPayload.buyPromptZh || "")
            : (prog.buyPayload.promptEn || prog.buyPayload.buyPromptEn || "");
        $("buyMetaLine").textContent =
          state.lang === "zh"
            ? `✓ 已恢复连接会话（${prog.buyPayload.pairId}）· Agent 连接后将自动打开 BawDesk`
            : `✓ Active session (${prog.buyPayload.pairId}) · Listening for your agent to auto-open`;
        $("buyPromptWrap").classList.remove("hidden");
        showView("landing");
        startPairAutoPoll(prog.buyPayload);
      } else {
        renderCardMode();
        showView("landing");
        // Lazy pre-warm only on first user intent (keeps passive GET / zero-write while preserving iOS Safari 1-tap copy)
        let lazyWarmed = false;
        const triggerLazyWarm = () => {
          if (lazyWarmed || state.viewerToken) return;
          lazyWarmed = true;
          const raw = ($("buyAgentInput") && $("buyAgentInput").value.trim()) || "";
          prewarmOneShotPair(raw, false, state.cardMode).catch(() => {});
        };
        if ($("buyAgentInput")) $("buyAgentInput").addEventListener("focus", triggerLazyWarm, { once: true });
        if ($("getBuyPromptBtn")) $("getBuyPromptBtn").addEventListener("pointerenter", triggerLazyWarm, { once: true });
      }
    }
  }

  init();
})();
