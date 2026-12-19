// EMBERWING renderer: chase view over a patchwork valley at golden dusk.
function project(state, wx, wy, wz, W, H) {
  const dx = wx - state.x, dy = wy - state.y;
  const cos = Math.cos(-state.heading), sin = Math.sin(-state.heading);
  const rx = dx * cos - dy * sin, ry = dx * sin + dy * cos;
  if (ry < 30) return null;
  const scale = 620 / ry;
  return { x: W / 2 + rx * scale, y: H * 0.62 - (wz - state.alt) * scale * 0.55, s: scale, depth: ry };
}

function drawSky(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.66);
  g.addColorStop(0, "#3b2a8f"); g.addColorStop(0.45, "#b83a8c"); g.addColorStop(0.8, "#ff7b3d"); g.addColorStop(1, "#ffd166");
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H * 0.66);
  ctx.fillStyle = "#fff3b0"; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.34, 58, 0, 7); ctx.fill();
  ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(W * 0.72, H * 0.34, 86, 0, 7); ctx.globalAlpha = 0.35; ctx.fill(); ctx.globalAlpha = 1;
  for (let i = 0; i < 26; i++) {
    const cx = ((i * 173 + t * (4 + i % 5)) % (W + 260)) - 130, cy = 40 + (i * 47) % 230;
    ctx.fillStyle = i % 3 ? "#ffffffcc" : "#ffd9ecbb";
    ctx.beginPath(); ctx.ellipse(cx, cy, 62, 17, 0, 0, 7); ctx.ellipse(cx + 42, cy + 6, 44, 13, 0, 0, 7); ctx.fill();
  }
  ctx.fillStyle = "#5b2a86";
  ctx.beginPath(); ctx.moveTo(0, H * 0.62);
  for (let x = 0; x <= W; x += 80) ctx.lineTo(x, H * 0.62 - 60 - 70 * Math.abs(Math.sin(x * 0.008 + 2)));
  ctx.lineTo(W, H * 0.66); ctx.lineTo(0, H * 0.66); ctx.fill();
}

function drawGround(ctx, state, world, W, H) {
  const horizon = H * 0.62;
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, "#7ac74f"); g.addColorStop(1, "#2e7d32");
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
  // patchwork fields rushing under the wings
  for (let row = 0; row < 16; row++) {
    const depth = 90 + row * row * 14;
    const y = horizon + (H - horizon) * (1 - 90 / depth);
    const y2 = horizon + (H - horizon) * (1 - 90 / (depth + 260));
    for (let col = -8; col < 9; col++) {
      const wx = Math.round(state.x / 300) * 300 + col * 300;
      const wy = Math.round(state.y / 300) * 300 + depth;
      const biome = BIOMES[Math.abs((wx / 300 + wy / 300) % 6 | 0) % 6];
      const p1 = project(state, wx, wy, 0, W, H), p2 = project(state, wx + 300, wy, 0, W, H);
      if (!p1 || !p2) continue;
      ctx.fillStyle = (row + col) % 2 ? biome.ground : biome.dark;
      ctx.beginPath(); ctx.moveTo(p1.x, y2); ctx.lineTo(p2.x, y2);
      ctx.lineTo(p2.x + (p2.x - W / 2) * 0.35, y); ctx.lineTo(p1.x + (p1.x - W / 2) * 0.35, y); ctx.fill();
    }
  }
  // river ribbon
  ctx.strokeStyle = "#4fc3f7"; ctx.lineWidth = 26; ctx.beginPath();
  for (let d = 120; d < 2600; d += 160) {
    const p = project(state, state.x + Math.sin((state.y + d) * 0.0016) * 700, state.y + d, 0, W, H);
    if (p) d === 120 ? ctx.moveTo(p.x, H) : ctx.lineTo(p.x, p.y);
  }
  ctx.stroke();
  // runway ahead
  const r1 = project(state, state.x - 90, state.y + 1500, 0, W, H), r2 = project(state, state.x + 90, state.y + 1500, 0, W, H);
  const r3 = project(state, state.x + 90, state.y + 2600, 0, W, H), r4 = project(state, state.x - 90, state.y + 2600, 0, W, H);
  if (r1 && r2 && r3 && r4) {
    ctx.fillStyle = "#37474f"; ctx.beginPath();
    ctx.moveTo(r1.x, r1.y); ctx.lineTo(r2.x, r2.y); ctx.lineTo(r3.x, r3.y); ctx.lineTo(r4.x, r4.y); ctx.fill();
    ctx.fillStyle = "#fff";
    for (let i = 0; i < 7; i++) { const p = project(state, state.x, state.y + 1600 + i * 140, 0, W, H); if (p) ctx.fillRect(p.x - 3 * p.s, p.y, 6 * p.s, 26 * p.s); }
  }
}

