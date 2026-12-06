// Sunday 6 December 2026 - one-image world news summary.
// Node 22, standard library only, no network, deterministic output.
import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { join } from "node:path";

const W = 1024, H = 1024;
const px = new Uint8Array(W * H * 3);

function hex(c) {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function setPx(x, y, col) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2];
}
function blendPx(x, y, col, a) {
  x = Math.round(x); y = Math.round(y);
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = px[i] * (1 - a) + col[0] * a;
  px[i + 1] = px[i + 1] * (1 - a) + col[1] * a;
  px[i + 2] = px[i + 2] * (1 - a) + col[2] * a;
}
function rect(x, y, w, h, c) {
  const col = hex(c);
  for (let j = Math.max(0, Math.round(y)); j < Math.min(H, Math.round(y + h)); j++)
    for (let i = Math.max(0, Math.round(x)); i < Math.min(W, Math.round(x + w)); i++) setPx(i, j, col);
}
function frame(x, y, w, h, c, t = 1) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function circle(cx, cy, r, c, a = 1) {
  const col = hex(c);
  for (let j = Math.floor(cy - r); j <= cy + r; j++)
    for (let i = Math.floor(cx - r); i <= cx + r; i++)
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) {
        if (a >= 1) setPx(i, j, col); else blendPx(i, j, col, a);
      }
}
function ring(cx, cy, r, c, t = 1.6) {
  const col = hex(c);
  const steps = Math.max(24, Math.floor(r * 10));
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * Math.PI * 2;
    for (let k = -t / 2; k <= t / 2; k += 0.7)
      setPx(cx + Math.cos(a) * (r + k), cy + Math.sin(a) * (r + k), col);
  }
}
function line(x1, y1, x2, y2, c, t = 1.4) {
  const col = hex(c);
  const d = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  const steps = Math.ceil(d * 2);
  const r = t / 2;
  for (let s = 0; s <= steps; s++) {
    const x = x1 + ((x2 - x1) * s) / steps;
    const y = y1 + ((y2 - y1) * s) / steps;
    for (let j = -r; j <= r; j += 0.8)
      for (let i = -r; i <= r; i += 0.8) setPx(x + i, y + j, col);
  }
}
function poly(points, c, a = 1) {
  const col = hex(c);
  let minY = 1e9, maxY = -1e9;
  for (const p of points) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
  for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(H - 1, maxY); y++) {
    const xs = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y))
        xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
    }
    xs.sort((m, n) => m - n);
    for (let k = 0; k + 1 < xs.length; k += 2)
      for (let x = Math.round(xs[k]); x <= xs[k + 1]; x++) {
        if (a >= 1) setPx(x, y, col); else blendPx(x, y, col, a);
      }
  }
}

