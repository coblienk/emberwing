// EMBERWING flight model, missions, HUD wiring and the game loop.
const world = buildWorld();
const state = {
  x: 1500, y: 900, alt: 1240, speed: 148, heading: 0.73, bank: -0.14,
  fuel: 68, hull: 92, cargo: 7, score: 18450, clock: 277, flying: true, t: 0,
};
const keys = {};
addEventListener("keydown", e => { keys[e.key.toLowerCase()] = true; if (e.key === " ") e.preventDefault(); });
addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

// Touch steering for phones: hold left/right side to turn, upper/lower half to climb/descend, centre to boost.
const stageEl = document.getElementById("stage");
function touchKeys(e) {
  const r = stageEl.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  keys["arrowleft"] = x < 0.38; keys["arrowright"] = x > 0.62;
  keys[" "] = x >= 0.38 && x <= 0.62;
  keys["arrowup"] = y < 0.4; keys["arrowdown"] = y > 0.72;
}
stageEl.addEventListener("pointerdown", e => { if (e.pointerType === "touch") { touchKeys(e); e.preventDefault(); } });
stageEl.addEventListener("pointermove", e => { if (e.pointerType === "touch" && e.buttons) touchKeys(e); });
for (const ev of ["pointerup", "pointercancel"])
  stageEl.addEventListener(ev, () => { keys["arrowleft"] = keys["arrowright"] = keys["arrowup"] = keys["arrowdown"] = keys[" "] = false; });

function step(dt) {
  state.t += dt;
  if (!state.flying) return;
  const turn = (keys["arrowleft"] || keys["a"] ? -1 : 0) + (keys["arrowright"] || keys["d"] ? 1 : 0);
  state.heading += turn * dt * 0.55;
  state.bank += ((turn * 0.42 - 0.05) - state.bank) * dt * 4;
  if (keys["arrowup"]) state.alt += dt * 420;
  if (keys["arrowdown"]) state.alt -= dt * 420;
  if (keys["w"]) state.speed = Math.min(230, state.speed + dt * 46);
  if (keys["s"]) state.speed = Math.max(72, state.speed - dt * 46);
  const boost = keys[" "] && state.fuel > 1;
  const v = state.speed * (boost ? 1.55 : 1) * 2.4;
  state.x += Math.sin(state.heading) * v * dt;
  state.y += Math.cos(state.heading) * v * dt;
  state.alt = Math.max(180, Math.min(3200, state.alt + Math.sin(state.t * 0.7) * dt * 26));
  state.fuel = Math.max(0, state.fuel - dt * (boost ? 2.6 : 0.55));
  state.clock = Math.max(0, state.clock - dt);
  if (state.x < 80 || state.x > 3720) state.heading = -state.heading;
  if (state.y < 80 || state.y > 3320) state.heading = Math.PI - state.heading;
  state.x = Math.max(60, Math.min(3740, state.x));
  state.y = Math.max(60, Math.min(3340, state.y));
  for (const ring of world.rings) {
    if (!ring.threaded && Math.hypot(ring.x - state.x, ring.y - state.y) < ring.r && Math.abs(ring.alt - state.alt) < 260) {
      ring.threaded = true; state.score += 750; state.cargo = Math.min(12, state.cargo + 1);
      banner("RING THREADED! +750");
    }
  }
  for (const storm of world.storms)
    if (Math.hypot(storm.x - state.x, storm.y - state.y) < storm.r) state.hull = Math.max(5, state.hull - dt * 3);
  if (keys["enter"] && state.cargo > 0) {
    const dark = world.villages.find(v => !v.lit && Math.hypot(v.x - state.x, v.y - state.y) < 520);
    if (dark) { dark.lit = true; state.cargo--; state.score += 2500; banner(dark.name.toUpperCase() + " LIT! +2,500"); refreshPanels(); }
    keys["enter"] = false;
  }
}

let bannerTimer = 0;
function banner(text) {
  const b = document.getElementById("banner");
  b.textContent = text; b.style.display = "block"; bannerTimer = 3.2;
}