function drawVillagesAndRings(ctx, state, world, W, H, t) {
  const items = [];
  for (const v of world.villages) { const p = project(state, v.x, v.y, 0, W, H); if (p && p.depth < 3200) items.push({ p, v }); }
  items.sort((a, b) => b.p.depth - a.p.depth);
  for (const { p, v } of items) {
    const s = Math.max(0.25, p.s);
    for (let i = 0; i < v.houses; i++) {
      const hx = p.x + ((i * 37) % 90 - 45) * s * 2.2, hy = p.y + ((i * 23) % 26) * s;
      ctx.fillStyle = v.lit ? "#fff3e0" : "#90a4ae"; ctx.fillRect(hx, hy - 16 * s, 20 * s, 16 * s);
      ctx.fillStyle = "#c62828"; ctx.beginPath(); ctx.moveTo(hx - 2 * s, hy - 16 * s); ctx.lineTo(hx + 10 * s, hy - 27 * s); ctx.lineTo(hx + 22 * s, hy - 16 * s); ctx.fill();
      if (v.lit) { ctx.fillStyle = "#ffd54f"; ctx.beginPath(); ctx.arc(hx + 10 * s, hy - 8 * s, 3.4 * s + Math.sin(t * 3 + i) * s * 0.5, 0, 7); ctx.fill(); }
    }
    ctx.font = `900 ${Math.max(11, 17 * s)}px Verdana`; ctx.textAlign = "center";
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "#4a148c"; ctx.lineWidth = 4;
    ctx.strokeText(v.name + (v.lit ? " ✦ LIT" : " · DARK"), p.x, p.y - 44 * s);
    ctx.fillText(v.name + (v.lit ? " ✦ LIT" : " · DARK"), p.x, p.y - 44 * s);
  }
  for (const ring of world.rings) {
    const p = project(state, ring.x, ring.y, ring.alt, W, H);
    if (!p || p.depth > 3000) continue;
    const r = ring.r * p.s;
    ctx.strokeStyle = ring.threaded ? "#69f0ae" : `hsl(${ring.hue} 100% 62%)`;
    ctx.lineWidth = Math.max(3, 13 * p.s);
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.stroke();
    ctx.strokeStyle = "#ffffffaa"; ctx.lineWidth = Math.max(1, 4 * p.s);
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.86, 0, 7); ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const a = t * 2 + i * Math.PI / 4;
      ctx.fillStyle = "#fff59d"; ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, Math.max(2, 6 * p.s), 0, 7); ctx.fill();
    }
  }
}

