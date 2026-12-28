/* =====================================================================
   Sites: the great landmarks of the country. Their ground, their plants
   and their buildings are fixed, the same in every world (?seed=N only
   changes the country between them). Round each one the generated land
   blends into the fixed ground over some hundreds of metres, along a
   ragged line, so nothing marks where one ends and the other begins.
   Each is joined to the tracks by a road of its own.
   ===================================================================== */

// rc: wholly fixed within this radius; rb: wholly generated beyond it. road: from the site out to where the generated tracks take over
// open: no walls or hedges beside its road within this of its middle (an open hill).
// over: a second road from the same start, on over the pass and down its far side to the nearest way there. It is laid once everything else is planned
// (WaysProto.farRoads), so nothing of the plan moves for it. flush: within this of its middle no way is worn down into a hollow (thin soil on rock)
// discR: found (it goes on the map) within this of its middle. stopR: a journey on which it was found stops once within this, in plain
// sight of it (measured by siteStopD: from stopAt where what one comes to see is not the middle, in local metres like the road)
const SITES = [
  { id: 'greywatch', name: 'Greywatch', kind: 'ruin', x: -2400, z: -2900, rc: 280, rb: 820, discR: 240, stopR: 90, bare: 110,
    blurb: 'the broken keep of Greywatch on its crag, abandoned since the Succession War',
    road: [[26, 26], [52, 50], [92, 82], [140, 112], [196, 140], [262, 168], [330, 202], [400, 246], [470, 300], [540, 360]] },
  { id: 'stones', name: 'the Ninefold Stones', kind: 'stones', x: 3600, z: -5600, rc: 300, rb: 860, discR: 200, stopR: 60, bare: 260, open: 300, // (on its hilltop; a journey up its road stops on the causeway over the ditch, all nine stones ahead)
    blurb: 'a ring of nine standing stones on a bare hilltop, older than any kingdom of the Bay',
    road: [[-14, 18], [-40, 52], [-80, 92], [-130, 128], [-196, 160], [-270, 196], [-344, 240], [-420, 290], [-500, 344]] },
  { id: 'mirrormere', name: 'Mirrormere', kind: 'hamlet', x: -4600, z: -8200, rc: 560, rb: 1050, discR: 330, stopR: 110, stopAt: [205, 0], wl: 96, // (its middle is the lake's: the hamlet stands along the eastern shore)
    blurb: 'a fishing hamlet on the shore of a still mountain lake',
    road: [[280, 0], [318, 22], [350, 58], [372, 104], [396, 158], [430, 214], [474, 268], [530, 322], [596, 372], [670, 420]] },
  { id: 'kestrel', name: 'Kestrel Tower', kind: 'tower', x: 1400, z: -11800, rc: 420, rb: 1100, discR: 260, stopR: 85, stopAt: [4, -9], bare: 430, open: 560, flush: 900, // (stopAt: its gate, across the road)
    blurb: 'an old watchtower whose gate and wall close the high pass between two peaks',
    over: [[14, 20], [9, 4.5], [4, -9], [-2.3, -28], [-9, -52], [-12, -90], [-4, -135], [12, -190], [26, -255], [24, -330], [6, -410], [-16, -490], [-24, -580], [-12, -670], [6, -760]],
    road: [[14, 20], [8, 70], [-6, 130], [-14, 200], [-6, 280], [12, 360], [24, 440], [20, 530], [4, 620], [-10, 720], [-4, 820]] },
  { id: 'gullscar', name: 'Gullscar Light', kind: 'light', x: 5400, z: 430, rc: 330, rb: 1100, discR: 260, stopR: 100, // (stopAt: the lighthouse, out on the point, below)
    blurb: 'the lighthouse on the Gullscar headland, which guides ships into the eastern bay',
    road: [[0, 130], [-10, 90], [-22, 50], [-40, 4], [-62, -50], [-80, -110], [-92, -180], [-96, -260], [-90, -340], [-70, -420]] },
];
for (const S of SITES) { S.road = S.road.map(([x, z]) => [S.x + x, S.z + z]); if (S.stopAt) S.stopAt = [S.x + S.stopAt[0], S.z + S.stopAt[1]]; if (S.over) S.over = S.over.map(([x, z]) => [S.x + x, S.z + z]); }

// the distance to a site's centre, warped so its edge is not a circle (fixed noise: the same in every world)
// a site laid along a line (S.box: its bounds, S.dist: its own distance) is told apart from the round ones
function siteOff(S, x, z, m) { const b = S.box; return b ? x < b[0] - m || x > b[2] + m || z < b[1] - m || z > b[3] + m : Math.abs(x - S.x) > m || Math.abs(z - S.z) > m; }
function siteDist(S, x, z) { const dx = x - S.x, dz = z - S.z, r = S.dist ? S.dist(x, z) : Math.hypot(dx, dz); if (r > S.rb + 260) return r; return r + 0.16 * S.rb * fbm(x / (S.rb * 0.6) + 31.7, z / (S.rb * 0.6), 2, 940 + S.x % 7); }
// how far a point lies from a landmark for finding it (discR): from its middle, or by its own measure (the ridge: from its crest)
function siteNearD(S, x, z) { return S.dist ? S.dist(x, z) : Math.hypot(x - S.x, z - S.z); }
// and for stopping a journey in sight of it (stopR): the same, or from what one comes to see (S.stopAt), or by a measure of its own (S.stopD: a town's, from its walls)
function siteStopD(S, x, z) { return S.stopD ? S.stopD(x, z) : S.stopAt ? Math.hypot(x - S.stopAt[0], z - S.stopAt[1]) : siteNearD(S, x, z); }
function siteW(S, x, z) { if (siteOff(S, x, z, S.rb + 260)) return 0; return 1 - smoothstep(S.rc, S.rb, siteDist(S, x, z)); }
// the site a point lies in (or nearest to), with how far its fixed ground holds there (0..1)
function siteAt(x, z) { let best = null, bw = 0; for (const S of SITES) { const w = siteW(S, x, z); if (w > bw) { bw = w; best = S; } } return best ? { S: best, w: bw } : null; }
function siteWeight(x, z) { let w = 0; for (const S of SITES) w = Math.max(w, siteW(S, x, z)); return w; }
// as siteWeight, but leaving out the sites whose country is farmed like any other (the towns: their own fields reach out over the plain)
function siteWild(x, z) { let w = 0; for (const S of SITES) if (!S.farmed) w = Math.max(w, siteW(S, x, z)); return w; }
// rivers are not planned through a site or the land blending into it
// (QUIET: the home country as it lies without the landmarks added after its plan was settled, S.quiet: what the plan compares itself with, so that it changes only near them)
let QUIET = 0;
function siteZone(x, z, m = 0) { for (const S of SITES) if (!(QUIET && S.quiet) && !siteOff(S, x, z, S.rb + m + 260) && siteDist(S, x, z) < S.rb + m) return true; return false; }

// a site's own colour for the ground (a multiplier), its own bare rock and wet mud (0..1)
function siteTint(x, z, h) { for (const S of SITES) if (S.tint && !siteOff(S, x, z, S.rb)) { const m = S.tint(x, z, h); if (m) return m; } return null; }
function siteRockAt(x, z, h) { let w = 0; for (const S of SITES) if (S.rock && !siteOff(S, x, z, S.rb)) w = Math.max(w, S.rock(x, z, h)); return w; }
// bare sand a site lays of its own, away from the beach (its dunes): how much, 0..1
function siteSand(x, z) { let w = 0; for (const S of SITES) if (S.sand && !siteOff(S, x, z, S.rb)) w = Math.max(w, S.sand(x, z)); return w; }