// ---- hand-drawn vector font on a 4 x 6 grid (uppercase) ----
const GLYPH = {
  A: "0,6 2,0 4,6;1,4 3,4", B: "0,0 0,6;0,0 3,0 4,1.5 3,3 0,3;3,3 4,4.5 3,6 0,6",
  C: "4,1 2,0 0,2 0,4 2,6 4,5", D: "0,0 0,6;0,0 2.5,0 4,2 4,4 2.5,6 0,6",
  E: "4,0 0,0 0,6 4,6;0,3 3,3", F: "4,0 0,0 0,6;0,3 3,3",
  G: "4,1 2,0 0,2 0,4 2,6 4,6 4,3.5 2.5,3.5", H: "0,0 0,6;4,0 4,6;0,3 4,3",
  I: "1,0 3,0;2,0 2,6;1,6 3,6", J: "4,0 4,5 3,6 1,6 0,5",
  K: "0,0 0,6;4,0 0,3.5;1.2,2.6 4,6", L: "0,0 0,6 4,6",
  M: "0,6 0,0 2,3 4,0 4,6", N: "0,6 0,0 4,6 4,0",
  O: "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0",
  P: "0,6 0,0 3,0 4,1.5 3,3 0,3", Q: "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0;2.5,4 4,6",
  R: "0,6 0,0 3,0 4,1.5 3,3 0,3;2,3 4,6",
  S: "4,1 2,0 0,1 0,2.5 4,3.5 4,5 2,6 0,5", T: "0,0 4,0;2,0 2,6",
  U: "0,0 0,5 1,6 3,6 4,5 4,0", V: "0,0 2,6 4,0",
  W: "0,0 1,6 2,2 3,6 4,0", X: "0,0 4,6;4,0 0,6",
  Y: "0,0 2,3 4,0;2,3 2,6", Z: "0,0 4,0 0,6 4,6",
  "0": "1,0 3,0 4,1 4,5 3,6 1,6 0,5 0,1 1,0;0.5,5.5 3.5,0.5",
  "1": "1,1 2.5,0 2.5,6;1,6 4,6",
  "2": "0,1 1,0 3,0 4,1 4,2 0,6 4,6",
  "3": "0,1 2,0 4,1 3,3 1,3;3,3 4,5 2,6 0,5",
  "4": "3,6 3,0 0,4 4,4",
  "5": "4,0 0,0 0,3 3,3 4,4 3,6 0,5",
  "6": "4,1 2,0 0,2 0,5 2,6 4,5 4,3.5 2,3 0,4",
  "7": "0,0 4,0 2,6",
  "8": "1,0 3,0 4,1 3,3 1,3 0,1 1,0;1,3 3,3 4,5 3,6 1,6 0,5 1,3",
  "9": "0,5 2,6 4,4 4,1 2,0 0,1 0,2.5 2,3 4,2",
  ".": "2,6 2.1,6", ",": "2.4,5 2,6.4", ":": "2,1.6 2.1,1.6;2,5 2.1,5",
  ";": "2,1.6 2.1,1.6;2.4,4.6 2,6.2", "'": "2.4,0 2,1.6",
  '"': "1.2,0 1,1.6;3,0 2.8,1.6", "-": "0.5,3 3.5,3", "/": "0.5,6 3.5,0",
  "+": "2,1 2,5;0.5,3 3.5,3", "%": "0.5,0.5 1.5,0.5 1.5,2 0.5,2 0.5,0.5;3.5,6 0.5,0;2.5,4 3.5,4 3.5,5.5 2.5,5.5 2.5,4",
  "$": "4,1 2,0 0,1 0,2.5 4,3.5 4,5 2,6 0,5;2,-0.4 2,6.4",
  "(": "3,0 1,2 1,4 3,6", ")": "1,0 3,2 3,4 1,6",
  "!": "2,0 2,4;2,5.8 2.1,5.8", "?": "0,1 1,0 3,0 4,1 2,3 2,4;2,5.8 2.1,5.8",
  "&": "4,6 1,3 3,0 1,0 0,2 4,5", "|": "2,0 2,6",
  ">": "0.5,1 3.5,3 0.5,5", "<": "3.5,1 0.5,3 3.5,5", "=": "0.5,2 3.5,2;0.5,4 3.5,4",
  "*": "2,0 2,6;0,1.5 4,4.5;4,1.5 0,4.5",
};
function textW(s, h) { return s.length * h * 0.62; }
function text(x, y, s, h, c, bold = false) {
  s = String(s).toUpperCase();
  const gw = h * 0.52, adv = h * 0.62;
  const t = Math.max(1.0, h * 0.105) * (bold ? 1.3 : 1);
  for (let n = 0; n < s.length; n++) {
    const g = GLYPH[s[n]];
    if (!g) continue;
    const ox = x + n * adv;
    for (const stroke of g.split(";")) {
      const pts = stroke.trim().split(" ").map((p) => {
        const [a, b] = p.split(",").map(Number);
        return [ox + (a / 4) * gw, y + (b / 6) * h];
      });
      if (pts.length === 1) circle(pts[0][0], pts[0][1], t * 0.8, c);
      for (let i = 0; i + 1 < pts.length; i++)
        line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], c, t);
      if (pts.length === 2 && pts[0][0] === pts[1][0] && Math.abs(pts[0][1] - pts[1][1]) < 1)
        circle(pts[0][0], pts[0][1], t * 0.85, c);
    }
  }
  return x + s.length * adv;
}
function textC(cx, y, s, h, c, bold = false) { text(cx - textW(s, h) / 2, y, s, h, c, bold); }
function wrap2(s, maxChars) {
  if (s.length <= maxChars) return [s];
  const words = s.split(" ");
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "), b = words.slice(i).join(" ");
    const score = Math.max(a.length, b.length);
    if (!best || score < best.score) best = { a, b, score };
  }
  return [best.a, best.b];
}
function wrapN(s, maxChars) {
  const lines = []; let cur = "";
  for (const w of s.split(" ")) {
    if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}

// ---- palette ----
const BG = "#0a0f1e", PANEL = "#141b31", PANEL2 = "#10172a", INK = "#f2f0e6",
  MUT = "#a9b2c8", DIM = "#6e7892", AMBER = "#ffb340", RED = "#ff5a4e",
  TEAL = "#2fd4c4", BLUE = "#4ea8ff", GREEN = "#7ee081", PURPLE = "#c792ff";
const BADGE = { OFFICIAL: BLUE, CONFIRMED: GREEN, REPORTED: AMBER, CLAIM: RED };
function badge(x, y, kind) {
  const w = textW(kind, 8) + 8;
  rect(x, y, w, 12, BADGE[kind]);
  text(x + 4, y + 2, kind, 8, "#0a0f1e", true);
  return w;
}

rect(0, 0, W, H, BG);
// subtle dotted backdrop
for (let y = 6; y < H; y += 14)
  for (let x = 6; x < W; x += 14) setPx(x, y, hex("#131b33"));

// ================= MASTHEAD =================
rect(0, 0, W, 68, "#0d1428");
rect(0, 66, W, 2, AMBER);
text(14, 6, "SUNDAY 6 DECEMBER 2026", 34, INK, true);
text(15, 46, "44 DATED STORIES | 14 REGIONS | EVERY STORY DATE-AUDITED", 12.5, AMBER, true);
// badge legend, top right
const legend = [
  ["OFFICIAL", "NAMED AUTHORITY"], ["CONFIRMED", "2+ OUTLETS"],
  ["REPORTED", "1 CREDIBLE OUTLET"], ["CLAIM", "UNVERIFIED, 1 SIDE"],
];
legend.forEach(([k, d], i) => {
  const x = 566 + (i % 2) * 232, y = 10 + Math.floor(i / 2) * 27;
  const bw = badge(x, y, k);
  text(x + bw + 7, y + 1.5, d, 9.5, MUT);
});
text(566, 56, "BADGE = HOW SURE THE REPORTING IS", 9.5, DIM, true);

// ================= HEROES =================
function heroBox(x, y, w, h, accent) {
  rect(x, y, w, h, PANEL);
  frame(x, y, w, h, "#2a3557", 1);
  rect(x, y, w, 3, accent);
}
// H1 Gaza, double width
heroBox(8, 72, 504, 132, RED);
{
  const x = 8, y = 72;
  // night sky + skyline silhouette
  rect(x + 2, y + 3, 500, 56, "#1a1430");
  circle(x + 452, y + 20, 11, "#e8e4cf");
  circle(x + 447, y + 17, 10, "#1a1430");
  const buildings = [18, 58, 96, 140, 186, 232, 276, 322, 366, 410, 452];
  const heights = [30, 42, 24, 48, 34, 52, 28, 44, 36, 26, 40];
  buildings.forEach((bx, i) => {
    rect(x + bx, y + 59 - heights[i], 34, heights[i], "#070a16");
    for (let wy = y + 63 - heights[i]; wy < y + 54; wy += 8)
      for (let wx = x + bx + 5; wx < x + bx + 30; wx += 9)
        if ((wx * 7 + wy * 13) % 5 !== 0) rect(wx, wy, 3, 4, "#ffd98a");
  });
  // strike flash + smoke over one building
  const fx = x + 249, fy = y + 16;
  circle(fx, fy, 17, "#ff8a3c", 0.55);
  circle(fx, fy, 10, "#ffc46b", 0.9);
  circle(fx, fy, 5, "#fff3d6");
  for (let a = 0; a < 10; a++) {
    const ang = (a / 10) * Math.PI * 2;
    line(fx, fy, fx + Math.cos(ang) * 30, fy + Math.sin(ang) * 20, "#ffb340", 2);
  }
  circle(fx + 26, fy - 8, 9, "#8a8fa8", 0.5);
  circle(fx + 42, fy - 13, 12, "#767c96", 0.4);
  line(fx - 70, y + 6, fx - 8, fy - 4, "#ff5a4e", 2);
  rect(x + 10, y + 8, 30, 20, RED);
  textC(x + 25, y + 12, "1", 13, "#ffffff", true);
  text(x + 48, y + 9, "GAZA", 13, INK, true);
  badge(x + 100, y + 9, "CONFIRMED");
  text(x + 12, y + 64, "HAMAS MILITARY CHIEF KILLED", 21, INK, true);
  text(x + 12, y + 90, "ISRAEL KILLS NAFEZ SBEIH IN OVERNIGHT STRIKE ON GAZA CITY", 12.5, MUT);
  text(x + 12, y + 105, "APARTMENT BLOCK; HOSPITAL: MULTIPLE DEAD. BOTH SIDES CONFIRM.", 12.5, MUT);
  text(x + 12, y + 119, "OVERNIGHT, ~00:00 UTC", 10.5, AMBER, true);
}
// H2 Reko Diq
heroBox(518, 72, 248, 132, AMBER);
{
  const x = 518, y = 72;
  rect(x + 2, y + 3, 244, 56, "#241a10");
  circle(x + 210, y + 18, 10, "#ffb340");
  poly([[x + 2, y + 59], [x + 60, y + 18], [x + 118, y + 59]], "#4a3220");
  poly([[x + 86, y + 59], [x + 150, y + 12], [x + 214, y + 59]], "#5d4028");
  poly([[x + 138, y + 22], [x + 150, y + 12], [x + 163, y + 23], [x + 156, y + 27], [x + 150, y + 23], [x + 144, y + 27]], "#e8e4cf");
  rect(x + 108, y + 44, 26, 15, "#070a16"); // mine mouth
  poly([[x + 112, y + 59], [x + 121, y + 47], [x + 130, y + 59]], "#000000");
  circle(x + 52, y + 54, 6, "#d98a4b"); circle(x + 190, y + 54, 6, "#ffd24b");
  rect(x + 10, y + 8, 30, 20, AMBER);
  textC(x + 25, y + 12, "2", 13, "#0a0f1e", true);
  text(x + 48, y + 9, "PAKISTAN", 13, INK, true);
  badge(x + 128, y + 9, "CONFIRMED");
  text(x + 12, y + 62, "8", 34, AMBER, true);
  text(x + 42, y + 66, "HOSTAGES DEAD", 16, INK, true);
  text(x + 42, y + 85, "AT REKO DIQ MINE", 13, INK, true);
  text(x + 12, y + 104, "1 AUS, 2 S AFRICANS, 5 PAKISTANIS;", 10, MUT);
  text(x + 12, y + 117, "7 ATTACKERS KILLED; BARRICK HALTS WORK", 9.8, MUT);
}
// H3 Ukraine
heroBox(772, 72, 244, 132, BLUE);
{
  const x = 772, y = 72;
  rect(x + 2, y + 3, 240, 56, "#0e1c33");
  // dam arc + water
  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    const dx = x + 30 + t * 184, dy = y + 34 + Math.sin(t * Math.PI) * 10;
    rect(dx, dy, 10, 25 - Math.sin(t * Math.PI) * 10, "#3d5a80");
  }
  rect(x + 2, y + 52, 240, 7, "#1d4e79");
  for (let i = 0; i < 12; i++) line(x + 12 + i * 20, y + 55, x + 22 + i * 20, y + 55, "#7fc4ff", 1.4);
  // drones
  [[52, 14], [120, 9], [186, 16]].forEach(([dx, dy]) => {
    line(x + dx - 8, y + dy - 5, x + dx + 8, y + dy + 5, "#cfe6ff", 1.8);
    line(x + dx + 8, y + dy - 5, x + dx - 8, y + dy + 5, "#cfe6ff", 1.8);
    circle(x + dx, y + dy, 2.6, RED);
    line(x + dx, y + dy + 4, x + dx - 6, y + dy + 16, "#ff8a7a", 1.4);
  });
  rect(x + 10, y + 8, 30, 20, BLUE);
  textC(x + 25, y + 12, "3", 13, "#0a0f1e", true);
  text(x + 48, y + 9, "UKRAINE", 13, INK, true);
  badge(x + 122, y + 9, "REPORTED");
  text(x + 12, y + 62, "12", 34, BLUE, true);
  text(x + 62, y + 66, "DEAD IN STRIKES", 15, INK, true);
  text(x + 62, y + 85, "DRONES + MISSILES", 12, INK, true);
  text(x + 12, y + 104, "KANIV DNIPRO DAM A MAIN TARGET;", 11, MUT);
  text(x + 12, y + 117, "TOWN'S ONLY DNIPRO ROAD CLOSED.", 11, MUT);
}

