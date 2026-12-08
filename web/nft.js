(function () {
  const PALETTES = [
    { name: "Binance Gold", primary: "#FCD535", secondary: "#F0B90B", glow: "rgba(252,213,53,0.42)", bg2: "#191404" },
    { name: "Cyber Cyan", primary: "#38BDF8", secondary: "#22D3EE", glow: "rgba(56,189,248,0.40)", bg2: "#041620" },
    { name: "Emerald Pulse", primary: "#0ECB81", secondary: "#34D399", glow: "rgba(14,203,129,0.40)", bg2: "#031A12" },
    { name: "Plasma Violet", primary: "#A855F7", secondary: "#E879F9", glow: "rgba(168,85,247,0.42)", bg2: "#160722" },
    { name: "Solar Amber", primary: "#FB923C", secondary: "#FBBF24", glow: "rgba(251,146,60,0.40)", bg2: "#1F1004" },
    { name: "Hyper Rose", primary: "#F6465D", secondary: "#FB7185", glow: "rgba(246,70,93,0.40)", bg2: "#20060D" },
  ];

  const RARITIES = [
    { name: "GENESIS", threshold: 10, color: "#FCD535" },
    { name: "MYTHIC", threshold: 36, color: "#E879F9" },
    { name: "APEX", threshold: 82, color: "#38BDF8" },
    { name: "QUANTUM", threshold: 144, color: "#0ECB81" },
    { name: "CYBER", threshold: 205, color: "#FB923C" },
    { name: "SENTINEL", threshold: 256, color: "#94A3B8" },
  ];

  const CHASSIS = ["Obsidian Carbon", "Liquid Titanium", "Neural Alloy", "Solar Prism", "Vortex Ceramic", "Aether Glass"];
  const CORES = ["Zero-Knowledge Lattice", "Binaural Matrix", "Hyper-Gold Reactor", "Quantum Conduit", "Cipher Monolith", "Pulse Core"];

  function fallbackSeedHex(address) {
    const s = "bawdesk:ai-nft:v1:" + String(address || "0x0").toLowerCase();
    const words = [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35, 0x27d4eb2f, 0x165667b1, 0x6c62272e, 0xd6e8feb8];
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      for (let j = 0; j < 8; j++) {
        words[j] = Math.imul(words[j] ^ (c + j * 31 + i * 17), 0x01000193) >>> 0;
        words[j] = ((words[j] << 7) | (words[j] >>> 25)) >>> 0;
      }
    }
    return "0x" + words.map((w) => w.toString(16).padStart(8, "0")).join("");
  }

  function hexByte(seedHex, idx) {
    const clean = String(seedHex || "").replace(/^0x/i, "");
    const pos = (idx * 2) % Math.max(2, clean.length);
    return parseInt(clean.slice(pos, pos + 2) || "00", 16) || 0;
  }

  function makePrng(seedHex) {
    let x =
      ((hexByte(seedHex, 0) << 24) |
        (hexByte(seedHex, 1) << 16) |
        (hexByte(seedHex, 2) << 8) |
        hexByte(seedHex, 3)) >>>
      0;
    if (!x) x = 0x9e3779b9;
    return function next() {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      return (x >>> 0) / 4294967296;
    };
  }

  function resolveMeta(address, handle, serverMeta) {
    const seedHex = (serverMeta && serverMeta.seedHex) || fallbackSeedHex(address);
    const b = (i) => hexByte(seedHex, i);
    const tokenNum = (serverMeta && serverMeta.tokenId) || (((b(0) << 8) | b(1)) % 9999) + 1;
    const rarityRoll = b(2);
    let rarityObj = RARITIES[RARITIES.length - 1];
    if (serverMeta && serverMeta.rarity) {
      rarityObj = RARITIES.find((r) => r.name === serverMeta.rarity) || rarityObj;
    } else {
      for (const r of RARITIES) {
        if (rarityRoll < r.threshold) {
          rarityObj = r;
          break;
        }
      }
    }
    const pal = PALETTES[b(5) % PALETTES.length];
    return {
      tokenId: tokenNum,
      edition: (serverMeta && serverMeta.edition) || `BAW-AI #${String(tokenNum).padStart(4, "0")}`,
      seedHex,
      rarity: rarityObj.name,
      rarityColor: rarityObj.color,
      palette: pal,
      handle: String(handle || (serverMeta && serverMeta.handle) || "").trim(),
      traits: (serverMeta && serverMeta.traits) || {
        chassis: CHASSIS[b(3) % CHASSIS.length],
        core: CORES[b(4) % CORES.length],
        aura: pal.name,
        cipher: `0x${seedHex.replace(/^0x/i, "").slice(0, 8).toUpperCase()}`,
      },
    };
  }

  function drawAiNft(canvas, address, handle, serverMeta, compact = false) {
    if (!canvas) return null;
    const meta = resolveMeta(address, handle, serverMeta);
    const ctx = canvas.getContext("2d");
    const S = canvas.width || 512;
    canvas.height = S;
    const cx = S / 2;
    const cy = compact ? S / 2 : S * 0.455;
    const pal = meta.palette;
    const rand = makePrng(meta.seedHex);
    const b = (i) => hexByte(meta.seedHex, i);

    // 1. Deep Obsidian + Radial Aura Background
    ctx.clearRect(0, 0, S, S);
    const bg = ctx.createRadialGradient(cx, cy, S * 0.04, cx, cy, S * 0.72);
    bg.addColorStop(0, pal.bg2);
    bg.addColorStop(0.58, "#05070c");
    bg.addColorStop(1, "#000000");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, S, S);

    // Subtle micro-grid
    ctx.strokeStyle = "rgba(255,255,255,0.035)";
    ctx.lineWidth = Math.max(1, S / 512);
    const step = S / 14;
    for (let x = step; x < S; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, S);
      ctx.stroke();
    }
    for (let y = step; y < S; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(S, y);
      ctx.stroke();
    }

    // 2. Luminous Halo
    const halo = ctx.createRadialGradient(cx, cy, S * 0.02, cx, cy, S * 0.42);
    halo.addColorStop(0, pal.glow);
    halo.addColorStop(0.55, "rgba(255,255,255,0.04)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, S, S);

    // 3. Concentric Orbital Telemetry Rings
    const ringCount = 3 + (b(6) % 2);
    for (let r = 0; r < ringCount; r++) {
      const rad = S * (0.18 + r * 0.072);
      const startA = rand() * Math.PI * 2;
      const spanA = Math.PI * (0.65 + rand() * 1.15);
      ctx.save();
      ctx.strokeStyle = r % 2 === 0 ? pal.primary : pal.secondary;
      ctx.globalAlpha = 0.24 + (r === 0 ? 0.35 : 0.08);
      ctx.lineWidth = Math.max(1.2, (S / 320) * (r === 0 ? 2.1 : 1.1));
      ctx.beginPath();
      ctx.arc(cx, cy, rad, startA, startA + spanA);
      ctx.stroke();

      // Orbital node dot
      const nx = cx + Math.cos(startA + spanA) * rad;
      const ny = cy + Math.sin(startA + spanA) * rad;
      ctx.fillStyle = r % 2 === 0 ? pal.primary : "#FFFFFF";
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(nx, ny, Math.max(2, S * 0.0085), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 4. Deterministic Sacred-Circuit Cyber Crest (Symmetric Polygon + Facets)
    const sides = 6 + (b(7) % 3) * 2; // 6, 8, or 10 sides
    const outerR = S * (compact ? 0.36 : 0.305);
    const innerR = outerR * (0.44 + (b(8) % 22) / 100);
    const rotOffset = ((b(9) % 12) * Math.PI) / 12;

    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i * Math.PI * 2) / sides;
      const rad = i % 2 === 0 ? outerR : innerR + (rand() * 0.16 * outerR);
      pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
    }

    // Layered crystalline facets
    ctx.save();
    const grad = ctx.createLinearGradient(cx - outerR, cy - outerR, cx + outerR, cy + outerR);
    grad.addColorStop(0, pal.primary);
    grad.addColorStop(0.5, pal.secondary);
    grad.addColorStop(1, "rgba(255,255,255,0.22)");
    ctx.fillStyle = grad;
    ctx.globalAlpha = 0.16;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();

    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = Math.max(1.5, S / 220);
    ctx.stroke();

    // Neural chord lines connecting symmetric vertices
    ctx.globalAlpha = 0.34;
    ctx.strokeStyle = pal.secondary;
    ctx.lineWidth = Math.max(1, S / 340);
    const skip = 2 + (b(10) % Math.max(2, Math.floor(sides / 2) - 1));
    for (let i = 0; i < sides; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + skip) % sides];
      ctx.beginPath();
      ctx.moveTo(p1[0], p1[1]);
      ctx.lineTo(p2[0], p2[1]);
      ctx.stroke();
    }

    // Glowing vertex nodes
    for (let i = 0; i < sides; i++) {
      const [vx, vy] = pts[i];
      ctx.fillStyle = i % 2 === 0 ? "#FFFFFF" : pal.primary;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(vx, vy, Math.max(2, S * (i % 2 === 0 ? 0.011 : 0.0075)), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Central Liquid Glass Emblem + .ai Monogram
    const coreR = S * (compact ? 0.185 : 0.155);
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 3;
      const hx = cx + Math.cos(a) * coreR;
      const hy = cy + Math.sin(a) * coreR;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fillStyle = "rgba(6, 9, 15, 0.88)";
    ctx.fill();
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = Math.max(1.8, S / 170);
    ctx.stroke();

    // Inner specular rim
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = Math.max(1, S / 380);
    ctx.stroke();

    const rawLabel = (meta.handle || "").replace(/\.ai$/i, "").replace(/[^a-zA-Z0-9]/g, "");
    const monogram = rawLabel
      ? rawLabel.slice(0, 2).toUpperCase()
      : String(address || "AI").replace(/^0x/i, "").slice(0, 2).toUpperCase();
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `700 ${Math.round(S * (compact ? 0.14 : 0.115))}px 'JetBrains Mono', monospace`;
    ctx.fillText(monogram, cx, cy - (compact ? S * 0.015 : S * 0.014));

    ctx.fillStyle = pal.primary;
    ctx.font = `700 ${Math.round(S * (compact ? 0.068 : 0.052))}px 'IBM Plex Sans', sans-serif`;
    ctx.fillText(".AI", cx, cy + (compact ? S * 0.088 : S * 0.072));
    ctx.restore();

    // 6. Diagonal Holographic Specular Foil Sheen
    ctx.save();
    const foil = ctx.createLinearGradient(0, 0, S, S);
    foil.addColorStop(0, "rgba(255,255,255,0.09)");
    foil.addColorStop(0.28, "rgba(255,255,255,0)");
    foil.addColorStop(0.5, "rgba(255,255,255,0.05)");
    foil.addColorStop(0.75, "rgba(255,255,255,0)");
    foil.addColorStop(1, "rgba(255,255,255,0.06)");
    ctx.fillStyle = foil;
    ctx.fillRect(0, 0, S, S);
    ctx.restore();

    // 7. Outer Frame & Full Metadata (non-compact high-res mode)
    if (!compact) {
      const pad = S * 0.045;
      ctx.strokeStyle = "rgba(255,255,255,0.16)";
      ctx.lineWidth = Math.max(1.5, S / 260);
      ctx.strokeRect(pad, pad, S - pad * 2, S - pad * 2);

      // Corner HUD brackets
      const bLen = S * 0.045;
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = Math.max(2, S / 180);
      const corners = [
        [pad, pad, 1, 1],
        [S - pad, pad, -1, 1],
        [pad, S - pad, 1, -1],
        [S - pad, S - pad, -1, -1],
      ];
      for (const [x, y, dx, dy] of corners) {
        ctx.beginPath();
        ctx.moveTo(x + dx * bLen, y);
        ctx.lineTo(x, y);
        ctx.lineTo(x, y + dy * bLen);
        ctx.stroke();
      }

      // Top HUD bar
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillStyle = pal.primary;
      ctx.font = `700 ${Math.round(S * 0.028)}px 'JetBrains Mono', monospace`;
      ctx.fillText(meta.edition, pad + S * 0.032, pad + S * 0.028);

      ctx.textAlign = "right";
      ctx.fillStyle = meta.rarityColor;
      ctx.fillText(`★ ${meta.rarity}`, S - pad - S * 0.032, pad + S * 0.028);

      // Bottom Glass Plate
      const plateY = S * 0.805;
      const plateH = S * 0.125;
      ctx.fillStyle = "rgba(255,255,255,0.055)";
      ctx.fillRect(pad + S * 0.025, plateY, S - (pad + S * 0.025) * 2, plateH);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = Math.max(1, S / 380);
      ctx.strokeRect(pad + S * 0.025, plateY, S - (pad + S * 0.025) * 2, plateH);

      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#F5F7FA";
      ctx.font = `700 ${Math.round(S * 0.042)}px 'IBM Plex Sans', sans-serif`;
      const dispName = meta.handle || `${String(address || "").slice(0, 6)}…${String(address || "").slice(-4)}`;
      ctx.fillText(dispName.slice(0, 22), pad + S * 0.05, plateY + plateH * 0.38);

      ctx.fillStyle = "#9AA3B2";
      ctx.font = `500 ${Math.round(S * 0.022)}px 'JetBrains Mono', monospace`;
      ctx.fillText(
        `BSC · ${meta.traits.aura.toUpperCase()} · ${meta.traits.cipher}`,
        pad + S * 0.05,
        plateY + plateH * 0.74
      );

      ctx.textAlign = "right";
      ctx.fillStyle = pal.primary;
      ctx.font = `700 ${Math.round(S * 0.022)}px 'JetBrains Mono', monospace`;
      ctx.fillText("BAWDESK.XYZ", S - pad - S * 0.05, plateY + plateH * 0.56);
    } else {
      ctx.strokeStyle = pal.primary;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = Math.max(2, S / 44);
      ctx.strokeRect(1, 1, S - 2, S - 2);
      ctx.globalAlpha = 1;
    }

    return meta;
  }

  window.BawDeskNft = {
    resolveMeta,
    drawAiNft,
  };
})();