/* ---------------- the fixed ground ---------------- */
const angDiff = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return Math.abs(d); };
// Greywatch: a crag with cliffs on three sides and a long slope on the fourth (south-east), where the road climbs; rolling ground round it
function greywatchH(x, z) {
  const S = SITES[0], dx = x - S.x, dz = z - S.z, H0 = 46;
  const gentle = smoothstep(1.05, 0.25, angDiff(Math.atan2(dz, dx), Math.PI / 4));
  const r = Math.hypot(dx, dz) + 7 * fbm(x / 40, z / 40, 2, 901), re = r / lerp(1, 4.2, gentle);
  const t = clamp((re - 44) / 95, 0, 1), prof = 1 - smoothstep(0, 1, Math.pow(t, lerp(0.42, 0.9, gentle))); // sheer near the top on three sides, a long even ramp on the fourth
  let h = H0 + 54 * prof + 1.4 * fbm(x / 16, z / 16, 2, 902) * prof;
  h += (1 - 0.8 * prof) * (7 * fbm(x / 210, z / 210, 3, 903) + 2.5 * fbm(x / 55, z / 55, 2, 904));
  h -= 10 * smoothstep(260, 560, r) * smoothstep(-0.1, 0.5, fbm(x / 300 + 4, z / 300, 2, 906)); // a hollow or two in the land round about
  return h;
}
// the Ninefold Stones: a broad bare dome, its crown levelled for a henge: nine great stones in a ring (R from its middle), a ditch round them
// and a bank outside the ditch (each: centre, inner and outer half-width, depth or height; the bank's outer flank long, running on into the
// hill's own fall), broken by two causeways, one where the road comes in and one across from it. The dome keeps its place, its height and its
// foot; its top is widened (crown: how far out it stays level), so that the bank stands on the brow with its crest a little above the ring's
// floor: from within the ring it closes the skyline all round but at the causeways, and from below it marks the hilltop as made by hands, the
// stones' heads standing over it. The king stone stands outside, on a shoulder of the hill beside the way in (king: how far out, how many degrees off
// the way in, and the shoulder's height and reach), high enough that from within the ring most of it shows through the causeway. The home country
// was planned on the hilltop as it was (LEGACY: a narrow crown, no henge, no shoulder), so its plan stays as it was
const STONES = { R: 39, crown: 70, ditch: [57, 5, 6, 2.0], bank: [72, 7, 14, 3.4], king: [92, -7, 4.5, 16] };
STONES.gate = Math.atan2(SITES[1].road[1][1] - SITES[1].z, SITES[1].road[1][0] - SITES[1].x); // (the way in: the bearing of the road where it crosses the ditch and bank)
{ const a = STONES.gate + STONES.king[1] * Math.PI / 180; STONES.kingAt = [SITES[1].x + Math.cos(a) * STONES.king[0], SITES[1].z + Math.sin(a) * STONES.king[0]]; }
function stonesHenge(dx, dz) {
  const a = Math.atan2(dz, dx), rho = Math.hypot(dx, dz) * (1 + 0.006 * Math.sin(3 * a + 1) + 0.004 * Math.sin(5 * a + 2)); // (laid out by eye: not quite a circle)
  if (rho < 45 || rho > 100) return 0;
  const s = rho * Math.min(angDiff(a, STONES.gate), angDiff(a, STONES.gate + Math.PI)); // along the ring from the nearer causeway
  const bump = (c, hi, ho) => { const t = (rho - c) / (rho < c ? hi : ho); return t * t < 1 ? (1 - t * t) * (1 - t * t) : 0; };
  const [dc, di, dw, dd] = STONES.ditch, [bc, bi, bw, bh] = STONES.bank;
  return bh * bump(bc, bi, bw) * smoothstep(10, 18, s) - dd * bump(dc, di, dw) * smoothstep(9, 16, s); // (the ditch silted to a hollow, steeper on its inner side, the bank weathered to a round ridge; both ends rounded off at a causeway wide enough for the road)
}
function stonesH(x, z) {
  const S = SITES[1], dx = x - S.x, dz = z - S.z, rho = Math.hypot(dx, dz), wp = 10 * fbm(x / 80, z / 80, 2, 911), H0 = 70;
  // (the old hilltop: its radius warped by wp. Now: level some way beyond the ring (to crown less b), a round brow, then the old flanks, a little
  // steeper, down to the same foot. The ditch runs inside the brow and the bank along it)
  const C = LEGACY ? 0 : STONES.crown, t = rho - C, b = 8, soft = t > b ? t : t < -b ? 0 : (t + b) * (t + b) / (4 * b), rr = !C ? rho + wp : soft * 330 / (330 - C) + wp * smoothstep(0, 30, soft);
  const dome = Math.pow(Math.max(0, 1 - rr / 330), 1.7), crown = 1 - smoothstep(18, 40, rr); // concave flanks: the crown and its ring stand on the skyline from below
  const h = H0 + 58 * dome + crown * 0.3 * (1 - dome) + (1 - crown) * (5 * fbm(x / 170, z / 170, 3, 912) + 1.6 * fbm(x / 40, z / 40, 2, 913));
  const kd = C ? Math.hypot(x - STONES.kingAt[0], z - STONES.kingAt[1]) / STONES.king[3] : 1, knoll = kd < 1 ? STONES.king[2] * (1 - kd * kd) * (1 - kd * kd) : 0;
  return C ? h + crown * 0.5 * fbm(x / 45, z / 45, 2, 914) + stonesHenge(dx, dz) + knoll : h;
}
// the henge's turf: a little paler along the bank's crest, deep green in the damp of the ditch (both shaded in over several metres, so the
// ground's 4 m grid draws few teeth along them); browner where feet have gone round the ring from stone to stone, dark and rank at each
// stone's foot (S.feet, laid by the build: x, z, reach); no rock shows on their slopes
function stonesTint(x, z) { const S = SITES[1], dx = x - S.x, dz = z - S.z; if (LEGACY || Math.abs(dx) > 102 || Math.abs(dz) > 102) return null;
  const e = stonesHenge(dx, dz), w = e > 0 ? smoothstep(0.3, 3.4, e) : smoothstep(0.2, 2.6, -e), m = !e ? [1, 1, 1] : e > 0 ? [lerp(1, 1.05, w), lerp(1, 1.05, w), lerp(1, 0.95, w)] : [lerp(1, 0.84, w), lerp(1, 0.95, w), lerp(1, 0.84, w)];
  const tr = 0.08 * (1 - smoothstep(2, 7, Math.abs(Math.hypot(dx, dz) - STONES.R))); let fd = 0;
  for (const [fx, fz, fr] of S.feet || []) { const d = Math.hypot(x - fx, z - fz); if (d < fr + 4) fd = Math.max(fd, 1 - smoothstep(fr, fr + 4, d)); }
  return [m[0] * (1 - 0.4 * tr - 0.15 * fd), m[1] * (1 - tr - 0.08 * fd), m[2] * (1 - 1.4 * tr - 0.17 * fd)]; }
function stonesTurf(x, z) { const S = SITES[1]; return Math.hypot(x - S.x, z - S.z) < 120; }
function stonesOpen(x, z) { const S = SITES[1]; return Math.hypot(x - S.x, z - S.z) < S.open; }
// noCut: no raw earth shows where its way is cut into the slope (turf to the wheel ruts); path: within this of its middle the way goes on as a
// path worn in the turf, not a cart track
Object.assign(SITES[1], { tint: stonesTint, noRock: stonesTurf, noCut: stonesOpen, path: 64 });
// a hollow way comes up out of its cutting before it reaches a landmark's path (S.path): no groove through the causeway of a henge
function siteWayFade(x, z) { for (const S of SITES) if (S.path || S.flush) { const d = Math.hypot(x - S.x, z - S.z); const r = S.path || S.flush; if (d < r + 45) return smoothstep(r + 10, r + 45, d); } return 1; }
// Mirrormere: a lake in a bowl of hills, open to the south-east where its outflow would run; the hamlet on a terrace on the east shore
const MERE = { wl: 96 };
function mereR(x, z) { const S = SITES[2], a = Math.atan2(z - S.z, x - S.x); return 128 + 30 * fbm(Math.cos(a) * 1.4 + 5, Math.sin(a) * 1.4, 2, 921); }
function mirrormereH(x, z) {
  const S = SITES[2], dx = x - S.x, dz = z - S.z, r = Math.hypot(dx, dz), R = mereR(x, z), WL = MERE.wl;
  if (r < R) return WL - 0.35 - Math.min(4.2, (R - r) * 0.075);
  const a = Math.atan2(dz, dx), gap = smoothstep(0.75, 0.2, angDiff(a, 0.62)); // the bowl opens to the south-east
  let h = WL + 0.25 + Math.min(6, (r - R) * 0.055) + 2.2 * fbm(x / 60, z / 60, 2, 922) * smoothstep(R, R + 40, r);
  h += (62 * smoothstep(240, 560, r) + 20 * smoothstep(560, 900, r)) * (0.55 + 0.45 * fbm(x / 240, z / 240, 3, 923)) * (1 - 0.85 * gap);
  // the hamlet's terrace: level ground on the east shore
  const tx = Math.max(0, Math.abs(dx - 220) - 80), tz = Math.max(0, Math.abs(dz) - 75), td = Math.hypot(tx, tz);
  return lerp(h, WL + 3.2, 1 - smoothstep(0, 45, td));
}
// Kestrel Tower: a pass over a mountain. Its ridge runs east and west in two peaks, and the road climbs over it through the notch between them:
// a steady climb from either side (some 14 in 100, a little steeper at the last), a short crest, and rock on both hands where the gate stands.
// From the ends of the gate's wall a rib of rock runs on up the ridge to either peak, so that the gate is the way through.
// The home country was planned on the ground as it was (LEGACY: a level valley between two long ridges), so its plan stays as it was
const KES = { crest: 241, zc: -6, gate: [4, -9], ang: Math.atan2(5.5, 16.6), half: 12, tower: [-31.3, 5.4] }; // (from the site's middle; ang: the gate stands square to the road, its +z side to the south; half: the notch's floor to either side of the road; tower: its middle in the gate's own frame)
// the middle of the notch follows the road: its x at each 10 m of z, smoothed
KES.cx = (() => { const S = SITES[3], P = S.over.slice().reverse().concat(S.road.slice(1)).map(([x, z]) => [x - S.x, z - S.z]), raw = [], out = [];
  for (let z = -1500; z <= 1500; z += 10) { let k = 1; while (k < P.length - 1 && P[k][1] < z) k++; const [ax, az] = P[k - 1], [bx, bz] = P[k]; raw.push(lerp(ax, bx, clamp((z - az) / (bz - az), 0, 1))); }
  for (let q = 0; q < raw.length; q++) { let a = 0; for (let k = -1; k <= 1; k++) a += raw[clamp(q + k, 0, raw.length - 1)]; out.push(a / 3); } return out; })();