// ================= WORLD MAP + PIN LEGEND =================
const MAP = { x: 8, y: 208, w: 628, h: 148 };
rect(MAP.x, MAP.y, MAP.w, MAP.h, "#0c1526");
frame(MAP.x, MAP.y, MAP.w, MAP.h, "#2a3557", 1);
text(MAP.x + 10, MAP.y + 6, "WHERE IT HAPPENED - PINS 1-44", 12, AMBER, true);
const LAND = [
  // North America
  [[-168, 66], [-140, 70], [-125, 72], [-110, 68], [-95, 69], [-85, 66], [-80, 62], [-78, 58], [-65, 50], [-60, 46], [-70, 42], [-74, 39], [-76, 35], [-81, 31], [-81, 25], [-84, 30], [-89, 30], [-94, 29], [-97, 26], [-97, 22], [-94, 18], [-90, 21], [-87, 21], [-88, 16], [-83, 9], [-79, 9], [-83, 15], [-92, 15], [-97, 16], [-102, 18], [-105, 20], [-110, 24], [-114, 29], [-117, 33], [-122, 37], [-124, 46], [-130, 55], [-145, 60], [-160, 58], [-168, 66]],
  // South America
  [[-79, 9], [-72, 12], [-64, 10], [-52, 5], [-44, -3], [-35, -8], [-39, -13], [-40, -21], [-48, -26], [-52, -33], [-58, -39], [-62, -41], [-65, -45], [-67, -50], [-69, -54], [-71, -54], [-74, -50], [-73, -44], [-73, -37], [-71, -30], [-70, -20], [-70, -18], [-75, -15], [-79, -8], [-81, -4], [-80, 1], [-77, 4], [-79, 9]],
  // Africa
  [[-6, 35], [10, 37], [11, 34], [20, 32], [30, 31], [32, 31], [35, 28], [38, 22], [40, 15], [43, 12], [48, 11], [51, 12], [51, 10], [48, 5], [42, -2], [40, -10], [40, -16], [36, -20], [33, -26], [28, -33], [20, -35], [17, -32], [15, -27], [12, -18], [13, -12], [9, -1], [9, 4], [4, 6], [-2, 5], [-8, 5], [-13, 8], [-17, 15], [-17, 21], [-16, 24], [-13, 28], [-9, 31], [-6, 35]],
  // Europe
  [[-9, 37], [-9, 43], [-2, 44], [-5, 48], [0, 49], [2, 51], [5, 53], [8, 54], [8, 57], [12, 56], [18, 56], [21, 55], [24, 58], [28, 59], [30, 60], [28, 66], [32, 70], [45, 68], [60, 69], [60, 60], [50, 55], [48, 50], [40, 47], [38, 47], [33, 46], [28, 45], [23, 40], [22, 37], [19, 40], [15, 38], [16, 40], [12, 44], [8, 44], [3, 43], [3, 42], [0, 39], [-2, 37], [-9, 37]],
  // Asia / Middle East
  [[28, 41], [36, 36], [36, 36], [42, 37], [48, 30], [50, 26], [55, 24], [59, 22], [61, 25], [66, 25], [72, 20], [73, 16], [76, 10], [80, 13], [80, 15], [84, 19], [88, 22], [92, 21], [94, 17], [98, 16], [100, 7], [103, 1], [104, 8], [107, 12], [109, 15], [106, 20], [110, 20], [114, 22], [118, 25], [121, 28], [122, 31], [120, 34], [122, 38], [126, 38], [129, 33], [127, 40], [130, 42], [132, 43], [137, 46], [141, 50], [142, 54], [150, 60], [156, 52], [162, 58], [170, 66], [178, 65], [178, 70], [150, 70], [120, 73], [100, 77], [80, 73], [66, 69], [60, 69], [50, 60], [48, 50], [44, 47], [40, 43], [36, 42], [30, 46], [28, 41]],
  // Arabia (overdrawn detail)
  [[35, 29], [39, 21], [43, 12], [45, 12], [52, 15], [55, 17], [59, 22], [57, 26], [52, 25], [50, 29], [48, 30], [42, 37], [36, 36], [35, 29]],
  // Australia
  [[113, -22], [114, -28], [115, -34], [118, -35], [124, -33], [130, -32], [132, -32], [135, -35], [138, -36], [140, -38], [145, -38], [147, -38], [150, -37], [153, -30], [153, -26], [151, -24], [149, -20], [146, -19], [143, -15], [142, -11], [142, -14], [141, -17], [136, -15], [136, -12], [132, -11], [130, -13], [126, -14], [122, -17], [118, -20], [113, -22]],
];
function mapXY(lon, lat) {
  return [
    MAP.x + 8 + ((lon + 180) / 360) * (MAP.w - 16),
    MAP.y + 24 + ((82 - lat) / 140) * (MAP.h - 32),
  ];
}
function inPoly(lon, lat, polyPts) {
  let inside = false;
  for (let i = 0, j = polyPts.length - 1; i < polyPts.length; j = i++) {
    const [xi, yi] = polyPts[i], [xj, yj] = polyPts[j];
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
      inside = !inside;
  }
  return inside;
}
for (let lat = 78; lat >= -56; lat -= 3.4) {
  for (let lon = -178; lon <= 178; lon += 1.8) {
    if (LAND.some((p) => inPoly(lon, lat, p))) {
      const [x, y] = mapXY(lon, lat);
      circle(x, y, 1.55, "#40659e");
    }
  }
}
// island dots: UK, Japan, Indonesia, NZ, Madagascar, Azores, Cyprus, Sri Lanka
[[-3, 54], [138, 37], [141, 40], [107, -7], [112, -7], [120, -2], [131, -3], [147, -9],
 [172, -41], [176, -38], [47, -19], [-28, 38], [33, 35], [81, 8], [122, 13], [121, 16],
].forEach(([lon, lat]) => {
  const [x, y] = mapXY(lon, lat);
  circle(x, y, 2.2, "#33507e");
});
// pins: [story, lon, lat] - display positions spread for legibility
const PINS = [
  [1, 31, 28], [2, 63, 30], [3, 31, 50], [4, 57, 27], [5, 61, 22], [6, -7, 55],
  [7, 37, 32], [8, -15, 14], [9, 9, 10], [10, 24, 1], [11, 25, 13], [12, 34, 38],
  [13, 1, 46], [14, 4, 57], [15, -98, 39], [16, -3, 50], [17, 7, 51], [18, 54, 20],
  [19, -77, 42], [20, 13, 43], [21, 50, 33], [22, -74, 36], [23, 151, -30],
  [24, 145, -40], [25, 134, -25], [26, 141, -33], [27, 81, 5], [28, 102, 3],
  [29, -79, -1], [30, -28, 39], [31, 110, -10], [32, 104, -6], [33, -52, -16],
  [34, 51, 24], [35, 45, 15], [36, 42, 36], [37, 29, -5], [38, 115, 14],
  [39, 47, -20], [40, 174, -42], [41, 16, 40], [42, 10, 49], [43, 118, -4], [44, 139, 38],
];
for (const [n, lon, lat] of PINS) {
  const [x, y] = mapXY(lon, lat);
  const col = n <= 3 ? RED : AMBER;
  circle(x, y, 7, col);
  ring(x, y, 7, "#0a0f1e", 1.2);
  textC(x, y - 3.6, String(n), 7.6, "#0a0f1e", true);
}
// pin legend
const LEG = { x: 642, y: 208, w: 374, h: 148 };
rect(LEG.x, LEG.y, LEG.w, LEG.h, PANEL2);
frame(LEG.x, LEG.y, LEG.w, LEG.h, "#2a3557", 1);
text(LEG.x + 10, LEG.y + 6, "PIN LEGEND", 12, AMBER, true);
const PLACES = [
  "GAZA", "REKO DIQ", "UKRAINE", "HORMUZ", "FUJAIRAH", "BRITAIN", "ISRAEL",
  "GAMBIA", "NIGERIA", "DR CONGO", "SUDAN", "N CYPRUS", "FRANCE", "BRITAIN",
  "USA TECH", "BRITAIN", "ENGLAND", "ABU DHABI", "USA", "ITALY", "IRAN",
  "NEW YORK", "BONDI", "NAROOMA", "AUSTRALIA", "S AUSTRALIA", "SRI LANKA",
  "MALAYSIA", "ECUADOR", "AZORES", "MALANG", "BANDUNG", "BRAZIL", "QATAR",
  "YEMEN/SAUDI", "LEBANON", "UVIRA", "S CHINA SEA", "MADAGASCAR", "NEW ZEALAND",
  "VATICAN", "CHANNEL", "INDONESIA", "JAPAN",
];
PLACES.forEach((p, i) => {
  const col = Math.floor(i / 15), row = i % 15;
  const x = LEG.x + 10 + col * 122, y = LEG.y + 23 + row * 8.1;
  text(x, y, String(i + 1), 8.0, AMBER, true);
  text(x + 17, y, p, 8.0, MUT);
});

