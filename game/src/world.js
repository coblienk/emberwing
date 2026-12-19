// EMBERWING world data: every count in the title is generated here, honestly.
const BIOMES = [
  { name: "Ember Meadows", ground: "#58b368", dark: "#3d8b4f", accent: "#ffd166" },
  { name: "Riverlight Delta", ground: "#3fa7c4", dark: "#2b7f9e", accent: "#b8f1ff" },
  { name: "Sunset Dunes", ground: "#e8a34c", dark: "#c47b2d", accent: "#fff0c2" },
  { name: "Pinecrest Highlands", ground: "#2e7d5b", dark: "#1f5c42", accent: "#c8ffd8" },
  { name: "Violet Vineyards", ground: "#8e5bb5", dark: "#6c3f94", accent: "#f3d1ff" },
  { name: "Frost Lantern Flats", ground: "#cfe8f5", dark: "#9fc6dd", accent: "#ffffff" },
];
const VILLAGE_NAMES = ["Amberford","Briar Hollow","Cinder Bay","Dawnmarket","Eldermere","Fable Creek","Glowhaven","Harbor of Moths","Ivy Crossing","Juniper Row","Kettle Town","Lantern Falls"];
const RIVAL_NAMES = ["Captain Pico","Mira Swift","Old Tomas","Zed Larkspur","Nia Nightwind","Baron Breeze","Sister Sol","Kit Kestrel","Mama Monsoon"];
const BADGE_KINDS = ["Ring Runner","Village Lighter","Dawn Beater","Storm Rider","Greased Landing","Cargo Keeper"];
const BADGE_TIERS = ["Bronze","Silver","Gold","Ember","Solar","Legend"];

function seededRandom(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

function buildWorld() {
  const rnd = seededRandom(20261219);
  const villages = VILLAGE_NAMES.map((name, i) => ({
    name, x: (i % 4) * 900 + 300 + rnd() * 300, y: Math.floor(i / 4) * 1100 + 500 + rnd() * 300,
    biome: i % BIOMES.length, lit: i < 8, houses: 9 + Math.floor(rnd() * 14),
  }));
  const rings = Array.from({ length: 24 }, (_, i) => ({
    x: 200 + rnd() * 3400, y: 200 + rnd() * 3000, alt: 700 + rnd() * 1400,
    r: 90 + rnd() * 70, threaded: i < 17, hue: [28, 45, 160, 200, 280, 340][i % 6],
  }));
  const badges = [];
  for (const kind of BADGE_KINDS) for (const tier of BADGE_TIERS)
    badges.push({ kind, tier, earned: badges.length < 21 });
  const rivals = RIVAL_NAMES.map((name, i) => ({ name, score: 21400 - i * 1730, villages: 11 - Math.floor(i / 2) }));
  const storms = Array.from({ length: 4 }, (_, i) => ({ x: 600 + i * 850, y: 700 + (i % 3) * 900, r: 420 }));
  return { villages, rings, badges, rivals, storms };
}

function routeMissions(world) {
  return world.villages.map((v, i) => ({
    label: (v.lit ? "✓ " : i === 8 ? "➤ " : "○ ") + v.name + " · " + BIOMES[v.biome].name,
    cls: v.lit ? "done" : i === 8 ? "now" : "",
  }));
}