function kesMid(dz) { const f = clamp((dz + 1500) / 10, 0, 299.99), i = Math.floor(f); return lerp(KES.cx[i], KES.cx[i + 1], f - i); }
// the rock of the pass at a point (from the site's middle): how high it stands over the slope, and how bare it is (0..1): the sides of the notch
// (a: how far from the road, F: the floor's half-width there) and the ribs up the ridge
function kesRock(x, z, dx, dz, a, F) {
  const v = a - F, s = Math.abs(dz - KES.zc); if (v <= 0 || a > 290) return [0, 0];
  const n = fbm(x / 38, z / 38, 2, 935), side = 14 * Math.exp(-s * s / 4900) * (1 + 0.5 * n), k = smoothstep(0, 9, v);
  const zr = KES.gate[1] - 0.331 * clamp(dx - KES.gate[0], -110, 110) + 14 * fbm(x / 60, 2.7, 2, 936) * smoothstep(30, 90, a), d = Math.abs(dz - zr);
  const rib = 12 * (0.85 + 0.5 * n) * smoothstep(2, 12, v) * (1 - smoothstep(170, 285, a)), pr = 1 - smoothstep(3, 12, d);
  return [side * k + rib * pr, Math.max(smoothstep(3.5, 8, side) * smoothstep(-1, 3, v) * (1 - smoothstep(9, 16, v)), smoothstep(3, 8, rib) * (1 - smoothstep(9, 15, d)))];
}
function kesFloor(dx, dz) { const s = Math.abs(dz - KES.zc), w = dx < kesMid(dz) ? 29 * smoothstep(-85, -45, dz) * (1 - smoothstep(38, 78, dz)) : 0; return KES.half + 40 * smoothstep(45, 420, s) + w; } // (wider on the west by the gate: the tower and its yard stand there)
function kestrelH(x, z) {
  const S = SITES[3], dx = x - S.x, dz = z - S.z; if (LEGACY) return kestrelH0(x, z);
  const s = Math.abs(dz - KES.zc), c = kesMid(dz), a = Math.abs(dx - c), F = kesFloor(dx, dz) + 5 * fbm(x / 45, z / 45, 2, 933) * smoothstep(50, 120, s), v = Math.max(0, a - F);
  const run = Math.sqrt(s * s + 900) - 30; let h = KES.crest - 0.135 * run + 0.035 * Math.max(0, run - 377) - 3 * smoothstep(0, 150, s); // the climb to the crest from either side
  // the mountain: from the notch's floor up to a peak some 285 m to either side, and on outwards at less than half that height; steep to north and south
  const zr = -0.331 * clamp(dx, -110, 110) + 70 * fbm(x / 260, 3.1, 2, 937) * smoothstep(60, 260, a), t = clamp(v / (285 - F), 0, 1), up = t * (1.2 - 0.2 * t) * lerp(1, 0.42, smoothstep(285, 640, a));
  const M = Math.exp(-Math.pow((dz - zr) / 400, 2));
  h += M * up * 196 * (0.7 + 0.45 * ridgedMF(x / 260, z / 260, 4, 931));
  h += kesRock(x, z, dx, dz, a, F)[0];
  h += 3 * smoothstep(17, 27, c - dx) * smoothstep(-60, -30, dz) * (1 - smoothstep(30, 60, dz)); // the shelf the tower stands on, over the road
  return h + (3 * fbm(x / 50, z / 50, 2, 933) + 7 * fbm(x / 190, z / 190, 2, 932) * smoothstep(150, 500, s)) * smoothstep(8, 60, a + 0.12 * s);
}
function kestrelH0(x, z) {
  const S = SITES[3], dx = x - S.x, dz = z - S.z, H0 = 232;
  const pk = Math.exp(-Math.pow((Math.abs(dx) - 380) / 210, 2)), wall = smoothstep(60, 260, Math.abs(dx));
  let h = H0 + 200 * pk * (0.7 + 0.45 * ridgedMF(x / 260, z / 260, 4, 931)) + 70 * wall * (1 - pk) * (0.6 + 0.5 * fbm(x / 200, z / 200, 2, 932));
  h -= 55 * smoothstep(90, 900, Math.abs(dz)) * (1 - 0.7 * pk);
  h += 7 * Math.exp(-((dx + 24) ** 2 + (dz - 6) ** 2) / (30 * 30));
  h += 3 * fbm(x / 50, z / 50, 2, 933) - 2 * (1 - smoothstep(0, 40, Math.abs(dx + 4 * fbm(z / 90, 1.3, 2, 934))));
  return h;
}
Object.assign(SITES[3], { rock: (x, z) => { const S = SITES[3], dx = x - S.x, dz = z - S.z; if (LEGACY || Math.abs(dx) > 300 || Math.abs(dz) > 200) return 0; return kesRock(x, z, dx, dz, Math.abs(dx - kesMid(dz)), kesFloor(dx, dz))[1]; } });
// Gullscar: a headland of sheer cliffs pushing south into the bay; the coast itself is fixed for some way either side
const GULL = { x: 5400 };
function gullCoast(x) { return 360 + 240 * Math.exp(-Math.pow((x - GULL.x) / 190, 2)) + 14 * fbm(x / 70, 4.4, 2, 941) + 40 * fbm(x / 600, 2.2, 2, 942); }
GULL.light = [GULL.x, gullCoast(GULL.x) - 34]; SITES.find(S => S.id === 'gullscar').stopAt = GULL.light; // (the lighthouse stands on the point, some 170 m south of the site's middle)
function siteCoast(x, z) { let w = 1 - smoothstep(650, 1600, Math.abs(x - GULL.x)); if (w > 0) return lerp(z, gullCoast(x), w);
  if (QUIET) return z; w = 1 - smoothstep(650, 1600, Math.abs(x - FORT.x)); return w > 0 ? lerp(z, fortCoast(x), w) : z; } // (and the point Fort Merrow stands on: src/03_sites_star.js)
function gullscarH(x, z) {
  const d = gullCoast(x) - z;
  if (d < 0) return SEA - 0.3 - Math.min(9, -d * 0.09);
  return SEA + 0.3 + 36 * smoothstep(0, 18, d) + 0.025 * Math.max(0, d - 16) + 3.5 * fbm(x / 90, z / 90, 2, 943) * smoothstep(8, 40, d);
}
const SITE_H = { greywatch: greywatchH, stones: stonesH, mirrormere: mirrormereH, kestrel: kestrelH, gullscar: gullscarH };
// the ground with the sites laid in: their fixed shape where they hold, blended into whatever lies round them
function siteFix(x, z, h) {
  for (const S of SITES) { const w = siteW(S, x, z); if (w > 0) return lerp(h, SITE_H[S.id](x, z), w); }
  return h;
}

/* ---------------- what grows there: woods (0..1) and heath (0..1), fixed ---------------- */
function siteForest(S, x, z, h) {
  if (S.forest) return S.forest(x, z, h);
  const dx = x - S.x, dz = z - S.z, n = fbm(x / 150, z / 150, 2, 950), n2 = fbm(x / 60, z / 60, 2, 951), r = Math.hypot(dx, dz) + 70 * fbm(x / 120 + 3, z / 120, 2, 952); // (a ragged radius: no wood edge runs round a site in a circle)
  switch (S.id) {
    case 'greywatch': return smoothstep(0.0, 0.3, n + 0.15 * n2) * smoothstep(150, 240, r) * smoothstep(40, -160, dz + dx * 0.4); // an oakwood under the north cliffs
    case 'stones': return 0;
    case 'mirrormere': { const tr = Math.max(0, Math.abs(dx - 260) - 150), tz = Math.max(0, Math.abs(dz) - 130); return smoothstep(-0.05, 0.25, n + 0.2 * n2) * smoothstep(170, 260, r) * smoothstep(20, 80, Math.hypot(tr, tz)); } // pinewoods on the hills round the lake, the hamlet's fields kept clear
    case 'kestrel': return LEGACY ? smoothstep(0.1, 0.4, n) * (1 - smoothstep(250, 300, h)) * smoothstep(60, 140, Math.abs(dx)) // (woods on the lower slopes; the climb to the pass, and the pass, lie open)
      : smoothstep(0.05, 0.35, n) * (1 - smoothstep(205, 235, h)) * smoothstep(35, 100, Math.abs(dx - kesMid(dz))) * smoothstep(170, 320, r);
    case 'gullscar': return 0;
  }
  return 0;
}
function siteHeath(S, x, z, h) {
  if (S.heath) return S.heath(x, z, h);
  const r = Math.hypot(x - S.x, z - S.z), n = fbm(x / 90, z / 90, 2, 955);
  switch (S.id) {
    case 'greywatch': return 0.6 * smoothstep(0.0, 0.3, n) * (1 - smoothstep(60, 140, r));
    case 'stones': return smoothstep(-0.15, 0.2, n) * smoothstep(96, 130, r) * (1 - smoothstep(500, 700, r)); // (the crown within the bank is grazed turf)
    case 'mirrormere': return 0.5 * smoothstep(0.05, 0.35, n) * smoothstep(300, 450, r);
    case 'kestrel': return 0.7 * smoothstep(-0.1, 0.25, n);
    case 'gullscar': return 0.55 * smoothstep(-0.05, 0.3, n) * smoothstep(30, 80, gullCoast(x) - z);
  }
  return 0;
}