// ================= DAY IN NUMBERS =================
rect(8, 360, 1008, 42, "#171106");
frame(8, 360, 1008, 42, "#5a4318", 1);
text(16, 364, "THE DAY IN NUMBERS", 12, AMBER, true);
text(190, 365, "KEY FIGURES FROM THE 44 STORIES BELOW", 10.5, MUT);
const NUMS = [
  "8 DEAD REKO DIQ", "12 DEAD UKRAINE", "5 TANKERS (CLAIM)", "30+ DEAD PLATEAU",
  "1.5M ACCOUNTS CUT", "67,000 TRAINED", "227,642 VOTERS", "7.65 GW STORAGE",
  "45C S AUSTRALIA", "120 SCAM ARRESTS", "3-0 / 7-0 LIONESSES", "47 OF 120 SEATS",
  "$194BN PORTFOLIO", "20,000 TENTS FLOODED",
];
NUMS.forEach((s, i) => {
  const col = i % 7, row = Math.floor(i / 7);
  const x = 16 + col * 144, y = 380 + row * 12;
  circle(x + 3, y + 5, 2.4, AMBER);
  text(x + 10, y, s, 10.6, INK, true);
});

// ================= STORY GRID (41 cards, grouped by region) =================
const STORIES = {
  4: ["HORMUZ", "CLAIM", RED, "IRAN GUARDS SAY 5 TANKERS ABLAZE; CAUSE UNCONFIRMED"],
  5: ["FUJAIRAH, UAE", "REPORTED", RED, "INDIAN TANKER, 33 CREW, HIT; FIRE OUT, CREW SAFE"],
  7: ["ISRAEL", "REPORTED", RED, "EISENKOT DEADLINE: 47 OF 120 SEATS, NEEDS 61"],
  18: ["ABU DHABI", "CONFIRMED", GREEN, "VERSTAPPEN FROM 5TH, 16 LAPS LEFT, WINS GRAND PRIX"],
  21: ["IRAN", "REPORTED", PURPLE, "WOMEN MAY RIDE MOTORCYCLES, ONLY IN HIJAB"],
  34: ["QATAR", "OFFICIAL", RED, "IRAN FM WARNS: STANDOFF VERY DANGEROUS"],
  35: ["YEMEN / SAUDI", "CLAIM", RED, "HOUTHIS THREATEN RIYADH TOWER + ARAMCO HQ"],
  36: ["LEBANON", "REPORTED", RED, "HEZBOLLAH CAMPAIGNS TO DEFEND ITS EXISTENCE"],
  6: ["BRITAIN", "CONFIRMED", BLUE, "ZELENSKY TALKS; INTERFLEX TRAINED 67,000 UKRAINIANS"],
  12: ["NORTHERN CYPRUS", "OFFICIAL", BLUE, "50 SEATS, 227,642 VOTERS, 407 CANDIDATES"],
  13: ["FRANCE", "OFFICIAL", BLUE, "HALVES TOURIST VISAS FOR RUSSIANS IN 2027, FM BARROT"],
  14: ["BRITAIN", "CONFIRMED", BLUE, "MI6: RUSSIA SABOTAGE, CYBER + COGNITIVE WARFARE"],
  16: ["BRITAIN", "OFFICIAL", TEAL, "OFGEM APPROVES LONG STORAGE: UP TO 7.65 GW ADDED"],
  17: ["ENGLAND", "CONFIRMED", GREEN, "LIONESSES BEAT UKRAINE 3-0, 7-0 AGG; WORLD CUP 2027"],
  20: ["ITALY", "REPORTED", BLUE, "LE PEN JOINS MELONI AT RIGHT-WING FESTIVAL"],
  30: ["AZORES, PORTUGAL", "REPORTED", TEAL, "SAO MIGUEL FLOODS: 5+ INJURED, DOZENS DISPLACED"],
  41: ["VATICAN", "OFFICIAL", PURPLE, "POPE CONDEMNS UKRAINE ATTACKS; AID GAZA'S 20,000 TENTS"],
  42: ["ENGLISH CHANNEL", "REPORTED", BLUE, "2 MEN HELD AFTER GIRL, 11, DIES IN CHANNEL CROSSING"],
  8: ["GAMBIA", "CONFIRMED", AMBER, "BARROW WINS 3RD TERM, NARROWLY BEATS DARBOE"],
  9: ["NIGERIA-PLATEAU", "REPORTED", AMBER, "30+ KILLED, 1,000+ HOMES BURNED IN 11 VILLAGES"],
  10: ["DR CONGO", "OFFICIAL", AMBER, "2 AID WORKERS KILLED; EBOLA 12,000+ CASES, 6,000+ DEAD"],
  11: ["SUDAN", "CLAIM", AMBER, "IL-76 REPORTEDLY DESTROYED AT RSF-HELD NYALA"],
  37: ["DR CONGO-UVIRA", "REPORTED", AMBER, "FIGHTING NEARS UVIRA; FAMILIES FLEE TO BURUNDI"],
  39: ["MADAGASCAR", "REPORTED", AMBER, "WARRANT FOR EX-PRESIDENT RAJOELINA: 5 BOEINGS TO IRAN"],
  15: ["USA / TECH", "REPORTED", PURPLE, "AI MODELS FOUND ENCRYPTION FLAWS; SAFEGUARDS TIGHTENED"],
  19: ["USA", "CONFIRMED", BLUE, "SCHUMER, ELECTED 1974, WON'T RUN IN 2028"],
  22: ["USA / NEW YORK", "REPORTED", PURPLE, "MARCH HONOURS IMMIGRANT CHEF KILLED IN SUBWAY"],
  29: ["ECUADOR", "REPORTED", TEAL, "FLOODS + LANDSLIDES: 1 DEAD, 3 MISSING, EL NINO"],
  33: ["BRAZIL", "REPORTED", BLUE, "5 JUSTICES BACK LAW TO CUT BOLSONARO'S 27-YEAR TERM"],
  23: ["BONDI, AUSTRALIA", "REPORTED", TEAL, "THOUSANDS MARK 1 YEAR SINCE SHOOTING; MAN, 32, HELD"],
  24: ["NAROOMA, AUS", "CONFIRMED", TEAL, "SURFER IN 20S KILLED IN SUSPECTED SHARK ATTACK"],
  25: ["AUSTRALIA", "CONFIRMED", PURPLE, "META REMOVED 1.5M UNDER-16 ACCOUNTS IN BAN'S 1ST YEAR"],
  26: ["SOUTH AUSTRALIA", "REPORTED", TEAL, "45C, FIRE AT TUNGKILLO; EXTREME BUSHFIRE RISK"],
  27: ["SRI LANKA", "REPORTED", AMBER, "120 ARRESTED IN SCAM RAID: 39 CHINESE, 79 VIETNAMESE"],
  28: ["MALAYSIA", "REPORTED", BLUE, "SEARCH FOR MH370 RESUMES, FAMILIES SAY"],
  31: ["MALANG, ID", "CONFIRMED", TEAL, "10M MARKET BALCONY FALLS BEFORE DAWN: 3+ DEAD, 1 HURT"],
  32: ["BANDUNG, ID", "REPORTED", BLUE, "PRABOWO OPENS UKRI CAMPUS BUILDING IN BANDUNG"],
  38: ["SOUTH CHINA SEA", "REPORTED", RED, "CHINA WATER-CANNONS PHILIPPINE VESSEL, MANILA SAYS"],
  43: ["INDONESIA", "REPORTED", TEAL, "$194BN PROJECT PORTFOLIO SHOWN TO INVESTORS"],
  44: ["JAPAN", "REPORTED", TEAL, "EVS PASS 5% OF NEW-CAR SALES FOR FIRST TIME"],
  40: ["NEW ZEALAND", "REPORTED", BLUE, "LABOUR WINS 2ND RECOUNT; SETBACK FOR PM LUXON"],
};
const ORDER = [4, 5, 7, 18, 21, 34, 35, 36, 6, 12, 13, 14, 16, 17, 20, 30, 41, 42,
  8, 9, 10, 11, 37, 39, 15, 19, 22, 29, 33, 23, 24, 25, 26, 27, 28, 31, 32, 38, 43, 44, 40];