function refreshPanels() {
  document.getElementById("missions").innerHTML =
    routeMissions(world).map(m => `<div class="mission ${m.cls}">${m.label}</div>`).join("");
  document.getElementById("rivals").innerHTML =
    world.rivals.slice(0, 5).map((r, i) => `<div class="row"><span>${i + 1}. ${r.name}</span><b>${r.score.toLocaleString()}</b></div>`).join("") +
    `<div class="row" style="color:#ffd166"><span>6. YOU · Emberwing</span><b>${state.score.toLocaleString()}</b></div>`;
  document.getElementById("lit").textContent = world.villages.filter(v => v.lit).length + " / 12";
  document.getElementById("rings").textContent = world.rings.filter(r => r.threaded).length + " / 24";
}

function refreshHud() {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const deg = ((state.heading * 180 / Math.PI) % 360 + 360) % 360;
  document.getElementById("alt").textContent = Math.round(state.alt).toLocaleString() + " ft";
  document.getElementById("spd").textContent = Math.round(state.speed) + " kt";
  document.getElementById("hdg").textContent = String(Math.round(deg)).padStart(3, "0") + "° " + dirs[Math.round(deg / 45) % 8];
  document.getElementById("vsi").textContent = (keys["arrowup"] ? "+840" : keys["arrowdown"] ? "-760" : "+320") + " fpm";
  document.getElementById("cargo").textContent = state.cargo + " / 12";
  document.getElementById("cargoBar").style.width = state.cargo / 12 * 100 + "%";
  document.getElementById("fuel").textContent = Math.round(state.fuel) + "%";
  document.getElementById("fuelBar").style.width = state.fuel + "%";
  document.getElementById("hull").textContent = Math.round(state.hull) + "%";
  document.getElementById("hullBar").style.width = state.hull + "%";
  document.getElementById("score").textContent = state.score.toLocaleString();
  document.getElementById("clock").textContent =
    String(Math.floor(state.clock / 60)).padStart(2, "0") + ":" + String(Math.floor(state.clock % 60)).padStart(2, "0");
}

function buildCodex() {
  const colors = ["#8d6e63", "#90a4ae", "#ffb300", "#ff5722", "#fdd835", "#6a1b9a"];
  document.getElementById("codexGrid").innerHTML = world.badges.map((b, i) =>
    `<div class="cell" style="background:${b.earned ? colors[i % 6] : "#b0bec5"}">${b.earned ? "✦" : "○"} ${b.tier}<small>${b.kind}${b.earned ? " · earned" : " · locked"}</small></div>`).join("");
}

const cv = document.getElementById("cv"), ctx = cv.getContext("2d");
function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
  step(dt);
  drawSky(ctx, cv.width, cv.height, state.t);
  drawGround(ctx, state, world, cv.width, cv.height);
  drawVillagesAndRings(ctx, state, world, cv.width, cv.height, state.t);
  drawPlane(ctx, state, cv.width, cv.height, state.t);
  if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) document.getElementById("banner").style.display = "none"; }
  refreshHud(); drawMinimap(state, world);
  requestAnimationFrame(frame);
}

document.getElementById("startBtn").onclick = () => { state.flying = true; banner("EMBERWING AIRBORNE!"); };
const codexEl = document.getElementById("codex");
document.getElementById("codexBtn").onclick = () => codexEl.style.display = codexEl.style.display === "block" ? "none" : "block";
addEventListener("keydown", e => { if (e.key.toLowerCase() === "c") document.getElementById("codexBtn").click(); });

// Deterministic hot states for screenshots: ?demo=cover|codex|dawn
const demo = new URLSearchParams(location.search).get("demo");
if (demo === "codex") codexEl.style.display = "block";
if (demo === "dawn") { state.alt = 760; state.speed = 96; state.bank = 0.3; banner("FINAL APPROACH — LANTERN FALLS"); }
refreshPanels(); buildCodex(); refreshHud();
requestAnimationFrame(frame);
