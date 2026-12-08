/* =====================================================================
   Water: the rivers of a country, planned for the whole of it at once
   (the home country at load, the others as the player nears them).
   The ground is flooded up from the sea on a coarse grid, so every hollow
   finds a way out; water gathers downhill, and where enough of it has
   gathered a river runs, in a valley cut for it. Smaller rivers join larger
   ones and all of them reach the sea. Near the city one stream is laid by
   hand: it rises north of Pilgrim's Rise and meets the bay east of the walls.
   A country away from the sea is flooded up from the gap in its border
   instead: all its water leaves there as one great river, which enters the
   next country at the same point, at the same level and width (edgeFeat),
   so a river crosses a border without a seam and still runs downhill.
   ===================================================================== */
const LAND = { ready: false, rivers: [], segs: null, hash: null, HC: 160, ms: 0 }; // the home country's
const GREAT = 90e6; // m² of land a great river drains where it enters a country (its width is at its limit by then)
/* ---------- the countries ---------- */
const World = {
  map: new Map(), list: [], home: null, only: null, _k: null, _n: [],
  key(i, j) { return (i + 32768) * 65536 + j + 32768; },
  get(i, j) { if (isHomeTile(i, j)) return this.home; return this.map.get(this.key(i, j)); },
  // the country a point lies in (undefined if it is not planned)
  at(x, z) { const K = this._k; if (K && x >= K.x0 && x < K.x1 && z >= K.z0 && (z < K.z1 || K.j1)) return K; const N = this.get(tileI(x), tileJ(z)); if (N) this._k = N; return N; },
  // the countries within m of a point (its own first)
  around(x, z, m) { const out = this._n; out.length = 0; const K = this.at(x, z); if (K) out.push(K);
    if (K && x - K.x0 >= m && K.x1 - x >= m && z - K.z0 >= m && (K.z1 - z >= m || K.j1)) return out;
    for (let a = -1; a <= 1; a += 2) for (let b = -1; b <= 1; b += 2) { const N = this.get(tileI(x + a * m), tileJ(z + b * m)); if (N && !out.includes(N)) out.push(N); }
    return out; },
  // the countries a box touches
  inBox(x0, z0, x1, z1, m = 0) { const out = []; for (let i = tileI(x0 - m); i <= tileI(x1 + m); i++) for (let j = tileJ(z0 - m); j <= tileJ(z1 + m); j++) { const N = this.get(i, j); if (N && !out.includes(N)) out.push(N); } return out; },
  make(i, j) { const home = isHomeTile(i, j); if (home) { i = 0; j = 0; }
    const x0 = WORLD.x0 + i * TILE, z0 = WORLD.z0 + j * TILE, K = { i, j, home, x0, z0, x1: home ? WORLD.x1 : x0 + TILE, z1: home ? WORLD.z1 : z0 + TILE, j1: home || j >= 1, state: 0, land: home ? LAND : { ready: false, rivers: [], segs: null, hash: null, HC: 160, ms: 0 } };
    K.land.K = K; if (home) this.home = K; else this.map.set(this.key(i, j), K); this.list.push(K); return K; },
};
World.make(0, 0);
const LAND_C = 100;                                                  // the planning grid
const landZone = (x, z) => Math.abs(x) < 640 && z > -700;           // the surveyed land and its fields: no planned river comes in here
// the stream by the city, laid by hand: from its spring north of Pilgrim's Rise, down the valley east of the fields, under the East road to the beach
const HAND_RIVER = [[225, -548], [262, -520], [313, -475], [360, -425], [407, -378], [447, -335], [474, -275], [505, -215], [526, -150], [536, -80], [540, -20], [538, 40], [527, 95], [507, 150], [499, 195], [505, 250]];
const HAND_BRIDGE = { x: 540, z: -20 };                              // where the road east crosses it

function smin(a, b, k) { const h = clamp(0.5 + 0.5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h); }