const GX = 8, GY = 406, CW = 198.4, CH = 40, GAP = 4;
ORDER.forEach((n, i) => {
  const col = i % 5, row = Math.floor(i / 5);
  const x = GX + col * (CW + GAP), y = GY + row * (CH + 2);
  const [place, kind, accent, head] = STORIES[n];
  rect(x, y, CW, CH, row % 2 ? PANEL2 : PANEL);
  frame(x, y, CW, CH, "#242f4f", 1);
  rect(x, y, 4, CH, accent);
  rect(x + 7, y + 4, 22, 13, "#232f52");
  textC(x + 18, y + 6.5, String(n), 9.5, AMBER, true);
  text(x + 33, y + 5.5, place, 10, INK, true);
  badge(x + CW - textW(kind, 8) - 13, y + 4, kind);
  const lines = wrap2(head, 27);
  lines.forEach((ln, li) => text(x + 8, y + 19.5 + li * 12.5, ln, 11, "#dfe4f2"));
});
// filler cell: regions/fields covered
{
  const i = 41, col = i % 5, row = Math.floor(i / 5);
  const x = GX + col * (CW + GAP), y = GY + row * (CH + 2);
  rect(x, y, CW, CH, "#171106");
  frame(x, y, CW, CH, "#5a4318", 1);
  text(x + 8, y + 5, "14 REGIONS, 12 FIELDS", 11, AMBER, true);
  text(x + 8, y + 20, "WAR TO SPORT, TECH TO", 10.5, MUT);
  text(x + 8, y + 31, "CLIMATE, HEALTH, VOTES", 10.5, MUT);
}