// masts and staffs, [x, z, y0, y1, width]: upright strips turned to the camera that never come out narrower than a pixel, so that from afar a
// ship keeps its masts and a flag its staff (close by they lie inside the pole itself)
function sitePoles(area, list) {
  const p = [], s = [], w = [], idx = [], geo = new THREE.BufferGeometry(), pxA = { value: 0.005 }, size = new THREE.Vector2();
  for (const [x, z, y0, y1, pw] of list) { const b = p.length / 3; for (const [y, sd] of [[y0, -0.5], [y0, 0.5], [y1, 0.5], [y1, -0.5]]) { p.push(x, y, z); s.push(sd); w.push(pw); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('side', new THREE.Float32BufferAttribute(s, 1)); geo.setAttribute('pw', new THREE.Float32BufferAttribute(w, 1)); geo.setIndex(idx); geo.computeBoundingSphere();
  const mat = new THREE.MeshBasicMaterial({ color: 0x35261b, side: THREE.DoubleSide, fog: true }); mat.userData.base = mat.color.clone(); area.tintMats.push(mat);
  mat.onBeforeCompile = sh => { sh.uniforms.pxA = pxA; sh.uniforms.wYaw = Wild.yawU; sh.vertexShader = 'attribute float side; attribute float pw; uniform float pxA; uniform float wYaw;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; { float ww = max(pw, distance(position, cameraPosition) * pxA) * side; transformed.x += cos(wYaw) * ww; transformed.z -= sin(wYaw) * ww; }'); };
  mat.customProgramCacheKey = () => 'sitePoles';
  const m = new THREE.Mesh(geo, mat); m.frustumCulled = false; m.onBeforeRender = (r, sc, cam) => { r.getSize(size); if (cam.fov && size.y) pxA.value = 2 * Math.tan(cam.fov * Math.PI / 360) / size.y; };
  area.scene.add(m); return m;
}

/* ---------------- the buildings, built once and kept: each can be seen from far off ---------------- */
const Sites = {
  group: null, cols: [], glows: [], spawned: {}, lights: [], folk: {},
  build(area, mats) {
    const gb = new GB(), saved = area.colliders; area.colliders = [];
    const H = (x, z) => terrainRaw(x, z);
    for (const S of SITES) if (SITE_BUILD[S.id] && !S.own) SITE_BUILD[S.id](gb, S, H, area);
    // a landmark with meshes of its own (S.own: how near it and its small detail are drawn): left out when far off or out of sight
    for (const S of SITES) if (SITE_BUILD[S.id] && S.own) { const g = new GB(); S.near = new GB(); SITE_BUILD[S.id](g, S, H, area); S.lod = [g, S.near].map((b, k) => { const o = b.build(mats); o.matrixAutoUpdate = false; o.visible = false; area.scene.add(o); return [o, S.own[k]]; }); S.near = null; }
    this.cols = area.colliders; area.colliders = saved;
    const G2 = area.grid; for (const col of this.cols) for (let ix = Math.floor(col.x0 / CELL); ix <= Math.floor(col.x1 / CELL); ix++) for (let iz = Math.floor(col.z0 / CELL); iz <= Math.floor(col.z1 / CELL); iz++) { const k = ix * 10007 + iz; let l = G2.get(k); if (!l) G2.set(k, l = []); l.push(col); }
    this.group = gb.build(mats); this.group.traverse(o => { o.matrixAutoUpdate = false; o.updateMatrix(); }); area.scene.add(this.group);
    for (const S of SITES) for (const [fx, fy, fz, fa, fw, fh] of S.flags || []) makeFlag(area, TEX.bannerRed, fx, fy, fz, fa, fw || 2.4, fh || 1.4);
    for (const S of SITES) if (S.poles && S.poles.length) { const m = sitePoles(area, S.poles); if (S.lod) { m.visible = false; S.lod.push([m, 1500]); } } // (out in the haze they would only show as its colour)
    for (const T of TOWNS) T.buildLasting(area, mats); // the towns' water, lamps, silhouettes and doors
    if (this.glows.length) { const b = new SpriteBatch(area, TEX.glow, 3.2, 3.2, this.glows, { additive: true, lit: false, fog: false }); this.glowMat = b.mat; }
  },
  // true where a site keeps the ground clear: its solids (for any plant), its yards and courts (for trees and bushes)
  clearAt(x, z, r) {
    for (const c of this.near(x, z)) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
    for (const S of SITES) if (S.keep && S.keep(x, z, r)) return true;
    if (r >= 2) for (const S of SITES) if (S.clear && Math.abs(x - S.x) < 400 && Math.abs(z - S.z) < 400) for (const [cx, cz, cr] of S.clear) if (Math.hypot(x - cx, z - cz) < cr) return true;
    return false;
  },
  near(x, z) { if (!this.hash) { this.hash = new SHash(32); for (const c of this.cols) this.hash.add(c, [c.x0, c.z0, c.x1, c.z1]); } return this.hash.query(x - 6, z - 6, x + 6, z + 6); },
  // the player comes within sight of a site: it goes on the map. Returns the sites found just now (a journey stops later, nearer: Travel)
  update(x, z) {
    for (const S of SITES) if (S.lod) { const d = Math.hypot(x - S.x, z - S.z); for (const [o, r] of S.lod) o.visible = d < r; }
    if (!G.player || G.area !== G.city) return [];
    const found = G.flags.found || (G.flags.found = {}), hits = [];
    for (const S of SITES) if (!found[S.id] && siteNearD(S, x, z) < S.discR) { found[S.id] = dayOf(G.time) + 1; hits.push(S); msg(`You have found ${S.name}: ${S.blurb}.`, 'district'); bigMsg(S.name.replace(/^the /, 'The '), 2.2); }
    if (this.glowMat) this.glowMat.opacity = isNight(G.time) ? 1 : 0;
    // the people of Mirrormere, about their doors by day
    const M = SITES[2], dm = Math.hypot(x - M.x, z - M.z);
    if (this.vill && this.vill[0].removed) this.vill = null;
    if (dm < 450 && !this.vill && M.villagers) this.vill = M.villagers.map(([vx, vz], k) => { const r = new RNG(7350 + k), g = r.chance(0.5) ? 'f' : 'm';
      return spawnNPC(G.city, { name: personName(r, g), look: lookByWealth(r, g, 0.7), gender: g, x: vx, z: vz, role: 'wander', wanderR: 8, speed: 1.0, dialog: 'villager', spriteKey: 'mere' + k, data: { site: 'mirrormere' } }); });
    else if (dm > 700 && this.vill) { for (const e of this.vill) if (!e.removed) e.remove(); this.vill = null; }
    if (this.vill) { const night = isNight(G.time); for (const e of this.vill) if (!e.dead) e.active = !night; }
    // a great house's people, each about their own work
    for (const S of SITES) { if (!S.folk) continue; const d = Math.hypot(x - S.x, z - S.z); let F = this.folk[S.id];
      if (F && F[0].removed) F = this.folk[S.id] = null;
      if (d < S.rc + 140 && !F) F = this.folk[S.id] = S.folk.map((f, k) => { const r = new RNG(7650 + k), g = f.gender || (r.chance(0.5) ? 'f' : 'm');
        return spawnNPC(G.city, { name: personName(r, g), look: { ...lookByWealth(r, g, 1.0), ...f.look }, gender: g, x: f.at[0], z: f.at[1], role: 'wander', wanderR: f.r, speed: 0.9, dialog: 'household', spriteKey: S.id + k, data: { site: S.id, trade: f.trade, lines: f.lines } }); });
      else if (d > S.rb && F) { for (const e of F) if (!e.removed) e.remove(); this.folk[S.id] = null; }
      if (F) { const night = isNight(G.time); for (const e of F) if (!e.dead) e.active = !night; } }
    return hits;
  },
};

// a solid that blocks the way: an oriented box at (x, z), turned by ang, from y0 to y1
function siteCol(area, x, z, ang, hx, hz, y0, y1) { const e = Math.hypot(hx, hz) + 0.2; area.colliders.push({ x0: x - e, z0: z - e, x1: x + e, z1: z + e, y0, y1, o: { x, z, c: Math.cos(ang), s: Math.sin(ang), hx, hz } }); }
// a ruined wall run between two points: lengths of masonry of uneven height with breaches, rubble at its foot
function ruinWall(gb, area, H, ax, az, bx, bz, hmin, hmax, th, seed, rng, gapAt = -1) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 2.6)), ang = Math.atan2(bx - ax, bz - az), seg = L / n;
  for (let k = 0; k < n; k++) {
    const f0 = k / n, f1 = (k + 1) / n, mx = lerp(ax, bx, (f0 + f1) / 2), mz = lerp(az, bz, (f0 + f1) / 2);
    const v = 0.5 + 0.5 * vnoise(seed + k * 0.41, 1.3, 960);
    if (v < 0.2 || Math.abs(k - gapAt) < 1) { if (v < 0.2 && rng.chance(0.8)) for (let q = 0; q < 3; q++) boulder(gb, 'boulder', mx + rng.range(-2, 2), H(mx, mz) - 0.1, mz + rng.range(-2, 2), rng.range(0.35, 0.8), rng); continue; } // a breach, its stones fallen
    const y = Math.min(H(lerp(ax, bx, f0), lerp(az, bz, f0)), H(lerp(ax, bx, f1), lerp(az, bz, f1)), H(mx, mz)) - 0.7, top = lerp(hmin, hmax, v * v) + rng.range(-0.4, 0.4);
    gb.setXf(mx, mz, ang, y); gb.box(-th / 2, 0, -seg / 2 - 0.04, th / 2, top + 0.7, seg / 2 + 0.04, { side: 'stone', top: 'stone' }, 3, 3); gb.xf = null;
    siteCol(area, mx, mz, ang, th / 2, seg / 2, y - 1, y + top + 0.7);
    if (rng.chance(0.25)) boulder(gb, 'boulder', mx + rng.range(-2.5, 2.5), H(mx, mz) - 0.1, mz + rng.range(-2.5, 2.5), rng.range(0.3, 0.6), rng);
  }
}
// a round tower of rough stone, its top broken off unevenly (ruined) or crenellated
function roundTower(gb, area, cx, cz, y, r, h, rng, ruined, key = 'stone') {
  const segs = 10;
  for (let i = 0; i < segs; i++) {
    const a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2, top = ruined ? h * (0.55 + 0.45 * (0.5 + 0.5 * Math.sin(i * 2.3 + cx))) + rng.range(-0.6, 0.6) : h;
    const p0 = [cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r], p1 = [cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r], c = 2 * Math.PI * r;
    gb.quad4(key, p0, p1, [p1[0], y + top, p1[2]], [p0[0], y + top, p0[2]], [i / segs * c / 3, y / 3], [(i + 1) / segs * c / 3, y / 3], [(i + 1) / segs * c / 3, (y + top) / 3], [i / segs * c / 3, (y + top) / 3], [Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2)]);
    gb.quad4(key, [p0[0], y + top, p0[2]], [p1[0], y + top, p1[2]], [cx + Math.cos(a1) * (r - 1), y + top, cz + Math.sin(a1) * (r - 1)], [cx + Math.cos(a0) * (r - 1), y + top, cz + Math.sin(a0) * (r - 1)], [0, 0], [1, 0], [1, 0.3], [0, 0.3], [0, 1, 0]);
    if (!ruined && i % 2 === 0) { const am = (a0 + a1) / 2; gb.setXf(cx + Math.cos(am) * (r - 0.5), cz + Math.sin(am) * (r - 0.5), -am, y + h); gb.box(-0.5, 0, -0.9, 0.5, 1.1, 0.9, key, 2, 2); gb.xf = null; }
  }
  if (!ruined) gb.disc('flag', cx, y + h - 0.2, cz, r - 0.5, segs, 3);
  siteCol(area, cx, cz, 0, r * 0.9, r * 0.9, y - 2, y + h);
}
// a great stone: a slab swelling a little above its foot and tapering to its head, its edges bevelled, its head cut aslant. o: the middle of
// its foot; U along its length, V across its breadth, W through its thickness (unit vectors); L long, b and t its half-breadth and
// half-thickness at the foot. rings: [along, breadth, thickness] from foot to head (as fractions); cut: how much shorter it is at its -V edge
// than at its +V edge (negative: the other way); lean: its head moved so far along V and W, the stone tilted whole; foot: close its foot too (a stone that lies);
// tints: one for each band between two rings (the foot stained by the wet, the head paled by lichen), else gb.tint
function greatStone(gb, key, o, U, V, W, L, b, t, { taper = 0.75, cut = 0.8, lean = [0, 0], rings = null, foot = false, bevel = 0.42, tints = null } = {}) {
  const RS = rings || [[0, 1, 1], [0.42, 1.06, 1.05], [1, taper, Math.min(1, taper * 1.15)]], n = RS.length, t0 = gb.tint;
  cut = Math.sign(cut) * Math.min(Math.abs(cut), (RS[n - 1][0] - RS[n - 2][0]) * L * 0.85); // (the slant never takes the head below the band under it)
  const P = (l, v, w) => [o[0] + U[0] * l + V[0] * v + W[0] * w, o[1] + U[1] * l + V[1] * v + W[1] * w, o[2] + U[2] * l + V[2] * v + W[2] * w];
  const ring = RS.map(([f, sb, st], k) => { const bb = b * sb, tt = t * st, c = Math.min(bb, tt) * bevel, ln = f; // (it leans whole, from its foot)
    return [[-bb + c, -tt], [bb - c, -tt], [bb, -tt + c], [bb, tt - c], [bb - c, tt], [-bb + c, tt], [-bb, tt - c], [-bb, -tt + c]].map(([v, w]) =>
      P(f * L - (k === n - 1 ? (cut > 0 ? cut * (bb - v) : -cut * (bb + v)) / (2 * bb) : 0), v + lean[0] * ln, w + lean[1] * ln)); });
  const m = ring[0].length, dot = (p, ax) => p[0] * ax[0] + p[1] * ax[1] + p[2] * ax[2], uv = (p, ax) => [dot(p, ax) / 3, dot(p, U) / 3];
  const cen = ring.map(R0 => R0.reduce((q, p) => [q[0] + p[0] / m, q[1] + p[1] / m, q[2] + p[2] / m], [0, 0, 0])); // (each band's faces turn out from its own middle: a stone may lean further than it is thick)
  const VW = [V[0] + W[0], V[1] + W[1], V[2] + W[2]];
  for (let k = 0; k < n - 1; k++) { if (tints) gb.tint = tints[Math.min(k, tints.length - 1)];
    for (let e = 0; e < m; e++) { const a = ring[k][e], c = ring[k][(e + 1) % m], d = ring[k + 1][(e + 1) % m], f = ring[k + 1][e];
      const ax = e % 2 ? VW : e % 4 ? W : V, h0 = [0, 1, 2].map(i => (a[i] + d[i] - cen[k][i] - cen[k + 1][i]) / 2), hu = dot(h0, U), hint = [h0[0] - U[0] * hu, h0[1] - U[1] * hu, h0[2] - U[2] * hu]; // (outward, square to its length; a bevel takes its texture across both)
      gb.quad4(key, a, c, d, f, uv(a, ax), uv(c, ax), uv(d, ax), uv(f, ax), hint); } }
  const cap = (R0, nrm) => { const c0 = cen[ring.indexOf(R0)];
    for (let e = 0; e < m; e++) { const a = R0[e], c = R0[(e + 1) % m]; gb.tri(key, c0, a, c, [dot(c0, V) / 3, dot(c0, W) / 3], [dot(a, V) / 3, dot(a, W) / 3], [dot(c, V) / 3, dot(c, W) / 3], nrm); } };
  cap(ring[n - 1], U); if (foot) cap(ring[0], [-U[0], -U[1], -U[2]]);
  gb.tint = t0;
}
// the stones' own light: as the land's, but with less of its warm and cool, so the lit and the shaded faces read as one stone
function stoneLight(p, n) { const d = Math.max(0, v3dot(n, TERRAIN_LIGHT)), k = 0.5 + 0.78 * d; return [k * lerp(0.93, 1.07, d), k * lerp(0.95, 1.0, d), k * lerp(1.0, 0.88, d)]; }
const SITE_BUILD = {
  // the broken keep: a ring of curtain wall round the crown of the crag with a gate on the road side, a tall shell of a keep, fallen towers
  greywatch(gb, S, H, area) {
    const rng = new RNG(7101), cx = S.x - 4, cz = S.z - 4, R = 33, n = 9, pts = []; S.clear = [[cx, cz, 42]];
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + 0.2, rr = R * (0.92 + 0.16 * (0.5 + 0.5 * Math.sin(k * 1.9))); pts.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]); }
    const gate = pts.reduce((b, p, k) => { const q = pts[(k + 1) % n], mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2, sc = (mx - cx) + (mz - cz); return sc > b[0] ? [sc, k] : b; }, [-1e9, 0])[1]; // the side facing the road (south-east)
    for (let k = 0; k < n; k++) { const [ax, az] = pts[k], [bx, bz] = pts[(k + 1) % n], L = Math.hypot(bx - ax, bz - az); ruinWall(gb, area, H, ax, az, bx, bz, 3, 10, 2.2, 13 + k * 7, rng, k === gate ? Math.round(L / 2.6 / 2) - 0.5 : -1); }
    pts.forEach(([x, z], k) => { if (k % 2) return; const y = H(x, z) - 0.8; roundTower(gb, area, x, z, y, 3.8, rng.range(9, 15), rng, true); });
    // the keep: four walls with their tops broken off, a doorway on the south side, open to the sky
    { const kx = cx - 6, kz = cz - 8, hw = 6.5, th = 1.6, y = Math.min(H(kx - hw, kz - hw), H(kx + hw, kz - hw), H(kx - hw, kz + hw), H(kx + hw, kz + hw)) - 0.8;
      const wall = (ax, az, bx, bz, door) => { const L = Math.hypot(bx - ax, bz - az), n2 = Math.round(L / 1.6), ang = Math.atan2(bx - ax, bz - az);
        for (let q = 0; q < n2; q++) { const f = (q + 0.5) / n2, mx = lerp(ax, bx, f), mz = lerp(az, bz, f); if (door && Math.abs(f - 0.5) < 0.12) { gb.setXf(mx, mz, ang, y); gb.box(-th / 2, 3.6, -L / n2 / 2, th / 2, 7, L / n2 / 2, 'stone', 3, 3); gb.xf = null; siteCol(area, mx, mz, ang, th / 2, L / n2 / 2, y + 3.6, y + 7); continue; }
          const top = 19 + 12 * (0.5 + 0.5 * Math.sin(q * 1.7 + ax)) * (0.6 + 0.4 * (0.5 + 0.5 * Math.cos(q * 0.6))) + rng.range(-1, 1);
          gb.setXf(mx, mz, ang, y); gb.box(-th / 2, 0, -L / n2 / 2 - 0.02, th / 2, top, L / n2 / 2 + 0.02, 'stone', 3, 3); gb.xf = null; siteCol(area, mx, mz, ang, th / 2, L / n2 / 2, y - 1, y + top);
          if (q % 3 === 1 && top > 8) for (let wy = 4.5; wy < top - 2; wy += 4.2) { const [nx, nz] = [Math.cos(ang), -Math.sin(ang)]; for (const s of [1, -1]) gb.quad('winB', [mx + nx * (th / 2 + 0.03) * s - Math.sin(ang) * 0.35 * s, y + wy, mz + nz * (th / 2 + 0.03) * s - Math.cos(ang) * 0.35 * s], [Math.sin(ang) * s, 0, Math.cos(ang) * s], [0, 1, 0], 0.7, 1.3, 1, 1, { fixedUV: true }); } } };
      wall(kx - hw, kz + hw, kx + hw, kz + hw, true); wall(kx + hw, kz + hw, kx + hw, kz - hw); wall(kx + hw, kz - hw, kx - hw, kz - hw); wall(kx - hw, kz - hw, kx - hw, kz + hw);
      for (let q = 0; q < 10; q++) boulder(gb, 'boulder', kx + rng.range(-hw + 1.5, hw - 1.5), H(kx, kz), kz + rng.range(-hw + 1.5, hw - 1.5), rng.range(0.4, 1.0), rng); }
    for (let q = 0; q < 26; q++) { const a = rng.range(0, 6.283), r = rng.range(36, 70), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; boulder(gb, 'boulder', x, H(x, z), z, rng.range(0.4, 1.4), rng); } // masonry tumbled down the slopes
  },
  // nine great stones in a ring on the levelled crown, inside the henge's ditch and bank: two of them fallen and one leaning, a flat stone at the
  // heart, the king stone standing apart beyond the bank. The road comes in over the causeway and between two stones; marker stones stand
  // beside it on the way up
  stones(gb, S, H, area) {
    const rng = new RNG(7201), R = STONES.R, l0 = gb.light; S.ring = R; S.clear = [[S.x, S.z, 96]]; S.feet = []; gb.light = stoneLight;
    const foot = (x, z, e) => Math.min(H(x - e, z - e), H(x + e, z - e), H(x - e, z + e), H(x + e, z + e), H(x, z)); // (the lowest ground under it: no edge hangs in the air)
    const C = (r, g, b) => [r, g, b], STONE = C(1.1, 1.09, 1.05), WET = C(0.8, 0.82, 0.77), LICHEN = C(1.16, 1.2, 1.06);
    // an uneven outline: it swells, narrows and tapers by its own measure, its head to one side
    const shape = (taper) => [[0, 1, 1], [0.14, 1.03 + rng.range(-0.03, 0.04), 1.02], [rng.range(0.38, 0.55), rng.range(1.0, 1.12), rng.range(0.98, 1.1)],
      [rng.range(0.72, 0.84), lerp(1, taper, 0.6) * rng.range(0.94, 1.08), rng.range(0.85, 1.0)], [1, taper, Math.min(1, taper * rng.range(1.05, 1.3))]];
    // standing: on its foot at (x, z), its broad face across V (a unit vector on the ground), leaning its head so far along V and W
    const stand = (x, z, V, L, b, t, opt = {}) => { const y = foot(x, z, b * 0.8) - 0.9, W = [V[2], 0, -V[0]], sh = rng.range(-0.05, 0.05); // (each stone a little warmer or cooler than the next)
      gb.tint = opt.tint || [STONE[0] * (1 + sh), STONE[1] * (1 + sh * 0.6), STONE[2] * (1 - sh * 0.4)]; greatStone(gb, 'boulder', [x, y, z], [0, 1, 0], V, W, L + 0.9, b, t, { tints: [WET, gb.tint, gb.tint, opt.top || LICHEN], ...opt }); gb.tint = null;
      siteCol(area, x, z, Math.atan2(-V[2], V[0]), b, t, y - 1, y + L + 0.9); S.feet.push([x, z, b * 1.1]); };
    // lying: along U (on the ground) from its foot at (x, z), its foot end sunk into the turf, rolled a little on its side, and broken where it
    // struck (pieces: [from, long, turned, rolled] along its length, in line with gaps between)
    const lie = (x, z, U, L, b, t, pieces = [[0, 1, 0, 0]]) => { gb.tint = C(1.05, 1.05, 1.0); t *= 1.35;
      for (const [s0, f, turn, roll] of pieces) { const l = L * f, c = Math.cos(turn), sn = Math.sin(turn), Uk = [U[0] * c - U[2] * sn, 0, U[0] * sn + U[2] * c];
        const px = x + U[0] * s0 * L, pz = z + U[2] * s0 * L, cx = px + Uk[0] * l / 2, cz = pz + Uk[2] * l / 2, y = foot(cx, cz, Math.min(l, 3) * 0.4) + t * 0.5;
        const V0 = [-Uk[2], 0, Uk[0]], cr = Math.cos(roll), sr = Math.sin(roll), V = [V0[0] * cr, sr, V0[2] * cr], up = [-V0[0] * sr, cr, -V0[2] * sr], Ut = v3norm([Uk[0], 0.07, Uk[2]]);
        greatStone(gb, 'boulder', [px - Ut[0] * 0.4, y - 0.35, pz - Ut[2] * 0.4], Ut, V, up, l, b, t, { rings: shape(rng.range(0.7, 0.9)), cut: rng.range(-0.8, 0.8), foot: true, bevel: 0.5 });
        siteCol(area, cx, cz, Math.atan2(Uk[0], Uk[2]), b, l / 2, y - t - 1, y + t * 0.9); S.feet.push([cx, cz, Math.max(b, l * 0.45)]); }
      gb.tint = null; };
    for (let k = 0; k < 9; k++) {
      const a = STONES.gate + (k + 0.5) / 9 * 2 * Math.PI + rng.range(-0.07, 0.07), r = R + rng.range(-1.2, 1.2), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r;
      const blade = rng.chance(0.25), L = rng.range(9.5, 12.5), b = blade ? rng.range(1.35, 1.6) : rng.range(1.7, 2.2), t = rng.range(0.62, 0.8), tw = a + rng.range(-0.14, 0.14), V = [-Math.sin(tw), 0, Math.cos(tw)];
      const cut = rng.range(1.2, 3.2) * (rng.chance(0.5) ? 1 : -1), taper = rng.range(0.52, 0.72);
      if (k === 2) { const fa = a + 0.7; lie(x, z, [Math.cos(fa), 0, Math.sin(fa)], L, b, t, [[0, 1, 0, 0.16]]); continue; } // fallen outward
      if (k === 6) { const fa = a - 0.5; lie(x, z, [Math.cos(fa), 0, Math.sin(fa)], L, b, t, [[0, 0.5, 0, -0.1], [0.54, 0.28, 0.05, 0.2], [0.86, 0.14, -0.09, 0.42]]); continue; } // fallen and broken in three, in line
      stand(x, z, V, L, b, t, { rings: shape(taper), cut, lean: k === 7 ? [0.3, 2.4] : [rng.range(-0.4, 0.4), rng.range(0.25, 0.6) * (rng.chance(0.5) ? 1 : -1)] }); // (one leans out, some 12°, ready to fall)
    }
    { const y = foot(S.x, S.z, 2.5) - 0.05, U = [Math.cos(0.4), 0, Math.sin(0.4)], V = [-U[2], 0.08, U[0]]; gb.tint = C(1.02, 1.02, 0.97);
      greatStone(gb, 'boulder', [S.x - U[0] * 2.9, y, S.z - U[2] * 2.9], U, v3norm(V), v3norm([0.05, 1, -0.08]), 5.8, 1.75, 0.5, { rings: [[0, 0.8, 0.9], [0.3, 1.05, 1.1], [0.7, 1, 1], [1, 0.7, 0.8]], cut: 0.5, foot: true, bevel: 0.55 }); gb.tint = null;
      siteCol(area, S.x, S.z, Math.atan2(U[0], U[2]), 1.75, 2.9, y - 1.5, y + 0.55); S.feet.push([S.x, S.z, 3]); } // the low flat stone at the heart, half sunk in the turf
    { const a = STONES.gate + STONES.king[1] * Math.PI / 180, [x, z] = STONES.kingAt; S.king = [x, z];
      stand(x, z, [-Math.sin(a + 0.25), 0, Math.cos(a + 0.25)], 15.5, 2.3, 1.0, { rings: [[0, 1, 1], [0.14, 1.04, 1.02], [0.45, 1.1, 1.06], [0.8, 0.86, 0.94], [1, 0.42, 0.72]], cut: 3.8, lean: [-0.5, -1.4],
        tint: C(0.78, 0.81, 0.88), top: C(0.84, 0.9, 0.86) }); } // the king stone: beyond the bank beside the way in, on its shoulder of the hill, framed by the causeway seen from the heart; darker than the rest, its head hooked and leaning towards the ring. From below it stands on the skyline when the ring cannot be seen
    // the way up: marker stones beside it, on the verge
    for (const q of [3, 6]) { const [mx, mz] = S.road[q], [nx, nz] = S.road[q + 1], l = Math.hypot(nx - mx, nz - mz), ox = -(nz - mz) / l * 8, oz = (nx - mx) / l * 8; stand(mx + ox, mz + oz, [(nx - mx) / l, 0, (nz - mz) / l], 3.0, 0.62, 0.42, { rings: shape(0.75), cut: 0.4 }); }
    gb.light = l0; // (the crown is kept clear: nothing to confuse with the stones)
  },
  // the hamlet: cottages along a lane from the jetty, a chapel, gardens; a jetty out over the water
  mirrormere(gb, S, H, area) {
    const rng = new RNG(7301), WL = MERE.wl, y0 = WL + 3.2, o = (lx, lz) => [S.x + lx, S.z + lz]; S.clear = [[140, 0, 30], [175, 0, 30], [210, 0, 30], [245, 0, 30], [274, -24, 22]].map(([a, b, r]) => [...o(a, b), r]);
    // the lane, laid as a dirt strip
    const lane = [[126, 2], [160, 0], [200, -2], [240, 0], [280, 0]].map(([a, b]) => o(a, b)); drapeStrip(gb, 'rDirt', resampleEven(lane, 3), 4, { lift: 0.07 });
    const homes = [[150, -14, 0], [178, -14, 0], [214, -15, 0], [252, -14, 0], [162, 15, Math.PI], [198, 16, Math.PI], [236, 15, Math.PI]];
    homes.forEach(([lx, lz, rot], k) => {
      const [x, z] = o(lx, lz), r2 = new RNG(7310 + k); gb.setXf(x, z, rot, y0 - 0.1);
      makeBuilding(area, gb, r2, { fp: { x0: -4.5, z0: -3.2, x1: 4.5, z1: 3.2 }, stories: 1, style: r2.pick(['timber2', 'plaster', 'stone']), roof: 'gable', roofKey: 'roofThatch', roofTint: [1, 0.95, 0.85], doorT: 0.5, found: 0.6, chimney: 0.9, wealth: 0.8 });
      gb.xf = null; const [gx, gz] = xfP(makeXf(x, z, rot), 0, -9); drapePatch(gb, k % 3 ? 'fGreens' : 'fPlowed', makeXf(gx, gz, rot), -4, -3, 4, 3, { cell: 3, lift: 0.05, uvFrame: true }); // a kitchen garden behind
    });
    // the chapel, at the head of the lane, its little bell-cote over the door
    { const [x, z] = o(274, -26), r2 = new RNG(7320); gb.setXf(x, z, 0, y0 - 0.1);
      makeBuilding(area, gb, r2, { fp: { x0: -4, z0: -7, x1: 4, z1: 7 }, h: 5.2, style: 'stone', roof: 'gable', roofKey: 'roofSlate', doorT: 0.5, found: 0.6, chimney: 0, alongX: false, winRate: 0.8 });
      gb.tint = [0.8, 0.8, 0.82]; gb.box(-1.6, -0.6, -10.2, 1.6, 12, -7, { side: 'stone', top: 'stone' }, 2, 2); gb.tint = null; gb.cone('roofSlate', 0, -8.6, 2.4, 12, 7, 4, 2); gb.xf = null; // the steeple, at the far end from the door
      const [sx, sz] = xfP(makeXf(x, z, 0), 0, -8.6); siteCol(area, sx, sz, 0, 1.6, 1.6, y0 - 1, y0 + 19); }
    // the jetty and two boats drawn up beside it
    { const [x, z] = o(128, 2), ang = -Math.PI / 2; gb.setXf(x, z, ang, WL);
      gb.box(-1.4, 0.35, 0, 1.4, 0.6, 40, { side: 'woodDark', top: 'wood' }, 2, 2);
      for (let t = 2; t < 40; t += 4) for (const s of [-1.2, 1.2]) gb.box(s - 0.14, -3.5, t - 0.14, s + 0.14, 0.6, t + 0.14, 'woodDark', 1, 1);
      for (const [bx, bz] of [[3, 8], [-3.2, 17]]) gb.box(bx - 0.8, -0.2, bz - 2.2, bx + 0.8, 0.45, bz + 2.2, { side: 'woodDark', top: 'wood' }, 1, 1);
      gb.xf = null; const [jx, jz] = xfP(makeXf(x, z, ang), 0, 20); siteCol(area, jx, jz, ang, 1.4, 20, WL - 5, WL + 0.6); }
    // the lake itself
    { const g = gb.grp('wStream'), base = g.p.length / 3, n = 72; g.p.push(S.x, WL, S.z); g.u.push(S.x / 6, S.z / 6); g.c.push(0.74, 0.86, 0.9);
      for (let k = 0; k <= n; k++) { const a = k / n * Math.PI * 2, rr = mereR(S.x + Math.cos(a) * 100, S.z + Math.sin(a) * 100) + 3, x = S.x + Math.cos(a) * rr, z = S.z + Math.sin(a) * rr; g.p.push(x, WL, z); g.u.push(x / 6, z / 6); g.c.push(0.8, 0.9, 0.92); if (k) g.i.push(base, base + k, base + k + 1, base, base + k + 1, base + k); } }
    // an orchard on the slope above the hamlet, and a few rocks along the shore
    for (let q = 0; q < 6; q++) { const a = rng.range(-1.6, 1.6), r = mereR(S.x + Math.cos(a) * 100, S.z + Math.sin(a) * 100) + rng.range(2, 6), x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; boulder(gb, 'boulder', x, H(x, z), z, rng.range(0.4, 0.9), rng); }
    S.villagers = homes.map(([lx, lz, rot]) => { const [x, z] = xfP(makeXf(S.x + lx, S.z + lz, rot), 0, 6.5); return [x, z]; });
  },
  // the pass closed at its crest: a gatehouse astride the road, its gate standing open, a wall from it to the tower on the west and into the
  // rock on both sides; the guard house and its yard behind the wall, on the south. All of it in the gate's own frame (+z: south, along the road)
  kestrel(gb, S, H, area) {
    const [gx, gz] = [S.x + KES.gate[0], S.z + KES.gate[1]], Y = H(gx, gz), f = makeXf(gx, gz, KES.ang, Y), rng = new RNG(7401), [tx, tz] = KES.tower; S.gate = [gx, gz];
    const g = (x, z) => H(...xfP(f, x, z)) - Y, low = (x0, z0, x1, z1) => { let m = 1e9; for (let i = 0; i <= 2; i++) for (let j = 0; j <= 2; j++) m = Math.min(m, g(lerp(x0, x1, i / 2), lerp(z0, z1, j / 2))); return m; }; // (the ground there, from the road's at the gate)
    const col = (a, b, c, d, e, h) => addOCol(area, f, a, b, c, d, e, h), at = (x, z, r) => [...xfP(f, x, z), r]; S.clear = [at(0, 0, 30), at(-20, 5, 26), at(tx, tz, 24), at(-8, 16, 22), at(0, 32, 16), at(0, -32, 16)];
    const OLD = [0.93, 0.92, 0.9], DARK = [0.42, 0.41, 0.42], QUOIN = [0.86, 0.83, 0.76]; gb.xf = f; gb.tint = OLD;
    // a battlement along x or z: merlons on a low parapet
    const battle = (x0, z0, x1, z1, y, h = 1.0) => { const al = x1 - x0 > z1 - z0, L = al ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round((L - 1.1) / 2)), st = (L - 1.1) / n; gb.box(x0, y, z0, x1, y + 0.55, z1, 'stone', 3, 3);
      for (let k = 0; k <= n; k++) { const o = k * st; al ? gb.box(x0 + o, y + 0.55, z0, x0 + o + 1.1, y + 0.55 + h, z1, 'stone', 3, 3) : gb.box(x0, y + 0.55, z0 + o, x1, y + 0.55 + h, z0 + o + 1.1, 'stone', 3, 3); } };
    // dressed corner stones up a corner at (x, z): sx, sz point out of it
    const quoins = (x, z, sx, sz, y0, y1) => { gb.tint = QUOIN; for (let y = y0, k = 0; y < y1 - 0.3; y += 0.6, k++) { const a = k % 2 ? 0.9 : 0.55, b = k % 2 ? 0.55 : 0.9; gb.box(Math.min(x + sx * 0.05, x - sx * a), y, Math.min(z + sz * 0.05, z - sz * b), Math.max(x + sx * 0.05, x - sx * a), Math.min(y1, y + 0.54), Math.max(z + sz * 0.05, z - sz * b), 'ashlar', 1.4, 1.4); } gb.tint = OLD; };
    const slit = (x, y, z, nx, nz, w = 0.34, h = 1.3) => { gb.tint = [0.16, 0.15, 0.15]; gb.quad('stone', [x + nx * 0.04 - nz * w / 2, y, z + nz * 0.04 + nx * w / 2], [nz, 0, -nx], [0, 1, 0], w, h, 1, 1); gb.tint = QUOIN; gb.box(x - (nz ? w / 2 + 0.16 : 0.08), y + h, z - (nx ? w / 2 + 0.16 : 0.08), x + (nz ? w / 2 + 0.16 : 0.08), y + h + 0.2, z + (nx ? w / 2 + 0.16 : 0.08), 'ashlar', 1, 1); gb.tint = OLD; };

    /* the gatehouse: 10.4 m wide, 8 m through; a round-arched way 4.4 m wide, a room over it under a slate roof */
    const W = 5.2, D = 4, A = 2.2, V = 4.7, T = 8.6, B = low(-W, -D, W, D) - 1.6, sp = V - A;
    for (const sg of [-1, 1]) { const x0 = sg > 0 ? A : -W, x1 = sg > 0 ? W : -A; gb.box(x0, B, -D, x1, T, D, { side: 'stone', top: null }, 3, 3); col(x0, -D, x1, D, B, T + 1.5); }
    gb.box(-A, V, -D, A, T, D, { side: 'stone', top: null }, 3, 3, { skip: 'ew' }); col(-A, -D, A, D, V, T + 1.5);
    { const n = 10, P = (k, r) => { const a = Math.PI * k / n; return [-Math.cos(a) * r, sp + Math.sin(a) * r]; };
      for (let k = 0; k < n; k++) { const [ax, ay] = P(k, A), [bx, by] = P(k + 1, A), am = Math.PI * (k + 0.5) / n; gb.tint = DARK;
        gb.quad4('stone', [ax, ay, -D], [bx, by, -D], [bx, by, D], [ax, ay, D], [k * 0.3, 0], [(k + 1) * 0.3, 0], [(k + 1) * 0.3, 2.7], [k * 0.3, 2.7], [Math.cos(am), -Math.sin(am), 0]); // the vault
        for (const sg of [-1, 1]) { const zf = sg * D; gb.tint = OLD; gb.quad4('stone', [ax, ay, zf], [bx, by, zf], [bx, V + 0.01, zf], [ax, V + 0.01, zf], [ax / 3, ay / 3], [bx / 3, by / 3], [bx / 3, V / 3], [ax / 3, V / 3], [0, 0, sg]); } }
      for (let k = 0; k < 11; k++) for (const sg of [-1, 1]) { const a0 = Math.PI * k / 11, a1 = Math.PI * (k + 1) / 11, r1 = A + (k % 2 ? 0.5 : 0.72), zf = sg * (D + 0.05), q = (a, r) => [-Math.cos(a) * r, sp + Math.sin(a) * r, zf]; gb.tint = k % 2 ? [0.76, 0.73, 0.67] : QUOIN; gb.quad4('ashlar', q(a0, A), q(a1, A), q(a1, r1), q(a0, r1), [0, 0], [0.5, 0], [0.5, 0.4], [0, 0.4], [0, 0, sg]); } // the ring of dressed stones round either arch
      gb.tint = DARK; for (const sg of [-1, 1]) gb.quad('stone', [sg * (A - 0.01), B, sg > 0 ? -D : D], [0, 0, sg], [0, 1, 0], 2 * D, sp - B, 3, 3); } // the passage's sides, in its shade
    for (const sg of [-1, 1]) for (const sz of [-1, 1]) { quoins(sg * W, sz * D, sg, sz, B + 0.8, T); quoins(sg * A, sz * D, -sg, sz, B + 0.8, sp); }
    for (const sg of [-1, 1]) { gb.tint = null; const x = sg * (A - 0.02), x2 = sg * (A - 0.2); gb.box(Math.min(x, x2), -0.25, 0.6, Math.max(x, x2), sp + 0.5, 2.75, 'woodDark', 1, 1); for (const y of [0.35, 1.9]) gb.box(Math.min(x, x2 - sg * 0.04), y, 0.6, Math.max(x, x2 - sg * 0.04), y + 0.14, 2.75, 'iron', 1, 1); col(Math.min(x, x2), 0.6, Math.max(x, x2), 2.75, -1, sp + 0.5); } // the gate's two leaves, folded back against the walls
    for (let x = -1.8; x <= 1.81; x += 0.6) { const top = sp + Math.sqrt(A * A - x * x); gb.box(x - 0.06, V - 1.25, -2.66, x + 0.06, top, -2.54, 'iron', 1, 1); } for (const y of [V - 1.0, V - 0.45]) { const w = Math.sqrt(Math.max(0.1, A * A - (y - sp) ** 2)); gb.box(-w, y, -2.67, w, y + 0.12, -2.53, 'iron', 1, 1); } // the portcullis, drawn up
    gb.tint = OLD; for (const sg of [-1, 1]) { slit(sg * 3.7, 2.2, -D, 0, -1); for (const x of [-2.4, 2.4]) slit(x, V + 1.6, sg * D, 0, sg, 0.5, 1.0); }
    gb.box(-W - 0.2, T - 0.3, -D - 0.2, W + 0.2, T, D + 0.2, 'stone', 3, 3, { skip: 't' }); gb.box(-W - 0.2, T - 0.05, -D - 0.2, W + 0.2, T, D + 0.2, 'stone', 3, 3); // (a string course, and the floor of the walk)
    battle(-W - 0.2, -D - 0.2, W + 0.2, -D + 0.3, T); battle(-W - 0.2, D - 0.3, W + 0.2, D + 0.2, T); battle(-W - 0.2, -D + 0.3, -W + 0.3, D - 0.3, T); battle(W - 0.3, -D + 0.3, W + 0.2, D - 0.3, T);
    gb.box(-3.6, T, -2.5, 3.6, T + 1.5, 2.5, 'stone', 3, 3); gb.tint = null; hipRoof(gb, 'roofSlate', -3.6, -2.5, 3.6, 2.5, T + 1.5, 2.6, 0.3); // the roof of the gate's room, behind the battlements

    /* the wall: from the gatehouse to the tower, from the tower into the rock, and from the gatehouse into the rock on the other side */
    const TW = 5.6, wall = (xa, xb, z0, z1, base) => { const n = Math.max(1, Math.round((xb - xa) / 3)), st = (xb - xa) / n; 
      for (let k = 0; k < n; k++) { const x0 = xa + k * st, x1 = x0 + st, gm = g((x0 + x1) / 2, (z0 + z1) / 2), top = clamp(Math.round((gm + 4.6) / 1.2) * 1.2, base, base + 1.2), b = low(x0, z0, x1, z1) - 1.6; if (b + 1.6 > top - 1.5) continue; gb.tint = OLD; // (it ends where it runs into the rock)
        gb.box(x0 - 0.02, b, z0, x1 + 0.02, top, z1, 'stone', 3, 3); gb.box(x0, top, z0 - 0.12, x1, top + 0.55, z0 + 0.45, 'stone', 3, 3); gb.box(x0 + st * 0.22, top + 0.55, z0 - 0.12, x0 + st * 0.78, top + 1.5, z0 + 0.45, 'stone', 3, 3); col(x0 - 0.05, z0, x1 + 0.05, z1, b, top + 1.5); } };
    wall(tx + TW, -W, 0.1, 2.0, 6.2); wall(-46, tx - TW, 0.6, 2.4, 6.2); wall(W, 20, -0.6, 1.2, 6.2);

    /* the tower: four storeys of old masonry on a battered foot, a battlement carried out on corbels, a slate cap-house, the beacon */
    { const y0 = low(tx - TW, tz - TW, tx + TW, tz + TW), yb = y0 - 1.8, top = 25; gb.tint = OLD;
      gb.box(tx - TW, yb, tz - TW, tx + TW, top, tz + TW, 'stone', 3.2, 3.2); col(tx - TW, tz - TW, tx + TW, tz + TW, yb, top + 1.6);
      const e = 0.9, yf = y0 + 3.4, c0 = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; for (let k = 0; k < 4; k++) { const [ax, az] = c0[k], [bx, bz] = c0[(k + 1) % 4], P = (sx, sz, r, y) => [tx + sx * r, y, tz + sz * r]; gb.quad4('stone', P(ax, az, TW + e, yb), P(bx, bz, TW + e, yb), P(bx, bz, TW + 0.02, yf), P(ax, az, TW + 0.02, yf), [0, 0], [4, 0], [3.7, 1.6], [0.3, 1.6], [(ax + bx) / 2, 0.2, (az + bz) / 2]); } // the foot
      for (const [sx, sz] of c0) quoins(tx + sx * TW, tz + sz * TW, sx, sz, yf, top - 1);
      gb.tint = [0.85, 0.83, 0.8]; for (let k = 0; k < 9; k++) { const o = -TW + 0.25 + k * (2 * TW - 0.5) / 8; for (const sg of [-1, 1]) { gb.box(tx + o - 0.22, top - 1.0, tz + sg * TW - (sg < 0 ? 0.6 : 0), tx + o + 0.22, top - 0.3, tz + sg * TW + (sg > 0 ? 0.6 : 0), 'stone', 1, 1, { skip: '' }); gb.box(tx + sg * TW - (sg < 0 ? 0.6 : 0), top - 1.0, tz + o - 0.22, tx + sg * TW + (sg > 0 ? 0.6 : 0), top - 0.3, tz + o + 0.22, 'stone', 1, 1); } } // corbels
      const R = TW + 0.6; gb.tint = OLD; gb.box(tx - R, top - 0.3, tz - R, tx + R, top + 0.1, tz + R, { side: 'stone', top: 'flag', bottom: 'stone' }, 3, 3);
      battle(tx - R, tz - R, tx + R, tz - R + 0.5, top + 0.1); battle(tx - R, tz + R - 0.5, tx + R, tz + R, top + 0.1); battle(tx - R, tz - R + 0.5, tx - R + 0.5, tz + R - 0.5, top + 0.1); battle(tx + R - 0.5, tz - R + 0.5, tx + R, tz + R - 0.5, top + 0.1);
      gb.box(tx - 3.4, top, tz - 2.8, tx + 1.8, top + 2.4, tz + 2.8, 'stone', 3, 3); gb.tint = null; gableRoof(gb, 'roofSlate', 'stone', tx - 3.4, tz - 2.8, tx + 1.8, tz + 2.8, top + 2.4, 2.8, 0.3, true); // the cap-house over the stair
      gb.tint = OLD; for (const [y, o] of [[7.5, 0], [12.5, -1.8], [12.5, 1.8], [18, 0]]) for (const [nx, nz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) slit(tx + nx * TW + nz * o, y, tz + nz * TW + nx * o, nx, nz, y > 15 ? 0.7 : 0.42, y > 15 ? 1.4 : 1.2);
      // its door, on the yard, over a few steps
      { const dx = tx + TW + e * 0.6, dz = tz + 2.2, dy = g(dx + 1.2, dz); gb.tint = QUOIN; gb.box(tx + TW - 0.2, dy, dz - 0.95, dx + 0.25, dy + 2.75, dz + 0.95, 'ashlar', 1.4, 1.4); gb.tint = null; gb.quad('woodDark', [dx + 0.27, dy + 0.2, dz + 0.6], [0, 0, -1], [0, 1, 0], 1.2, 2.1, 1, 1); gb.tint = OLD; gb.box(dx, dy - 1, dz - 0.95, dx + 1.0, dy + 0.18, dz + 0.95, 'stone', 1.5, 1.5); }
      // the beacon: an iron basket on its post over the south-east corner, by the flagstaff
      gb.tint = null; const [bx, bz] = [tx + 3.7, tz + 3.7]; gb.box(bx - 0.12, top, bz - 0.12, bx + 0.12, top + 2.6, bz + 0.12, 'woodDark', 1, 1); gb.cyl('iron', bx, bz, 0.6, top + 2.6, top + 3.3, 8, 1, 1); gb.cyl('iron', bx, bz, 0.3, top + 2.35, top + 2.6, 8, 1, 1); gb.disc('woodDark', bx, top + 3.2, bz, 0.58, 8, 1);
      const [wx, wz] = xfP(f, bx, bz); this.glowAt(S, wx, Y + top + 3.6, wz); const [px, pz] = [tx + 3.7, tz - 3.7]; gb.box(px - 0.1, top, pz - 0.1, px + 0.1, top + 8, pz + 0.1, 'woodDark', 1, 1); const [qx, qz] = xfP(f, px, pz); S.flags = [[qx, Y + top + 7.0, qz, 0.4]]; }

    /* the guard house, against the wall beside the gate: its door on the road; the toll bar, a trough, the winter's wood */
    { const x = -11.2, z = 7.0, y = low(x - 5.2, z - 3, x + 5.2, z + 3); gb.setXf(...xfP(f, x, z), KES.ang + Math.PI / 2, Y + y + 0.35); makeBuilding(area, gb, rng, { fp: { x0: -3.6, z0: -5, x1: 3.6, z1: 5 }, stories: 1, style: 'stone', roof: 'gable', roofKey: 'roofSlate', alongX: false, doorT: 0.5, found: 1.4, chimney: 1, pitch: 0.95 }); gb.xf = f;
      const by = g(3.3, 9); gb.tint = null; gb.box(3.0, by - 0.4, 8.8, 3.3, by + 1.3, 9.1, 'woodDark', 1, 1); col(3.0, 8.8, 3.3, 9.1, by - 1, by + 1.3); // the toll bar's post, and the bar swung up
      const c = Math.cos(1.05), sn = Math.sin(1.05), B0 = [3.15, by + 1.15, 8.95], q = (l, w) => [B0[0] - c * l + sn * w, B0[1] + sn * l + c * w]; for (const zz of [8.68, 8.8]) gb.quad4('woodDark', [...q(-1.1, -0.08), zz], [...q(5.4, -0.08), zz], [...q(5.4, 0.08), zz], [...q(-1.1, 0.08), zz], [0, 0], [4, 0], [4, 0.15], [0, 0.15], [0, 0, zz < 8.7 ? -1 : 1]); for (const w of [-0.08, 0.08]) gb.quad4('woodDark', [...q(-1.1, w), 8.68], [...q(5.4, w), 8.68], [...q(5.4, w), 8.8], [...q(-1.1, w), 8.8], [0, 0], [4, 0], [4, 0.1], [0, 0.1], [sn * Math.sign(w), c * Math.sign(w), 0]);
      const wy = g(-19, 3.8) + 0.2; for (let k = 0; k < 3; k++) for (let j = 0; j < 5 - k; j++) gb.box(-20.2 + j * 0.62 + k * 0.31, wy - 0.1 + k * 0.42, 3.0, -19.66 + j * 0.62 + k * 0.31, wy + 0.3 + k * 0.42, 4.6, { side: 'woodDark', top: 'wood' }, 1, 1); col(-20.3, 3.0, -17.0, 4.6, wy - 1, wy + 1.1);
      const ty = g(-7, 14); gb.tint = OLD; gb.box(-8.6, ty - 0.4, 13.6, -6.2, ty + 0.6, 14.4, { side: 'stone', top: null }, 1.5, 1.5); gb.tint = [0.5, 0.6, 0.7]; gb.quad('stone', [-8.5, ty + 0.5, 14.3], [1, 0, 0], [0, 0, -1], 2.2, 0.6, 2, 2); gb.tint = null; col(-8.6, 13.6, -6.2, 14.4, ty - 1, ty + 0.6); }
    gb.tint = null; gb.xf = null;
    for (let q = 0; q < 16; q++) { const sg = q % 2 ? 1 : -1, z = rng.range(-70, 60), x = kesMid(z) + sg * (kesFloor(sg > 0 ? 50 : -50, z) + rng.range(-3.5, 0)), X = S.x + x, Z = S.z + z, [lx, lz] = oLocal(f, X, Z); if (lz > -3 && lz < 20) continue; boulder(gb, 'boulder', X, H(X, Z), Z, rng.range(0.5, 1.5), rng); } // fallen rock at the foot of the crags
  },
  // the lighthouse at the tip of the headland, its keeper's cottage beside it
  gullscar(gb, S, H, area) {
    const rng = new RNG(7501), [lx, lz] = GULL.light, y = H(lx, lz) - 0.5; S.clear = [[lx, lz, 12], [lx - 4, lz - 22, 12]];
    gb.tint = [1.15, 1.15, 1.12]; gb.cyl('plaster', lx, lz, 5.6, y, y + 36, 14, 4, 4); gb.tint = null; gb.cyl('roofRed', lx, lz, 5.65, y + 17, y + 22, 14, 3, 3); // a red band, to be known by from the sea
    gb.cyl('stone', lx, lz, 5.0, y - 1.5, y + 1.2, 14, 3, 3); gb.cyl('iron', lx, lz, 3.6, y + 36, y + 40, 10, 2, 2); gb.cone('roofRed', lx, lz, 5, y + 40, 5.5, 12, 3); gb.disc('flag', lx, y + 36, lz, 5.65, 14, 3);
    for (let wy = 4; wy < 34; wy += 5) if (wy < 16 || wy > 23) gb.quad('winB', [lx - 0.45, y + wy, lz + 5.63], [1, 0, 0], [0, 1, 0], 0.9, 1.4, 1, 1, { fixedUV: true });
    siteCol(area, lx, lz, 0, 5.8, 5.8, y - 2, y + 46);
    this.glowAt(S, lx, y + 38, lz, 9);
    const cx = lx - 4, cz = lz - 22, cy = H(cx, cz); gb.setXf(cx, cz, 0.15, cy - 0.1); makeBuilding(area, gb, rng, { fp: { x0: -5, z0: -3.5, x1: 5, z1: 3.5 }, stories: 1, style: 'plaster', roof: 'gable', roofKey: 'roofSlate', doorT: 0.4, found: 0.8, chimney: 1 }); gb.xf = null;
    drapeStrip(gb, 'rDirt', resampleEven([[cx + 1, cz + 4], [lx - 1, lz - 6]], 3), 2.4, { lift: 0.07 });
  },
  glowAt(S, x, y, z, s = 5) { Sites.glows.push([x, y, z, s]); },
};