// the river valleys cut into the raw ground: around a river the land is let down by as much as the river needs (fading out with distance,
// so the hills keep their shape), and the floor beside the water is laid level a little above it
const LS = 12; // floats per valley segment: ax az bx bz, water level at a and b, floor half-width, cut at a and b, reach, width, planned (1) or laid by hand (0)
// the planned rivers leave the surveyed land round the city as it is
const zoneFade = (x, z) => Math.max(smoothstep(500, 640, Math.abs(x)), smoothstep(-560, -700, z));
function landCarve(x, z, h) {
  const o = World.only; if (o) return o.land.segs ? carveK(o.land, x, z, h) : h; // (a country is planned from its own rivers alone)
  let out = h; for (const K of World.around(x, z, 1500)) if (K.land.segs) { const v = carveK(K.land, x, z, h); if (v < out) out = v; }
  return out;
}
function carveK(L, x, z, h) {
  const list = L.hash.get((Math.floor(x / L.HC) + 4096) * 8192 + Math.floor(z / L.HC) + 4096); if (!list) return h;
  // each river near by gives the ground its own valley profile; the lowest of them wins. (Taking the cut from one river and the floor
  // from another, as before, stepped the ground by tens of metres where two rivers at different levels run side by side.)
  const S = L.segs; let out = h, zf = -1;
  for (let q = 0; q < list.length; q++) {
    const o = list[q] * LS, ax = S[o], az = S[o + 1], dx = S[o + 2] - ax, dz = S[o + 3] - az, R = S[o + 9];
    let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const ex = x - ax - dx * t, ez = z - az - dz * t, d2 = ex * ex + ez * ez; if (d2 > R * R) continue;
    const d = Math.sqrt(d2), Fw = S[o + 6], c0 = S[o + 7] + (S[o + 8] - S[o + 7]) * t;
    let k = 1; if (S[o + 11] > 0) { if (zf < 0) zf = zoneFade(x, z); k = zf; if (k <= 0) continue; }
    const cut = c0 * (1 - smoothstep(Fw, R, d)) * k, floor = S[o + 4] + (S[o + 5] - S[o + 4]) * t + 0.5 + 0.4 * smoothstep(3, 8, S[o + 10]);
    let v = Math.max(h - cut, Math.min(h, floor)); // never let down below the river's own floor
    const fw = (1 - smoothstep(Fw * 0.5, Fw + 8, d)) * k;
    if (fw > 0 && !(v < floor && h < SEA + 1)) v += (floor - v) * fw; // the floor beside the water laid level (the sea and the beach at a river's mouth keep their own ground)
    if (v < out) out = v;
  }
  return out;
}
function riverD(x, z) { const K = World.only || World.at(x, z), T = K && K.land.rd; if (!T) return 9999; const fx = (x - T.X0) / T.C, fz = (z - T.Z0) / T.C, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= T.NI - 1 || j >= T.NJ - 1) return 9999; const u = fx - i, v = fz - j, k = j * T.NI + i, D = T.D; return lerp(lerp(D[k], D[k + 1], u), lerp(D[k + T.NI], D[k + T.NI + 1], u), v); }
function terrainRaw(x, z) { const h = terrainBase(x, z); return siteFix(x, z, landCarve(x, z, h)); } // the sites' fixed ground last: no river is cut through it
// the nearest river to a point within reach r: { d, w } (distance to the middle of the water, its width there), or null. Measured to the water's
// own course (its meanders), not the valley's broad line, which the water wanders off by tens of metres
function riverNear(x, z, r = 40) {
  let best = null, bd = r;
  if (World.only) { const b = riverNearK(World.only.land, x, z, bd); return b; }
  for (const K of World.around(x, z, r + 700)) { const b = riverNearK(K.land, x, z, bd); if (b) { best = b; bd = b.d; } }
  return best;
}
function riverNearK(L, x, z, r) {
  if (!L.wh) return null; const WH = L.wh, C = WH.C; let best = null, bd = r;
  for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) {
    const list = WH.get((i + 4096) * 8192 + j + 4096); if (!list) continue;
    for (let m = 0; m < list.length; m += 2) { const R = L.rivers[list[m]], q = list[m + 1], [ax, az] = R.P[q - 1], [bx, bz] = R.P[q], dx = bx - ax, dz = bz - az;
      let t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1); t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t); if (d < bd) { bd = d; best = { d, w: R.w[q - 1] + (R.w[q] - R.w[q - 1]) * t }; } }
  }
  return best;
}