// ================= TIMELINE (UTC) =================
rect(8, 788, 1008, 40, PANEL2);
frame(8, 788, 1008, 40, "#2a3557", 1);
text(16, 790, "SUNDAY IN UTC (REPORTED TIMES)", 11, AMBER, true);
const SINGOSARI = "SINGOSARI COLLAPSE 03:30 WIB = LOCAL SUNDAY";
text(1008 - textW(SINGOSARI, 9.5), 790.5, SINGOSARI, 9.5, MUT);
const TL = [
  ["00:00", "GAZA STRIKE", 0], ["02:58", "BONDI", 0], ["06:17", "HAMAS CHIEF", 0],
  ["07:05", "REKO DIQ, MI6", 0], ["10:11", "EISENKOT", 0], ["11:00", "ANGELUS", 0],
  ["12:53", "GAMBIA RESULT", 0], ["14:03", "META 1.5M", -6], ["15:35", "VERSTAPPEN", 0],
  ["16:08", "SCHUMER", 6], ["18:07", "ZELENSKY", 0],
];
line(24, 815.5, 1000, 815.5, "#3a4a78", 2);
TL.forEach(([t, label, dx], i) => {
  const [hh, mm] = t.split(":").map(Number);
  const x = 24 + ((hh + mm / 60) / 24) * 976;
  circle(x, 815.5, 3.2, AMBER);
  // one combined "time + event" label per point, centred on its dot and
  // alternating wholly above / below the line, so same-side neighbours are
  // two events apart and never collide (META/SCHUMER nudged apart by dx)
  const w = textW(t + " " + label, 8.6);
  const lx = Math.min(Math.max(x + dx - w / 2, 12), 1012 - w);
  const y = i % 2 === 0 ? 803 : 819;
  text(lx, y, t, 8.6, INK, true);
  text(lx + textW(t + " ", 8.6), y, label, 8.6, MUT);
});