function drawPlane(ctx, state, W, H, t) {
  const cx = W / 2, cy = H * 0.60 + Math.sin(t * 2.2) * 7, bank = state.bank;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(bank); ctx.scale(0.82, 0.82);
  // lantern trail
  for (let i = 0; i < 14; i++) {
    ctx.fillStyle = `hsla(${30 + i * 4} 100% 62% / ${0.85 - i * 0.055})`;
    ctx.beginPath(); ctx.arc(-170 - i * 26, 26 + Math.sin(t * 4 - i) * 12 + i * 3, 13 - i * 0.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(170 + i * 26, 26 + Math.cos(t * 4 - i) * 12 + i * 3, 13 - i * 0.6, 0, 7); ctx.fill();
  }
  // wings
  ctx.fillStyle = "#ff7043"; ctx.strokeStyle = "#bf360c"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-38, 6); ctx.lineTo(-265, 58); ctx.lineTo(-248, 92); ctx.lineTo(-30, 44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(38, 6); ctx.lineTo(265, 58); ctx.lineTo(248, 92); ctx.lineTo(30, 44); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffd166";
  ctx.beginPath(); ctx.arc(-215, 66, 17, 0, 7); ctx.arc(215, 66, 17, 0, 7); ctx.fill();
  // fuselage
  const g = ctx.createLinearGradient(0, -70, 0, 80);
  g.addColorStop(0, "#fff8e1"); g.addColorStop(0.55, "#ffb340"); g.addColorStop(1, "#e65100");
  ctx.fillStyle = g; ctx.strokeStyle = "#7a2d00"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 0, 58, 86, 0, 0, 7); ctx.fill(); ctx.stroke();
  // tail
  ctx.fillStyle = "#6a1b9a"; ctx.beginPath(); ctx.moveTo(-14, 66); ctx.lineTo(0, 128); ctx.lineTo(14, 66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd166"; ctx.font = "900 26px Verdana"; ctx.textAlign = "center"; ctx.fillText("✦", 0, 104);
  // cockpit + pilot mascot face
  ctx.fillStyle = "#b3e5fc"; ctx.strokeStyle = "#01579b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, -34, 40, 34, 0, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#ffcc99"; ctx.beginPath(); ctx.arc(0, -30, 21, 0, 7); ctx.fill();
  ctx.fillStyle = "#6d3b00"; ctx.beginPath(); ctx.arc(0, -44, 21, Math.PI, 7); ctx.fill();
  ctx.fillStyle = "#263238"; ctx.beginPath(); ctx.arc(-8, -30, 3.4, 0, 7); ctx.arc(8, -30, 3.4, 0, 7); ctx.fill();
  ctx.strokeStyle = "#263238"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -22, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  ctx.fillStyle = "#e91e63"; ctx.beginPath(); ctx.arc(-15, -22, 5, 0, 7); ctx.arc(15, -22, 5, 0, 7); ctx.fill();
  // scarf + propeller blur
  ctx.strokeStyle = "#00acc1"; ctx.lineWidth = 11; ctx.beginPath();
  ctx.moveTo(16, -12); ctx.quadraticCurveTo(74, -2 + Math.sin(t * 9) * 9, 118, 22 + Math.sin(t * 9 + 1) * 13); ctx.stroke();
  ctx.fillStyle = "#ffffff55"; ctx.beginPath(); ctx.ellipse(0, -88, 92, 15, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#37474f"; ctx.beginPath(); ctx.arc(0, -88, 13, 0, 7); ctx.fill();
  ctx.restore();
}

function drawMinimap(state, world) {
  const c = document.getElementById("map"), x = c.getContext("2d");
  x.fillStyle = "#2e7d32"; x.fillRect(0, 0, 196, 196);
  x.strokeStyle = "#4fc3f7"; x.lineWidth = 7; x.beginPath();
  for (let i = 0; i <= 10; i++) { const px = 98 + Math.sin(i * 0.9) * 42; i ? x.lineTo(px, i * 20) : x.moveTo(px, 0); }
  x.stroke();
  for (const v of world.villages) {
    x.fillStyle = v.lit ? "#ffd54f" : "#546e7a";
    x.beginPath(); x.arc(v.x / 3800 * 196, 196 - v.y / 3400 * 196, 6, 0, 7); x.fill();
  }
  x.fillStyle = "#ff1744"; x.beginPath();
  x.arc(state.x / 3800 * 196, 196 - state.y / 3400 * 196, 7, 0, 7); x.fill();
  x.strokeStyle = "#fff"; x.lineWidth = 2; x.stroke();
}