// the home country, at load: planned in one go, from the land as it was before the world went on (so it comes out as it always did)
function planLand() {
  if (LAND.ready) return;
  const K = World.home; LEGACY = 1; World.only = K; try { const g = planLandGen(K); while (!g.next().done); } finally { LEGACY = 0; World.only = null; }
  placeHomePasses();
}
// the home country's three passes are cut where none of its rivers runs across the way through, and the col is not let into the ground
// a river runs over: a river was planned on the mountain as it stood, and would be left hanging in the air where the ground is taken
// from under it. (The home country is always planned first, so the countries beyond find the passes here)
function placeHomePasses() {
  const pts = []; for (const R of LAND.rivers) for (let q = 0; q < R.P.length; q += 2) { const [x, z] = R.P[q]; if (rimDist0(x, z) < 3800) pts.push([x, z]); }
  for (const [vert, n, m] of [[1, 0, 1], [1, 2, 1], [0, 0, 0]]) {
    const f = edgeFeat(vert, n, m); if (f.pass !== f.pass) continue;
    const line = (vert ? WORLD.x0 : WORLD.z0) + n * TILE, near = pts.filter(p => Math.abs((vert ? p[0] : p[1]) - line) < 7600);
    const s0 = (vert ? WORLD.z0 : WORLD.x0) + m * TILE, lo = s0 + 1400, hi = vert ? -1500 : s0 + TILE - 1400; let best = f.pass, bc = 1e12;
    for (let s = lo; s <= hi; s += 100) { let hit = 0; for (const p of near) { const d = Math.abs((vert ? p[1] : p[0]) - s); if (d < 520) hit += 1 - d / 520; } const c = hit * 300 + Math.abs(s - f.pass); if (c < bc) { bc = c; best = s; } }
    f.pass = best;
    // how far each place round the pass lies from a river (25 m grid): the col spares the ground within some hundreds of metres of one
    const C = 25, a0 = best - 2200, b0 = line - (n === 2 ? 7700 : HOME_FALL + 200), NI = Math.round(4400 / C) + 1, NJ = Math.round((7700 + HOME_FALL + 200) / C) + 1, D = new Float32Array(NI * NJ).fill(9999);
    for (const p of near) { const i = Math.round(((vert ? p[1] : p[0]) - a0) / C), j = Math.round(((vert ? p[0] : p[1]) - b0) / C); if (i >= 0 && j >= 0 && i < NI && j < NJ) D[j * NI + i] = 0; }
    _chamfer(D, NI, NJ, C); f.rd = { C, a0, b0, NI, NJ, D };
  }
}
// the heads of a few of the old rivers lie beyond the middle of the home mountains, on high ground that now falls away: those reaches are
// let go, once the plan they were part of is done (so nothing else of it changes; `full` keeps them for the fingerprint tool)
function trimHomeRivers() {
  const L = LAND, S = L.segs; let cut = 0;
  for (const R of L.rivers) { let q0 = 0; while (q0 < R.P.length && rimDist0(R.P[q0][0], R.P[q0][1]) < -330) q0++; if (!q0) continue; cut++;
    R.full = { P: R.P, w: R.w, wl: R.wl }; q0 = Math.min(q0, R.P.length - 2); R.P = R.P.slice(q0); R.w = R.w.slice(q0); R.wl = R.wl.slice(q0); }
  // (in the halved home a river kept may wander into the band in mid-course: there its valley stays, or it would run in a trench)
  const kept = HOME_HALF ? new SHash(60) : null; if (kept) for (const R of L.rivers) for (let q = 0; q < R.P.length; q += 2) { const [x, z] = R.P[q]; kept.add([x, z], [x, z, x, z]); }
  const keep = o => { if (!kept) return false; const mx = (S[o] + S[o + 2]) / 2, mz = (S[o + 1] + S[o + 3]) / 2, r = Math.hypot(S[o + 2] - S[o], S[o + 3] - S[o + 1]) / 2 + S[o + 6] + 25;
    return kept.query(mx - r, mz - r, mx + r, mz + r).some(p => Math.hypot(p[0] - mx, p[1] - mz) < r); };
  for (let o = 0; o < S.length; o += LS) if (rimDist0(S[o], S[o + 1]) < -330 && rimDist0(S[o + 2], S[o + 3]) < -330 && !keep(o)) { S[o + 6] = 0; S[o + 7] = 0; S[o + 8] = 0; S[o + 9] = 0; } // their valleys with them
  L.trimmed = cut; if (!cut) return;
  // the cells the water is looked up by, for the ground (wh) and for the ways (rh)
  const WH = new Map(), C = 48, rh = new Map();
  L.rivers.forEach((R, ri) => { for (let q = 1; q < R.P.length; q++) { const [ax, az] = R.P[q - 1], [bx, bz] = R.P[q];
    for (let i = Math.floor(Math.min(ax, bx) / C); i <= Math.floor(Math.max(ax, bx) / C); i++) for (let j = Math.floor(Math.min(az, bz) / C); j <= Math.floor(Math.max(az, bz) / C); j++) { const k = (i + 4096) * 8192 + j + 4096; let l = WH.get(k); if (!l) WH.set(k, l = []); l.push(ri, q); }
    const k = Math.floor(bx / 32) * 8192 + Math.floor(bz / 32); let l = rh.get(k); if (!l) rh.set(k, l = []); l.push(ri, q); } });
  for (const [k, l] of WH) WH.set(k, Int32Array.from(l)); WH.C = C; L.wh = WH; World.home.ways.rh = rh;
}
// the gaps in a country's border: the one its water leaves by (out), and those a great river comes in by (ins); each with the cell of the
// planning grid it lies in and the direction into the country
function countryGaps(K) {
  const out = { out: null, ins: [] }; if (K.home) return out;
  const d = drainDir(K.i, K.j), mk = (f, nx, nz) => { const p = f.vert ? [WORLD.x0 + f.n * TILE, f.gap] : [f.gap, WORLD.z0 + f.n * TILE]; return { f, x: p[0], z: p[1], nx, nz }; };
  if (d === 'S') out.out = mk(edgeFeat(0, K.j + 1, K.i), 0, -1); else if (d === 'W') out.out = mk(edgeFeat(1, K.i, K.j), 1, 0); else if (d === 'E') out.out = mk(edgeFeat(1, K.i + 1, K.j), -1, 0);
  const same = (f, K) => f.to && f.to[0] === K.i && f.to[1] === K.j;
  for (const [f, nx, nz] of [[edgeFeat(0, K.j, K.i), 0, 1], [edgeFeat(1, K.i, K.j), 1, 0], [edgeFeat(1, K.i + 1, K.j), -1, 0]]) if (f.gap === f.gap && same(f, K)) out.ins.push(mk(f, nx, nz));
  return out;
}
function* planLandGen(K) {
  const L = K.land, home = K.home;
  const t0 = performance.now(), C = LAND_C, M = home ? 480 : 800, X0 = K.x0 - M, Z0 = K.z0 - M; // (a border wanders up to 750 m off its line, and a country drains to its crest)
  const NI = Math.round((K.x1 - K.x0 + 2 * M) / C) + 1, NJ = Math.round((K.z1 - K.z0 + 2 * M) / C) + 1, n = NI * NJ;
  const H = new Float32Array(n), st = new Uint8Array(n); // st: 0 unseen, 1 reached, 2 kept out
  const gaps = countryGaps(K), cellAt = (x, z) => clamp(Math.round((z - Z0) / C), 0, NJ - 1) * NI + clamp(Math.round((x - X0) / C), 0, NI - 1);
  if (home) { for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const k = j * NI + i, x = X0 + i * C, z = Z0 + j * C; if (landZone(x, z) || siteZone(x, z, 60)) st[k] = 2; else H[k] = terrainBase(x, z); } }
  else for (let j = 0; j < NJ; j++) { for (let i = 0; i < NI; i++) { const k = j * NI + i, x = X0 + i * C, z = Z0 + j * C;
    // only the land inside the border crests is this country's to drain (and the way through a gap)
    if (rimEval(K.i, K.j, x, z) - 350 < 0) { const f = edgeAt(); if (!(RIM.us < 1100 && Math.abs(RIM.s - f.gap) < 160 && x > K.x0 - 60 && x < K.x1 + 60 && z > K.z0 - 60 && z < K.z1 + 60 && RIM.us > -1000 && ((gaps.out && gaps.out.f === f) || gaps.ins.some(g => g.f === f)))) { st[k] = 2; continue; } }
    H[k] = terrainBase(x, z);
    // (the river will cut its own way through the border at the gap: the ground there is no sill for the country to fill up behind)
    if (rimEval(K.i, K.j, x, z) - 350 < 700 && RIM.us < 1100) { const f = edgeAt(), d = Math.abs(RIM.s - f.gap); if (d < 160 && ((gaps.out && gaps.out.f === f) || gaps.ins.some(g => g.f === f))) H[k] = Math.min(H[k], f.wl + 3); } } if (World.due()) yield; }
  const outK = gaps.out ? cellAt(gaps.out.x, gaps.out.z) : -1, inK = gaps.ins.map(g => cellAt(g.x, g.z));
  if (outK >= 0) st[outK] = 0; for (const k of inK) st[k] = 0;
  const tGrid = performance.now();
  const flood = function* (H, st) {
  const F = new Float32Array(n), rec = new Int32Array(n).fill(-1);
  // flood up from the sea and from the edge of the grid (beyond the mountains), lowest first. (A country beyond the home one is closed
  // by its border crests: it floods from the sea or from its gap alone, so all of it drains that way)
  const hk = new Float64Array(n), hv = new Int32Array(n); let hn = 0;
  const push = (k, f) => { let i = hn++; while (i > 0) { const p = (i - 1) >> 1; if (hk[p] <= f) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = f; hv[i] = k; };
  const pop = () => { const top = hv[0], f = hk[--hn], v = hv[hn]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hn) break; if (c + 1 < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= f) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } hk[i] = f; hv[i] = v; return top; };
  const sea = new Uint8Array(n);
  for (let k = 0; k < n; k++) { if (st[k] === 2) continue; const i = k % NI, j = (k - i) / NI;
    if (k === outK) { st[k] = 1; F[k] = H[k] = Math.min(H[k], gaps.out.f.wl); push(k, F[k]); } // the gap: the country's water leaves here
    else if (H[k] < SEA) { sea[k] = 1; st[k] = 1; F[k] = H[k]; push(k, F[k]); } else if (home && (i === 0 || j === 0 || i === NI - 1 || j === NJ - 1)) { sea[k] = 2; st[k] = 1; F[k] = H[k]; push(k, F[k]); } }
  const order = new Int32Array(n); let on = 0;
  const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
  while (hn) {
    if (!home && (on & 255) === 0 && World.due()) yield;
    const k = pop(); order[on++] = k; const i = k % NI, j = (k - i) / NI, f = F[k];
    for (let d = 0; d < 8; d++) { const a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= NI || b >= NJ) continue; const q = b * NI + a; if (st[q]) continue;
      st[q] = 1; F[q] = Math.max(H[q], f + (d < 4 ? 0.02 : 0.028) * (home ? 1 : 0.2 + 1.6 * _h2(a, b, 5105))); rec[q] = k; push(q, F[q]); } // (beyond the home country the water finds a crooked way over level ground, not a ruled one)
  }
  // gather the water downhill, and note where each cell's water leaves the land: the sea (1) or the edge of the world (2)
  const A = new Float32Array(n), out = new Uint8Array(n);
  for (const k of inK) A[k] += GREAT / (C * C); // a great river comes in through a gap
  for (let t = on - 1; t >= 0; t--) { const k = order[t]; if (!sea[k]) { A[k] += 1; if (rec[k] >= 0) A[rec[k]] += A[k]; } }
  for (let t = 0; t < on; t++) { const k = order[t]; out[k] = k === outK ? 1 : sea[k] ? sea[k] : out[rec[k]]; }
  return { rec, sea, A, out, order, on }; };
  // the courses the water takes: where a river runs, its larger branch upstream of each cell, and the other branches
  const Amin = 1.6e6 / (C * C);                                  // a river once 1.6 km² of land drains to it
  // (more land than that on the chalk, which swallows its water; less in the fen and on the moor: the kind of country at each cell)
  let AK = null; if (!home) { AK = new Float32Array(n); for (let k = 0; k < n; k++) { const i = k % NI; AK[k] = regionP(X0 + i * C, Z0 + (k - i) / NI * C, RP.stream); } yield; }
  const courses = ({ rec, sea, A, out, order, on }) => {
  const ch = k => k >= 0 && !sea[k] && A[k] >= (AK ? Amin * AK[k] : Amin) && out[k] === 1;
  const main = new Int32Array(n).fill(-1), dHead = new Int32Array(n).fill(-1), dNext = new Int32Array(n).fill(-1);
  for (let t = 0; t < on; t++) { const k = order[t]; if (!ch(k) || k === outK) continue; const r = rec[k]; dNext[k] = dHead[r]; dHead[r] = k; if (main[r] < 0 || A[k] > A[main[r]]) main[r] = k; }
  // rivers from the mouth upstream along the larger branch; every other branch is a tributary that joins it
  const todo = []; if (outK >= 0 && ch(outK)) todo.push({ k: outK, parent: -1, at: -1 });
  for (let t = 0; t < on; t++) { const k = order[t]; if (k !== outK && ch(k) && sea[rec[k]] === 1) todo.push({ k, parent: -1, at: rec[k] }); }
  return { main, dHead, dNext, todo }; };
  const fl = yield* flood(H, st), { rec, sea, A, out, order, on } = fl, tFlood = performance.now(), { main, dHead, dNext, todo } = courses(fl);
  const widthOf = a => Math.min(16, 1.2 + 1.6 * Math.sqrt(a * C * C / 1e6));
  const rivers = [], rng = new RNG(5100 + WSEED * 7 + (home ? 0 : Math.floor(_h2(K.i, K.j, 5101) * 1e6)));
  for (let qi = 0; qi < todo.length; qi++) {
    const { k: k0, parent, at } = todo[qi]; const cells = [];
    for (let k = k0; k >= 0; k = main[k]) cells.push(k);
    if (cells.length < (parent < 0 ? 6 : 9)) continue;            // too short to be worth a river of its own
    cells.reverse();                                             // head to mouth
    const ri = rivers.length;
    for (let c = cells.length - 1; c >= 0; c--) for (let d = dHead[cells[c]]; d >= 0; d = dNext[d]) if (d !== main[cells[c]]) todo.push({ k: d, parent: ri, at: cells[c] });
    const pts = cells.map(k => { const i = k % NI; return [X0 + i * C, Z0 + (k - i) / NI * C]; });
    const area = cells.map(k => A[k]);
    if (parent < 0 && at >= 0) { const i = at % NI; pts.push([X0 + i * C, Z0 + (at - i) / NI * C]); area.push(area[area.length - 1]); }
    const R = { cells: pts, area, parent, k0, k1: cells[0], joinAt: at, end: parent < 0 ? (at < 0 ? 'gap' : 'sea') : 'join' };
    // through a gap: the river runs straight through the border's line at the gap, so the two countries' halves of it meet end to end
    const thru = (g, first) => { const P0 = R.cells, A0 = R.area, keep = P0.map(p => Math.hypot(p[0] - g.x, p[1] - g.z) > 260), far = P0.filter((_, q) => keep[q]), a = A0.filter((_, q) => keep[q]), e = [[g.x, g.z], [g.x + g.nx * 150, g.z + g.nz * 150]], a0 = a.length ? a[first ? 0 : a.length - 1] : A0[0];
      R.cells = first ? e.concat(far) : far.concat(e.reverse()); R.area = first ? [a0, a0].concat(a) : a.concat([a0, a0]); };
    if (R.end === 'gap') { R.gout = gaps.out; thru(gaps.out, false); }
    const gi = inK.indexOf(cells[0]); if (gi >= 0) { R.gin = gaps.ins[gi]; thru(R.gin, true); }
    rivers.push(R);
  }
  // the hand-laid stream: its spring, its valley and its mouth are fixed; it is treated like the rest from here on
  if (home) rivers.push({ cells: HAND_RIVER.map(p => p.slice()), area: HAND_RIVER.map((_, q) => (0.5 + 11.5 * (q / (HAND_RIVER.length - 1)) ** 1.4) * 1e6 / (C * C)), parent: -1, end: 'sea', hand: true });
  // the number each river's bends come from. They are drawn one after another, so a landmark that sends one river another way would change the
  // bends of every river after it: the home country's are drawn for the rivers as they run without the quiet sites, and a river that is still
  // there (by its mouth, or its spring) keeps the one it had
  let bends = null;
  if (home && SITES.some(S => S.quiet)) { QUIET = 1;
    const H0 = H.slice(), st0 = new Uint8Array(n); for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const k = j * NI + i, x = X0 + i * C, z = Z0 + j * C; if (landZone(x, z) || siteZone(x, z, 60)) st0[k] = 2; else if (SITES.some(S => S.quiet && !siteOff(S, x, z, 1800))) H0[k] = terrainBase(x, z); }
    QUIET = 0; const c0 = courses(yield* flood(H0, st0)), rng0 = new RNG(5100 + WSEED * 7); bends = { mouth: new Map(), head: new Map() };
    for (let qi = 0; qi < c0.todo.length; qi++) { const { k: k0, parent } = c0.todo[qi], cells = []; for (let k = k0; k >= 0; k = c0.main[k]) cells.push(k); if (cells.length < (parent < 0 ? 6 : 9)) continue;
      for (const k of cells) for (let d = c0.dHead[k]; d >= 0; d = c0.dNext[d]) if (d !== c0.main[k]) c0.todo.push({ k: d, parent: 0, at: k });
      const b = rng0.next(); bends.mouth.set(k0, b); bends.head.set(cells[cells.length - 1], b); }
    bends.hand = rng0.next(); }
  // each river's line: the grid's steps rounded off, broad bends, then the meanders of the water itself
  const segs = [], built = [];
  for (const R of rivers) {
    if (R.parent >= 0 && !built[R.parent]) continue;
    if (!home) yield;
    const mid = R.cells[R.cells.length >> 1], mk0 = home ? 1 : regionP(mid[0], mid[1], RP.meander), eps = mk0 < 0.6 ? 95 : 28; // (through a fen a river runs in long straight reaches, like a cut drain)
    let V = R.hand ? smoothPath(R.cells, 3) : smoothPath(R.gin || R.gout ? [...(R.gin ? R.cells.slice(0, 2) : []), ...simplifyPath(R.cells.slice(R.gin ? 2 : 0, R.gout ? -2 : undefined), eps), ...(R.gout ? R.cells.slice(-2) : [])] : simplifyPath(R.cells, eps), mk0 < 0.6 ? 2 : 4); // the grid's staircase straightened first, so the bends come out broad (not so far that it leaves its valley)
    if (R.parent >= 0) { // run on into the parent river's line, where it meets it
      const Pv = built[R.parent].V, [ex, ez] = V[V.length - 1]; let bq = 0, bd = 1e9; for (let q = 0; q < Pv.length; q++) { const d = Math.hypot(Pv[q][0] - ex, Pv[q][1] - ez); if (d < bd) { bd = d; bq = q; } }
      const PP = rivers[R.parent].out.P; let jp = Pv[bq], jd = 1e9; for (const p of PP) { const d = Math.hypot(p[0] - Pv[bq][0], p[1] - Pv[bq][1]); if (d < jd) { jd = d; jp = p; } }
      V.push(jp.slice()); R.joinQ = bq; // into the parent's water itself, which meanders off its broad line
    }
    V = resampleEven(V, 20);
    const L = V.length, nrm = V.map((_, q) => { const a = V[Math.max(0, q - 1)], b = V[Math.min(L - 1, q + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const sd = (bends ? (R.hand ? bends.hand : bends.mouth.get(R.k0) ?? bends.head.get(R.k1) ?? _h2(R.k0, R.k1, 5103 + WSEED)) : rng.next()) * 100;
    const mk = home ? null : V.map(p => regionP(p[0], p[1], RP.meander)), ik = home ? null : V.map(p => regionP(p[0], p[1], RP.incise));
    if (!R.hand) V = V.map((p, q) => { const off = 66 * fbm(q * 20 / 560 + sd, 1.7, 2, 381) * Math.min(1, q / 6, (L - 1 - q) / 6) * (mk ? mk[q] : 1); return [p[0] + nrm[q][0] * off, p[1] + nrm[q][1] * off]; });
    // width from the land drained, at each point of the line (by its share of the way down)
    const w = V.map((_, q) => widthOf(R.area[Math.min(R.area.length - 1, Math.round(q / (L - 1) * (R.area.length - 1)))]) * (R.hand || R.gin ? 1 : lerp(0.45, 1, Math.min(1, q * 20 / 400)))); // a spring's trickle at first
    if (R.gout) for (let q = 0; q < L; q++) w[q] = lerp(16, w[q], smoothstep(0, 900, (L - 1 - q) * 20)); // (at a gap it is a great river, whatever it drained: the next country takes it up as one)
    const Fw = w.map(v => v / 2 + 6 + 2.7 * v); // the level floor the water wanders over: some six times its width
    // the water level: the low ground across the valley floor, never rising downstream
    const gb = V.map(([x, z], q) => { if (q % 2 && q < L - 1) return null; const [nx, nz] = nrm[q]; let g = Infinity; for (const f of [-0.5, 0, 0.5]) g = Math.min(g, terrainBase(x + nx * Fw[q] * f, z + nz * Fw[q] * f)); return g; }); // every other point, the rest between
    for (let q = 1; q < L - 1; q += 2) gb[q] = (gb[q - 1] + gb[q + 1]) / 2;
    // larger rivers have worn deeper valleys into the land
    const inc = w.map((v, q) => R.hand ? 0 : (2 + 2.8 * v) * (R.gin ? 1 : Math.min(1, q * 20 / 1500)) * (ik ? ik[q] : 1)); // (a young stream has hardly cut in)
    const wl = [], drop = R.gin ? 0.0003 : 0.03; // (a great river that has come in through a gap falls little from there on)
    for (let q = 0; q < L; q++) { const g = gb[q] - 0.6 - inc[q]; wl.push(q ? Math.min(wl[q - 1] - drop, g) : R.gin ? R.gin.f.wl : g); }
    // (where two great rivers come into one country they meet at one level: each comes down to a little under the lower of the gaps' levels within its first 600 m)
    if (R.gin && gaps.ins.length > 1) { const lo = Math.min(...gaps.ins.map(g => g.f.wl)) - 0.25; for (let q = 0; q < L; q++) wl[q] = Math.min(wl[q], lerp(wl[0], lo, smoothstep(0, 600, q * 20))); }
    for (let q = 0; q < L; q++) wl[q] = Math.max(wl[q], SEA);
    if (R.gout) { const E = R.gout.f.wl, fall = Math.max(0.08, R.gin ? 1.2 * (wl[0] - E) / Math.max(1, L - 1) : 0); for (let q = 0; q < L; q++) wl[q] = Math.min(Math.max(wl[q], E + 0.00005 * (L - 1 - q)), E + fall * (L - 1 - q)); } // it leaves at the gap's own level (and comes down to it from the level it came in at, however far above that lies: a fen's river stands high, a moor's has cut deep)
    if (R.parent >= 0) { const pw = built[R.parent].wl[R.joinQ]; wl[L - 1] = pw; for (let q = L - 2; q >= 0; q--) wl[q] = Math.max(wl[q], wl[q + 1] + (R.gin ? drop : 0.01)); }
    // how far the ground must come down where the river runs through higher ground (a gorge through a ridge), and how far round that reaches
    const cut0 = gb.map((g, q) => Math.max(0, g - (wl[q] + 0.5))), cut = cut0.slice();
    for (let q = 0; q < L; q++) for (let k = -3; k <= 3; k++) cut[q] = Math.max(cut[q], cut0[clamp(q + k, 0, L - 1)] * (1 - Math.abs(k) / 4)); // a gorge opens and closes gradually
    const reach = cut.map((c, q) => Fw[q] + 50 + Math.min(750, Math.max(c * 4.5, R.hand ? 0 : 110 + 26 * w[q])));
    for (let q = 1; q < L; q++) segs.push([V[q - 1][0], V[q - 1][1], V[q][0], V[q][1], wl[q - 1], wl[q], (Fw[q - 1] + Fw[q]) / 2, cut[q - 1], cut[q], Math.max(reach[q - 1], reach[q]), (w[q - 1] + w[q]) / 2, R.hand ? 0 : 1]);
    built[rivers.indexOf(R)] = { V, wl, w };
    // the water's own course: meanders within the valley floor, sampled finely for the ground and the water
    const P0 = resampleEven(V, 4), PL = P0.length, Pw = [], Pwl = [];
    // where each point of the course lies along the valley line, as a fraction of its points: by the distance along it (the meanders
    // stretch the line's 20 m steps unevenly, and on a steep stream a point counted off by number drew its water metres under the ground).
    // Today's home country keeps the count (its plan stays as it was)
    const at = (() => { if (home && !HOME_HALF) return q => q / (PL - 1) * (L - 1);
      const cv = [0], cp = [0]; for (let q = 1; q < L; q++) cv.push(cv[q - 1] + Math.hypot(V[q][0] - V[q - 1][0], V[q][1] - V[q - 1][1])); for (let q = 1; q < PL; q++) cp.push(cp[q - 1] + Math.hypot(P0[q][0] - P0[q - 1][0], P0[q][1] - P0[q - 1][1]));
      const k = cv[L - 1] / (cp[PL - 1] || 1); let a = 0; return q => { const s = cp[q] * k; while (a < L - 2 && cv[a + 1] < s) a++; return Math.min(L - 1, a + clamp((s - cv[a]) / ((cv[a + 1] - cv[a]) || 1), 0, 1)); }; })(); // (asked for in order)
    const fq = new Float64Array(PL); for (let q = 0; q < PL; q++) fq[q] = at(q);
    for (let q = 0; q < PL; q++) { const f = fq[q], a = Math.floor(f), b = Math.min(L - 1, a + 1), u = f - a; Pw.push(lerp(w[a], w[b], u) * (1 + 0.34 * fbm(q * 4 / 110 + sd * 0.7, 9.1, 2, 383) * Math.min(1, R.gin ? q / 30 : 1, R.gout ? (PL - 1 - q) / 30 : 1))); Pwl.push(lerp(wl[a], wl[b], u)); } // wider in the pools, narrower at the riffles
    const pn = P0.map((_, q) => { const a = P0[Math.max(0, q - 1)], b = P0[Math.min(PL - 1, q + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
    const P = P0.map((p, q) => { const off = (4 + Pw[q] * 1.7) * fbm(q * 4 / 150 + sd * 1.3, 3.3, 2, 371) * Math.min(1, q / 10, (PL - 1 - q) / 10) * (mk ? mk[Math.min(L - 1, Math.round(fq[q]))] : 1); return [p[0] + pn[q][0] * off, p[1] + pn[q][1] * off]; });
    const xs = P.map(p => p[0]), zs = P.map(p => p[1]), pad = 30;
    R.out = { P, w: Pw, wl: Pwl, end: R.end, hand: !!R.hand, gin: !!R.gin, gout: !!R.gout, box: [Math.min(...xs) - pad, Math.min(...zs) - pad, Math.max(...xs) + pad, Math.max(...zs) + pad] };
  }
  const tRiv = performance.now();
  // the cut valleys, found by the cells they reach
  const S = new Float32Array(segs.length * LS), hash = new Map(), HC = L.HC;
  segs.forEach((s, q) => { S.set(s, q * LS); const R = s[9];
    const i0 = Math.floor((Math.min(s[0], s[2]) - R) / HC), i1 = Math.floor((Math.max(s[0], s[2]) + R) / HC), j0 = Math.floor((Math.min(s[1], s[3]) - R) / HC), j1 = Math.floor((Math.max(s[1], s[3]) + R) / HC);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { // only the cells the reach really touches
      const cx = Math.max(i * HC, Math.min((s[0] + s[2]) / 2, (i + 1) * HC)), cz = Math.max(j * HC, Math.min((s[1] + s[3]) / 2, (j + 1) * HC)); if (Math.hypot(cx - (s[0] + s[2]) / 2, cz - (s[1] + s[3]) / 2) > R + 12) continue;
      const k = (i + 4096) * 8192 + j + 4096; let l = hash.get(k); if (!l) hash.set(k, l = []); l.push(q); } });
  for (const [k, l] of hash) hash.set(k, Int32Array.from(l));
  L.segs = S; L.hash = hash; L.rivers = rivers.filter(R => R.out).map(R => R.out); L.ready = true;
  if (!home) yield;
  { const WH = new Map(), C = 48; L.rivers.forEach((R, ri) => { for (let q = 1; q < R.P.length; q++) { const [ax, az] = R.P[q - 1], [bx, bz] = R.P[q]; // the water's own course, found by the cells it passes
      for (let i = Math.floor(Math.min(ax, bx) / C); i <= Math.floor(Math.max(ax, bx) / C); i++) for (let j = Math.floor(Math.min(az, bz) / C); j <= Math.floor(Math.max(az, bz) / C); j++) { const k = (i + 4096) * 8192 + j + 4096; let l = WH.get(k); if (!l) WH.set(k, l = []); l.push(ri, q); } } });
    for (const [k, l] of WH) WH.set(k, Int32Array.from(l)); WH.C = C; L.wh = WH; }
  // how far each place lies from a river of some size (chamfer distance on a 32 m grid, to some 700 m): its valley is farmed
  { const C2 = 32, X1 = K.x0 - 600, Z1 = K.z0 - 600, NI2 = Math.ceil((K.x1 - K.x0 + 1200) / C2) + 1, NJ2 = Math.ceil((K.z1 - K.z0 + 1200) / C2) + 1, D = new Float32Array(NI2 * NJ2).fill(9999);
    for (const R of L.rivers) for (let q = 0; q < R.P.length; q += 4) { if (R.w[q] < 3.5) continue; const i = Math.round((R.P[q][0] - X1) / C2), j = Math.round((R.P[q][1] - Z1) / C2); if (i >= 0 && j >= 0 && i < NI2 && j < NJ2) D[j * NI2 + i] = 0; }
    const d1 = C2, d2 = C2 * 1.4142;
    for (let j = 0; j < NJ2; j++) for (let i = 0; i < NI2; i++) { const k = j * NI2 + i; let v = D[k]; if (i > 0) v = Math.min(v, D[k - 1] + d1); if (j > 0) { v = Math.min(v, D[k - NI2] + d1); if (i > 0) v = Math.min(v, D[k - NI2 - 1] + d2); if (i < NI2 - 1) v = Math.min(v, D[k - NI2 + 1] + d2); } D[k] = v; }
    for (let j = NJ2 - 1; j >= 0; j--) for (let i = NI2 - 1; i >= 0; i--) { const k = j * NI2 + i; let v = D[k]; if (i < NI2 - 1) v = Math.min(v, D[k + 1] + d1); if (j < NJ2 - 1) { v = Math.min(v, D[k + NI2] + d1); if (i < NI2 - 1) v = Math.min(v, D[k + NI2 + 1] + d2); if (i > 0) v = Math.min(v, D[k + NI2 - 1] + d2); } D[k] = v; }
    L.rd = { C: C2, X0: X1, Z0: Z1, NI: NI2, NJ: NJ2, D }; }
  if (!home) yield;
  yield* planLandform(K, A, NI, NJ, X0, Z0, C);
  L.ms = Math.round(performance.now() - t0); L.prof = [tGrid - t0, tFlood - tGrid, tRiv - tFlood, performance.now() - tRiv].map(Math.round); L.grid = { NI, NJ, C, X0, Z0 };
}

/* ---------- the lie of the land ----------
   Worked out once for the whole country, on a 50 m grid, after the rivers have cut their valleys: how steep the ground is, whether a place
   is a valley floor or a hilltop (its height against the mean of the land round it, near and far), how wet it is (the water that gathers
   to it, held where the ground is flat or hollow) and how it faces the sun. Woods, heath, farmland, the colour of the turf and what grows
   in it are all read from this one description (landAt), so they agree with each other and with the shape of the ground. */
function* planLandform(K, A, ANI, ANJ, AX0, AZ0, AC) {
  const C = 50, M = 400, X0 = K.x0 - M, Z0 = K.z0 - M, NI = Math.round((K.x1 - K.x0 + 2 * M) / C) + 1, NJ = Math.round((K.z1 - K.z0 + 2 * M) / C) + 1, n = NI * NJ, home = K.home;
  const H = new Float32Array(n); for (let j = 0; j < NJ; j++) { for (let i = 0; i < NI; i++) H[j * NI + i] = Math.max(SEA - 1, terrainRaw(X0 + i * C, Z0 + j * C)); if (!home && World.due()) yield; }
  const W = NI + 1, I = new Float64Array(W * (NJ + 1)); // sums over rectangles, for the mean height round a place
  for (let j = 0; j < NJ; j++) { let row = 0; for (let i = 0; i < NI; i++) { row += H[j * NI + i]; I[(j + 1) * W + i + 1] = I[j * W + i + 1] + row; } }
  const mean = (i, j, r) => { const i0 = Math.max(0, i - r), i1 = Math.min(NI - 1, i + r), j0 = Math.max(0, j - r), j1 = Math.min(NJ - 1, j + r); return (I[(j1 + 1) * W + i1 + 1] - I[j0 * W + i1 + 1] - I[(j1 + 1) * W + i0] + I[j0 * W + i0]) / ((i1 - i0 + 1) * (j1 - j0 + 1)); };
  const gather = (x, z) => { const fx = clamp((x - AX0) / AC, 0, ANI - 1.001), fz = clamp((z - AZ0) / AC, 0, ANJ - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * ANI + i; return Math.max(lerp(A[k], A[k + 1], u), lerp(A[k + ANI], A[k + ANI + 1], u), lerp(lerp(A[k], A[k + 1], u), lerp(A[k + ANI], A[k + ANI + 1], u), v)); }; // (the larger of the cells beside it, so a line of flow is not broken between them)
  const SL = new Float32Array(n), TPI = new Float32Array(n), TPL = new Float32Array(n), WET = new Float32Array(n), SUN = new Float32Array(n);
  const lh = Math.hypot(TERRAIN_LIGHT[0], TERRAIN_LIGHT[2]) || 1, lx = TERRAIN_LIGHT[0] / lh, lz = TERRAIN_LIGHT[2] / lh;
  for (let j = 0; j < NJ; j++) { if (!home && World.due()) yield; for (let i = 0; i < NI; i++) {
    const k = j * NI + i, h = H[k], gx = (H[j * NI + Math.min(NI - 1, i + 1)] - H[j * NI + Math.max(0, i - 1)]) / (2 * C), gz = (H[Math.min(NJ - 1, j + 1) * NI + i] - H[Math.max(0, j - 1) * NI + i]) / (2 * C), sl = Math.hypot(gx, gz);
    SL[k] = sl; TPI[k] = h - mean(i, j, 5); TPL[k] = h - mean(i, j, 16);
    const a = gather(X0 + i * C, Z0 + j * C), run = smoothstep(Math.log(5), Math.log(110), Math.log(a + 1)) * (1 - smoothstep(0.14, 0.4, sl)); // water gathering from above, where the ground is not too steep to hold it
    const hollow = smoothstep(-1.5, -10, TPI[k]) * (1 - smoothstep(0.03, 0.11, sl));                                                    // and flat ground lying below what is round it
    WET[k] = h <= SEA ? 0 : clamp(0.85 * run + 0.55 * hollow, 0, 1);
    if (!home && h > SEA) { const wk = regionP(X0 + i * C, Z0 + j * C, RP.wetK); // the fen is wet wherever it is not an island, the moor boggy on its flats; the chalk is dry
      if (wk > 0) WET[k] = clamp(WET[k] + wk * (1 - smoothstep(0.035, 0.1, sl)) * (1 - smoothstep(1.2, 3.5, TPI[k])), 0, 1); else if (wk < 0) WET[k] *= 1 + wk; }
    SUN[k] = sl > 1e-4 ? (-gx * lx - gz * lz) / sl * smoothstep(0.02, 0.12, sl) : 0;
  } }
  K.land.lf = { C, X0, Z0, NI, NJ, H, SL, TPI, TPL, WET, SUN };
}
// the lie of the land at a place: { sl: how steep (broadly), tpi/tpl: metres above the land round it within 250 m / 800 m, wet 0..1, sun -1..1
// (1 faces the sun), floor: valley floor 0..1, side: valley side 0..1, expo: open hilltop or ridge 0..1 }
const LF_NONE = { sl: 0.05, tpi: 0, tpl: 0, wet: 0, sun: 0, floor: 0, side: 0, expo: 0.25 };
let _lfx = NaN, _lfz = NaN, _lf = LF_NONE, _lft = null;
function landAt(x, z) {
  const K = World.only || World.at(x, z), T = K && K.land.lf; if (!T) return LF_NONE; if (x === _lfx && z === _lfz && T === _lft) return _lf;
  const fx = clamp((x - T.X0) / T.C, 0, T.NI - 1.001), fz = clamp((z - T.Z0) / T.C, 0, T.NJ - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * T.NI + i, N = T.NI;
  const B = a => (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + N] * (1 - u) + a[k + N + 1] * u) * v;
  const sl = B(T.SL), tpi = B(T.TPI), tpl = B(T.TPL);
  _lfx = x; _lfz = z; _lft = T;
  return _lf = { sl, tpi, tpl, wet: B(T.WET), sun: B(T.SUN), floor: smoothstep(-3, -14, tpi) * (1 - smoothstep(0.06, 0.16, sl)), side: smoothstep(0.1, 0.28, sl), expo: clamp(0.62 * smoothstep(4, 30, tpi) + 0.5 * smoothstep(10, 90, tpl), 0, 1) };
}