// ================= DATE CHECK =================
rect(8, 832, 1008, 140, "#1d0f10");
frame(8, 832, 1008, 140, RED, 1.6);
text(16, 838, "DATE CHECK - NOT 6 DECEMBER, EXCLUDED BY AUDIT", 14, RED, true);
text(560, 840, "BIG STORIES KEPT OUT: WRONG DAY", 11, MUT, true);
const DROPPED = [
  "HASAN EXECUTION, FORT HOOD - SAT 5 DEC",
  "CHINA FUJIAN TUNNEL FIRE, 26 DEAD - FRI 4 DEC",
  "PAPUA RIOTS, 62-64 DEAD - 1-4 DEC",
  "US F-16 DOWN NEAR HORMUZ - FRI 4 DEC",
  "GAMBIA MARBLE VOTING - SAT 5 DEC (RESULT 6TH)",
  "MACHADO CONVOY STONED, VENEZUELA - SAT 5 DEC",
  "SAROV NUCLEAR BLAST, 5 DEAD - 4 DEC",
  "INDIA CENTRAL BANK +50BP TO 6% - 4 DEC",
  "NEPAL: 3,915 FLOOD-MISSING DECLARED DEAD - 3 DEC",
  "CHANNEL DEATHS - 4-5 DEC (ARRESTS ARE 6TH)",
  "GAZA TENT FLOODING FIRST REPORTED - 5 DEC",
  "MERCOSUR SUMMIT, MONTEVIDEO - FRI 4 DEC",
];
DROPPED.forEach((s, i) => {
  const col = Math.floor(i / 4), row = i % 4;
  const x = 18 + col * 338, y = 862 + row * 26;
  text(x, y, "X", 12, RED, true);
  const lines = wrap2(s, 46);
  lines.forEach((ln, li) => text(x + 16, y + li * 12, ln, 10.8, "#e8c9c4"));
});

// ================= FOOTER =================
rect(0, 976, W, 48, "#0d1428");
rect(0, 976, W, 2, AMBER);
text(14, 982, "SOURCES: BBC, AP, REUTERS, AL JAZEERA, VATICAN, WHO, ABC, NIKKEI ASIA, ANTARA, UKMTO, STRAITS TIMES", 11, MUT);
text(14, 997, "CLAIMS LABELLED CLAIM ARE UNVERIFIED ASSERTIONS BY ONE SIDE. EVERY STORY ABOVE HAPPENED OR WAS", 11, "#ffb9b0");
text(14, 1011, "FIRST REPORTED / DECIDED ON SUNDAY 6 DECEMBER 2026 (LOCAL). TIMES UTC UNLESS STATED.", 11, "#ffb9b0");

// ================= PNG ENCODER =================
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc(H * (1 + W * 3));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 3)] = 0; // filter: none
  Buffer.from(px.buffer, y * W * 3, W * 3).copy(raw, y * (1 + W * 3) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // colour type RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.png"), png);
console.log("wrote", join(outDir, "entry.png"), png.length, "bytes");
