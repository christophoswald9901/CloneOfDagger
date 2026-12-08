/* =====================================================================
   Terrain: one heightfield for the city and the countryside.
   The land rises from the harbour to the castle and on into rolling hills;
   Pilgrim's Rise is a crag north-east of the walls; headlands close the bay.
   ===================================================================== */

const SEA = -0.8;                           // water level
const TG = { C: 4, R: 352, N: 176 };        // fine grid: 4 m cells over the walkable world
let TH = null;                              // baked heights of the fine grid, (N+1)^2
// the wild country beyond the surveyed land is generated; ?seed=N lays out a different one (the city and its fields stay)
const WSEED = (() => { try { return parseInt(new URLSearchParams(location.search).get('seed'), 10) || 0; } catch (e) { return 0; } })();
// the play area: 20 × 20 km with the city near its southern edge, on the bay; mountains too steep to climb close the three land sides
const WORLD = { x0: -10000, x1: 10000, z0: -18000, z1: 2000 };

/* ---------------- noise ---------------- */
function _h2(ix, iz, s) {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ Math.imul(s + 1, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vnoise(x, z, s = 0) {
  const ix = Math.floor(x), iz = Math.floor(z); const fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = _h2(ix, iz, s), b = _h2(ix + 1, iz, s), c = _h2(ix, iz + 1, s), d = _h2(ix + 1, iz + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
function fbm(x, z, oct = 4, s = 0) { let a = 1, f = 1, sum = 0, n = 0; for (let i = 0; i < oct; i++) { sum += a * vnoise(x * f, z * f, s + i * 17); n += a; a *= 0.5; f *= 2.03; } return sum / n; }
function ridgeNoise(x, z, oct = 4, s = 0) { let a = 1, f = 1, sum = 0, n = 0; for (let i = 0; i < oct; i++) { const v = 1 - Math.abs(vnoise(x * f, z * f, s + i * 31)); sum += a * v * v; n += a; a *= 0.5; f *= 2.1; } return sum / n; }

/* ---------------- the shape of the land ---------------- */
// the shoreline: the quay inside the walls, beaches beside them, headlands further out that close the bay
function coastZ(x) {
  const ax = Math.abs(x);
  if (ax < 158) return SHORE;
  const k = smoothstep(158, 200, ax);
  const wild = smoothstep(900, 1500, ax); // further along, the coast runs on in bays and headlands
  return siteCoast(x, SHORE + k * (6 + 16 * fbm(x / 70, 3.7, 3, 5)) + 85 * smoothstep(230, 470, ax) + 30 * smoothstep(500, 800, ax) * (x < 0 ? 1.2 : 0.8)
    + (wild > 0 ? wild * (150 * fbm(x / 900 + WSEED * 3.1, 7.3, 3, 306) + 40 * fbm(x / 160, 2.9, 2, 307)) : 0)
    + smoothstep(1800, 4000, ax) * 650 * fbm(x / 5200 + WSEED * 1.9, 13.7, 3, 309)); // and at the scale of the whole bay, in broad bights and capes (fixed where a site holds the coast)
}
// the coast the land far behind it goes by: without the point Fort Merrow stands on, which must not tilt the country for miles inland
function coastInland(x) { if (QUIET || Math.abs(x - FORT.x) > 1600) return coastZ(x); QUIET = 1; const z = coastZ(x); QUIET = 0; return z; }
// Pilgrim's Rise: a crag whose steep face looks down on the city from the north-east
const RISE = { a: [115, -290], b: [295, -150], H: 85, wIn: 46, wOut: 150 };
// far mountain massifs: [x, z, height, radius along, radius across, heading]
// far mountain ranges: [x, z, height, half-length along the horizon, half-depth]; each lies tangent to the world's rim
const MASSIFS = [[-820, 70, 170, 260, 150], [-760, -380, 215, 280, 160], [-450, -720, 210, 250, 150], [-20, -820, 260, 300, 160], [410, -700, 220, 240, 150], [720, -350, 240, 260, 160], [800, 90, 180, 240, 150]];
// a rocky shoulder on the city-facing flank, a little below the crest
const RISE_LOOK = (() => { const [ax, az] = RISE.a, [bx, bz] = RISE.b; const L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; const t = 0.47 * L; return [ax + ux * t - uz * 25, az + uz * t + ux * 25]; })();
function riseHeight(x, z) {
  const [ax, az] = RISE.a, [bx, bz] = RISE.b; const dx = bx - ax, dz = bz - az; const L = Math.hypot(dx, dz);
  const ux = dx / L, uz = dz / L; const wx = x + 14 * fbm(x / 60, z / 60, 3, 91), wz = z + 14 * fbm(x / 60 + 7, z / 60, 3, 92);
  const t = ((wx - ax) * ux + (wz - az) * uz) / L; const perp = (wx - ax) * -uz + (wz - az) * ux; // > 0 is the side facing the city
  const along = Math.max(0, 1 - Math.pow((t - 0.45) / 0.62, 2));
  const crest = RISE.H * along * (0.8 + 0.35 * ridgeNoise(t * 5, 1.3, 3, 93));
  const w = perp > 0 ? RISE.wIn : RISE.wOut;
  let h = crest * Math.exp(-Math.pow(perp / w, 2));
  // the lookout shoulder: a small knoll on the steep face
  const dl = Math.hypot(x - RISE_LOOK[0], z - RISE_LOOK[1]); h += 4 * Math.exp(-Math.pow(dl / 11, 2));
  return h;
}
// ridged multifractal: each octave is weighted by the one above, so crests stay sharp and the valleys between them smooth
// soft > 1: the big crests are rounded, not knife-edged
function ridgedMF(x, z, oct, s, soft = 1) { let sum = 0, amp = 1, f = 1, w = 1, norm = 0; for (let i = 0; i < oct; i++) { const v = Math.abs(vnoise(x * f, z * f, s + i * 29)); let n = 1 - (i < 2 && soft > 1 ? Math.pow(v, soft) * (1 + (soft - 1) * 0.35) : v); n *= n * w; w = clamp(n * 1.8, 0, 1) * (soft > 1 ? 1 - 0.75 * smoothstep(0.55, 0.95, n) : 1); sum += n * amp; norm += amp; amp *= 0.5; f *= 2.05; } return sum / norm; }
// the valley lines of the wild: a broad field whose zero line the valleys (and the streams in them) follow
function wildValley(x, z, warpOnly) {
  const s = WSEED * 131, X = x + WSEED * 7919, Z = z - WSEED * 6271;
  const wx = X + 260 * fbm(X / 1200, Z / 1200, 2, 302 + s), wz = Z + 260 * fbm(X / 1200 + 4.1, Z / 1200, 2, 303 + s);
  if (warpOnly) return [wx, wz, 0];
  return [wx, wz, Math.abs(fbm(wx / 1500, wz / 1500, 3, 304 + s) + 0.018 * fbm(wx / 90, wz / 90, 2, 309 + s))]; // the small term makes the stream meander
}
// the wild country: uplands and plains, long mountain ranges, broad valleys winding through. Returns [extra height, valley floor 0 (on it) .. 1].
// Beyond the home country it is asked for its layers instead (reliefAt): L is an array to fill with the uplands and plains, the ranges and
// the valley floor, and holds the weight of the ranges (L[3]) and of the crags on them (L[4]) at the place (no weight leaves a layer out),
// and the valley floor there (L[5]; the valleys are laid out at a size of their own)
function wildRelief(x, z, L) {
  const s = WSEED * 131, X = x + WSEED * 7919, Z = z - WSEED * 6271;
  const [wx, wz, vl] = wildValley(x, z, !!L);
  const floor = L ? L[5] : smoothstep(0.015, 0.17, vl); // valleys wind along the zero line of a broad field
  const region = fbm(X / 2800, Z / 2800, 3, 301 + s) + 0.12;                                // lowland plains < 0 < uplands
  let h = 34 * smoothstep(-0.35, 0.35, region), m = 0;
  // ranges follow the zero lines of another broad field: a crest band some hundreds of metres wide, foothills either side
  const band = L ? Math.abs(fbm((wx + 520 * fbm(wx / 1500 + 1.3, wz / 1500, 2, 321 + s)) / 2400, (wz + 520 * fbm(wx / 1500, wz / 1500 + 8.7, 2, 322 + s)) / 2400, 3, 310 + s)) // (beyond home bent further: at
    : Math.abs(fbm(wx / 2400, wz / 2400, 3, 310 + s));                                                                                                                 // the size there its crests ran straight along the noise's lattice for a kilometre)
  const rm = (1 - smoothstep(0.04, 0.32, band)) * smoothstep(-0.5, 0.05, region);
  if (rm > 0.001 && !(L && L[3] < 0.004)) {
    const qx = wx + 110 * fbm(wx / 330, wz / 330, 2, 317 + s), qz = wz + 110 * fbm(wx / 330 + 5.2, wz / 330, 2, 318 + s); // warped, so peaks grow spurs and lopsided flanks
    m = rm * rm * (95 + 95 * smoothstep(0, 0.6, region)) * (0.75 * ridgedMF(qx / 760, qz / 760, 6, 306 + s, 1.7) + 0.25 * ridgedMF(qx / 410, qz / 410, 4, 319 + s, 1.4)) * 1.3; // massifs with shoulders and spurs, not cones
    // the high ground breaks into crags and cliff bands: sharper small ridges, and soft steps in the slope
    const hi = smoothstep(60, 190, m), cr = L ? L[4] : 1;
    if (hi > 0 && cr > 0) {
      m += hi * 12 * (ridgeNoise(wx / 120, wz / 120, 3, 312 + s) - 0.45) * cr;
      // gullies run down the fall line: a groove noise stretched along the slope of the range
      const e = 12, gx = ridgedMF((wx + e) / 720, wz / 720, 3, 306 + s) - ridgedMF((wx - e) / 720, wz / 720, 3, 306 + s), gz = ridgedMF(wx / 720, (wz + e) / 720, 3, 306 + s) - ridgedMF(wx / 720, (wz - e) / 720, 3, 306 + s), gl = Math.hypot(gx, gz) || 1e-6;
      const u = (wx * gz - wz * gx) / gl, v = (wx * gx + wz * gz) / gl; m -= hi * 11 * Math.pow(1 - Math.abs(vnoise(u / 26, v / 170, 313 + s)), 4) * cr;
      const t = m / 17, f = Math.floor(t); m = lerp(m, (f + smoothstep(0.3, 0.7, t - f)) * 17, 0.2 * hi * cr);
    }
    if (!L) h += m;
  }
  if (L) { L[0] = h; L[1] = m; L[2] = floor; return L; }
  return [h * lerp(0.2, 1, floor) - 9 * (1 - floor), floor];
}
// the home country's relief (beyond it the relief is made in layers by reliefAt). In the halved home (HOME_HALF) its uplands, ranges,
// massifs and crags stand at HOME_K.k of their size and its valleys at HOME_K.kv (kept wider, so their sides don't become walls), with
// the ranges at HOME_K.range of their height and the uplands at HOME_K.broad: so the ground is about as steep as today's (6 % of it
// steeper than 1 in 2 against 5 %, where the first try, with the ranges at 0.85 of their height, had 13 %). The broad uplands and lowland
// plains keep their full size (HOME_K.bk), so the country still has its broad vales and high ground and is not one even speckle of hills
const HOME_K = { k: 0.5, kv: 0.75, range: 0.55, broad: 1, bk: 1 }, _hrL = new Float64Array(6);
function wildReliefAt(x, z) {
  if (!HOME_HALF) return wildRelief(x, z);
  const K = HOME_K, L = _hrL; L[3] = 1; L[4] = 1; L[5] = smoothstep(0.015, 0.17, wildValley(x / K.kv, z / K.kv)[2]); wildRelief(x / K.k, z / K.k, L);
  const s = WSEED * 131, up = 34 * smoothstep(-0.35, 0.35, fbm((x / K.bk + WSEED * 7919) / 2800, (z / K.bk - WSEED * 6271) / 2800, 3, 301 + s) + 0.12); // (wildRelief's own uplands, at their size)
  const fl = L[2], h = K.broad * up + K.range * L[1] * lerp(0.35, 1, up / 34); return [h * lerp(0.2, 1, fl) - 9 * (1 - fl), fl]; // (the ranges low in the broad vales)
}
/* ---------------- the relief beyond the home country ----------------
   One relief made of layers of fixed size, and each kind of country (03_regions.js) says how much height each layer carries: the uplands
   and plains (RP.broad, about a kilometre across), the ranges in them (RP.range, their spurs some hundreds of metres apart), the crags on
   the ranges (RP.crag), the knolls (RP.knoll, 150 to 230 m), the hillocks (RP.hillock, 70 to 110 m), the swells (RP.swell, 260 m) and the
   kind's own shape (regionShape). A kind's hills are as close-set as the layers it favours: the weald's height is in its knolls and
   hillocks, the downs' in long swells, the moor's in broad uplands. Nothing is stretched, so where one kind shades into another the land
   stays whole. Where two kinds of like roughness but different grain meet, their layers mixed are smoother than either (half of each); there
   each layer's departure from its mean is raised (lift), so the ground stays as rough as the kinds either side, mixed by ratio.
   RELIEF.k: the size of the wild relief's uplands, ranges and crags beyond home, of their size at home, so they stand closer together
   (things are sized to walking time). RELIEF.kv: the size of its valleys, which keep more room: at RELIEF.k their sides would be walls.
   RELIEF.h: the wild relief's height, of its height at home; RELIEF.range: the ranges' height besides. At their full height and this size
   the ranges made 2.5 to 4 % of the heartland too steep to climb (0.9 to 1.6 % before); at 0.556 (their slopes as they were) about 1 %,
   but they stood a fifth lower; 0.75 lies between, at 1.2 to 2.1 % (docs/REGIONS.md). All take over over the first RELIEF.fade metres
   beyond the home country's box, where the regions come in too. */
const RELIEF = { k: 0.40, kv: 0.72, h: 0.92, range: 0.75, fade: 1500 };
// the layers' spread (sd) and mean at a weight of 1, measured over the land beyond home (tools: __game.reliefLayers), and each kind's
// roughness: the spread of all its layers together
const RLAY = { keys: ['broad', 'range', 'knoll', 'hillock', 'swell'], sd: [12.1, 29.6, 2.65, 3.3, 1.25], mean: [21.7, 19.4, 1.39, 0, 0], shapeSd: [0, 15.5, 2.05, 4.95, 1.83], shapeMean: [0, 35.7, 0.9, -0.08, -0.67] };
RLAY.logRough = RG_KEYS.map((_, k) => Math.log(Math.sqrt(RLAY.keys.reduce((a, n, i) => a + (RP[n][k] * RLAY.sd[i]) ** 2, 0) + RLAY.shapeSd[k] ** 2)));
const _RL = { broad: 0, range: 0, crag: 0, knoll: 0, hillock: 0, swell: 0, lift: 1, fade: 1, wild: [0, 1] }, _rlL = new Float64Array(6);
function reliefAt(x, z, rw) {
  const R = _RL, Y = RLAY; let lin = 0, sq = 0;
  for (let i = 0; i < 5; i++) { const n = Y.keys[i], c = regionMix(rw, RP[n]); R[n] = c; sq += (c * Y.sd[i]) ** 2; }
  for (let k = 0; k < RG_N; k++) { lin += rw[k] * Y.logRough[k]; sq += (rw[k] * Y.shapeSd[k]) ** 2; }
  R.crag = regionMix(rw, RP.crag); R.lift = clamp(Math.exp(lin) / Math.sqrt(sq + 1e-6), 1, 1.5); // (as rough as the kinds' roughness mixed by ratio, their geometric mean)
  // the wild relief: its uplands, ranges and valleys at RELIEF.k of their size and RELIEF.h of their height, each layer by its weight
  const K = RELIEF.k, L = _rlL; L[3] = R.range; L[4] = R.crag; L[5] = smoothstep(0.015, 0.17, wildValley(x / RELIEF.kv, z / RELIEF.kv)[2]); wildRelief(x / K, z / K, L);
  const f = R.lift, b = RELIEF.h * ((R.broad * (Y.mean[0] + f * (L[0] - Y.mean[0])) + RELIEF.range * R.range * (Y.mean[1] + f * (L[1] - Y.mean[1]))) * lerp(0.2, 1, L[2]) - 9 * R.broad * (1 - L[2]));
  const w = R.fade = smoothstep(0, RELIEF.fade, homeOut(x, z));
  if (w >= 1) { R.wild[0] = b; R.wild[1] = L[2]; return R; }
  const a = wildReliefAt(x, z); R.wild[0] = lerp(a[0] * R.broad, b, w); R.wild[1] = lerp(a[1], L[2], w); return R; // (by the home country, its own relief at its own size)
}
// the layers at a point beyond home, unweighted (for the tools): [uplands, ranges, valley floor, knolls, hillocks, swells]
function reliefLayers(x, z) { const L = new Float64Array(6); L[3] = 1; L[4] = 1; L[5] = smoothstep(0.015, 0.17, wildValley(x / RELIEF.kv, z / RELIEF.kv)[2]); wildRelief(x / RELIEF.k, z / RELIEF.k, L); return [L[0], L[1], L[2], knollAt(x, z), hillockAt(x, z), swellAt(x, z)]; }
// sand on the shore: wide beaches by the city, out along the coast only a strip at the water's edge (low river flats beside it stay green)
function isBeach(x, z, h) { const w = smoothstep(900, 1500, Math.abs(x)), n = w > 0 ? fbm(x / 45, z / 45, 2, 308) : 0; return h < SEA + lerp(2.4, 3.2, w) + 1.4 * n * w && coastZ(x) - z < lerp(140, 60 + 45 * n, w); }
/* ---------------- the countries: a lattice of valley-countries divided by ranges and hill belts ----------------
   The home country is the box WORLD (20 x 20 km, on the bay). Beyond it the land goes on without end to the west, east and north (the sea
   stays to the south) as countries 10 km square, each planned on its own as the player nears it (World, in 03_world.js). A border is a
   belt of high ground along a lattice line (displaced, so it wanders): a mountain range in some stretches, wooded hills in others; round
   the home country it is the old mountains, which stand as they did over the whole of it and fall away outside it. Each
   country drains through one gap in its border to the next country towards the sea, where its river arrives as a great river; roads cross
   the borders at passes. Everything about a border (its line, its height, its gap and its pass) is a function of the border alone, so the
   two countries either side agree without knowing each other. */
const TILE = 10000;
let LEGACY = 0; // while the home country is planned: the land exactly as it was before the world went on (its plan stays as it was)
const tileI = x => Math.floor((x - WORLD.x0) / TILE), tileJ = z => Math.min(1, Math.floor((z - WORLD.z0) / TILE));
const isHomeTile = (i, j) => (i === 0 || i === 1) && (j === 0 || j === 1);
const odd = i => (i & 1) === 1;
// which way a country's water leaves it: to the sea (the coastal row and the home country), or through a gap to the country south, west or east
function drainDir(i, j) {
  if (j >= 1 || isHomeTile(i, j)) return 'sea';
  if (j === -1 && i === 0) return 'W'; if (j === -1 && i === 1) return 'E'; // north of the home mountains the water goes round them
  if (odd(i) && _h2(i, j, 5200 + WSEED) < 0.3) { const d = _h2(i, j, 5201 + WSEED) < 0.5 ? 'W' : 'E', ti = i + (d === 'W' ? -1 : 1); if (!isHomeTile(ti, j) && !(j === -1 && (ti === 0 || ti === 1))) return d; }
  return 'S';
}
// the legacy rim (the home country as planned): how far inside the play area's land edge a point lies (negative beyond it), along a ragged line
function rimDist0(x, z) { return Math.min(x - WORLD.x0, WORLD.x1 - x, z - WORLD.z0) - 300 + 2400 * fbm(x / 5000 + 3.3, z / 5000, 3, 390 + WSEED * 7) + 500 * fbm(x / 1300, z / 1300, 2, 391) + 120 * fbm(x / 400, z / 400, 2, 392); }
// how far outside the home country a point lies (negative inside it; the sea side does not count)
const homeOut = (x, z) => Math.max(WORLD.x0 - x, x - WORLD.x1, WORLD.z0 - z);
const HOME_FALL = 2000; // the home mountains stand as they always did up to the middle of the range, and fall away to nothing this far beyond it
// how far beyond the middle of the home mountains a point lies (negative on the home country's side of it; the middle runs 350 m beyond
// the old crest line, where the range was at its full height)
function homeFlank(x, z) { return homeOut(x, z) > 9000 ? 1e6 : -rimDist0(x, z) - 350; }
// how near the border ranges a point is, whichever side of the home mountains it lies on (for the tree line and the bare rock on them)
function rimNear(x, z) { return LEGACY ? rimDist0(x, z) : homeOut(x, z) <= 0 ? Math.abs(rimDist0(x, z) + 350) - 350 : rimEval(tileI(x), tileJ(z), x, z) - 350; }
// how far the middle of a border's high ground lies off its lattice line (towards +x for a line running north-south, +z for one running
// east-west), so the borders wander
function lineOff(vert, n, x, z) { return 750 * fbm(x / 3800 + n * 13.7, z / 3800 + (vert ? 0 : 31.1), 2, 393 + WSEED * 7); }
// how far inside its borders a point of country (i, j) lies (negative beyond one): inside the middles of the border belts, and clear of the
// home mountains' outer flank. RIM notes the nearest border belt and where along it, and how far inside the belts alone (ug)
const RIM = { vert: 0, n: 0, s: 0, ug: 0, us: 0 };
function rimEval(i, j, x, z) {
  const X0 = WORLD.x0 + i * TILE, X1 = X0 + TILE, Z0 = WORLD.z0 + j * TILE, Z1 = Z0 + TILE, far = 6000, hj = j === 0 || j === 1, hi = i === 0 || i === 1; let u = 1e9, ua = 1e9;
  // (ua: the distance to the nearest belt's middle whichever side of it, which is the same seen from the country across the border)
  if (x - X0 < far && !(i === 2 && hj)) { const v = x - X0 - lineOff(1, i, x, z), a = Math.abs(v); if (v < u) u = v; if (a < ua) { ua = a; RIM.vert = 1; RIM.n = i; RIM.s = z; } }
  if (X1 - x < far && !(i === -1 && hj)) { const v = X1 + lineOff(1, i + 1, x, z) - x, a = Math.abs(v); if (v < u) u = v; if (a < ua) { ua = a; RIM.vert = 1; RIM.n = i + 1; RIM.s = z; } }
  if (z - Z0 < far) { const v = z - Z0 - lineOff(0, j, x, z), a = Math.abs(v); if (v < u) u = v; if (a < ua) { ua = a; RIM.vert = 0; RIM.n = j; RIM.s = x; } }
  if (j < 1 && Z1 - z < far && !(j === -1 && hi)) { const v = Z1 + lineOff(0, j + 1, x, z) - z, a = Math.abs(v); if (v < u) u = v; if (a < ua) { ua = a; RIM.vert = 0; RIM.n = j + 1; RIM.s = x; } }
  RIM.ug = ua; RIM.us = u; return Math.min(u, homeFlank(x, z) - HOME_FALL + 350);
}
// how far inside its country's border crest a point lies (negative on the crest and beyond): no one settles or lays a way near it
function rimDist(x, z) { return LEGACY || homeOut(x, z) <= 0 ? rimDist0(x, z) : rimEval(tileI(x), tileJ(z), x, z) - 350; }
// what a stretch of border holds: the gap its river leaves by (where along the line, and the water's level there) and the pass a road crosses at
const EDGES = new Map();
function edgeFeat(vert, n, m) {
  const key = (vert ? 1 : 2) + ':' + n + ':' + m; let f = EDGES.get(key); if (f) return f;
  f = { vert, n, m, gap: NaN, pass: NaN, wl: 0, to: null, trade: 0 }; EDGES.set(key, f);
  // the two countries it lies between: a (west or north) and b (east or south)
  const a = vert ? [n - 1, m] : [m, n - 1], b = vert ? [n, m] : [m, n], ha = isHomeTile(a[0], a[1]), hb = isHomeTile(b[0], b[1]);
  if ((ha && hb) || (vert ? m > 1 : n > 1)) return f;
  const s0 = (vert ? WORLD.z0 : WORLD.x0) + m * TILE, at = s => vert ? [WORLD.x0 + n * TILE, s] : [s, WORLD.z0 + n * TILE];
  const lo = s0 + 0.22 * TILE, hi = Math.min(s0 + 0.78 * TILE, vert && m === 1 ? -1500 : 1e12); // (a border that runs down to the sea is crossed inland)
  const leg = LEGACY; LEGACY = 0;
  const homeEdge = ha || hb, clear = s => homeEdge || homeFlank(...at(s)) > HOME_FALL + 1600; // (a border that runs up to the home mountains is not crossed on their flank)
  const da = drainDir(a[0], a[1]), db = drainDir(b[0], b[1]), flow = vert ? (da === 'E' ? 1 : db === 'W' ? -1 : 0) : (da === 'S' ? 1 : 0);
  if (flow) { // the gap: the lowest ground along the line (as it would lie without the border's own height)
    let best = 1e9; for (let s = lo; s <= hi; s += 100) { if (!clear(s)) continue; const [x, z] = at(s), g = terrainBase(x, z, true) + 5 * _h2(Math.round(s / 100), n, 5210 + WSEED); if (g < best) { best = g; f.gap = s; } }
    const [gx, gz] = at(f.gap); let g = 1e9; for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) g = Math.min(g, terrainBase(gx + q * 60, gz + r * 60, true));
    f.to = flow > 0 ? b : a; f.from = flow > 0 ? a : b;
    // the water's level there: well below the ground (a great river's valley), and never below the level it leaves the next country at
    const d = drainDir(f.to[0], f.to[1]), [ti, tj] = f.to, nx = d === 'S' ? edgeFeat(0, tj + 1, ti) : d === 'W' ? edgeFeat(1, ti, tj) : d === 'E' ? edgeFeat(1, ti + 1, tj) : null;
    f.wl = Math.max(SEA + 1.5, g - 0.6 - 46.8 * regionP(gx, gz, RP.incise), nx ? nx.wl + 0.6 : -1e9); // (a great river's valley is as deep as the country it runs through lets it cut: hardly at all in a fen)
  }
  // the pass: one on each side of the home country (west and east near the coast, north beyond Corrinvale), and on most borders elsewhere
  const has = homeEdge ? (vert ? m === 1 : m === 0) : _h2(n * 2 + vert, m, 5220 + WSEED) < 0.8;
  if (has) { let s = lerp(lo, hi, _h2(n * 2 + vert, m, 5221 + WSEED)); if (f.gap === f.gap && Math.abs(s - f.gap) < 2600) s = f.gap + (f.gap - s0 > TILE / 2 ? -2800 : 2800); s = clamp(s, s0 + 1400, Math.min(s0 + TILE - 1400, hi + 400));
    if (!clear(s)) { let b = NaN, bd = 1e9; for (let t = lo; t <= hi; t += 100) if (clear(t) && !(Math.abs(t - f.gap) < 2600) && Math.abs(t - s) < bd) { bd = Math.abs(t - s); b = t; } s = b; }
    f.pass = s; 
    f.trade = homeEdge ? (vert ? 9 : 12) : _h2(n * 2 + vert, m, 5222 + WSEED) < 0.55 ? 10 : 4; } // (how much is carried over it: a high road, or a cart track)
  LEGACY = leg; return f;
}
const edgeAt = () => edgeFeat(RIM.vert, RIM.n, Math.min(RIM.vert ? 1 : 1e9, Math.floor((RIM.s - (RIM.vert ? WORLD.z0 : WORLD.x0)) / TILE)));
// how near a point of the home mountains (or their outer flank) lies to the line of one of the home country's three passes, in metres along the border
function homePassD(x, z) {
  let d = 1e9;
  if (z > WORLD.z0 - HOME_FALL - 2800) { if (x < WORLD.x0 + 7500) d = Math.min(d, Math.abs(z - edgeFeat(1, 0, 1).pass)); if (x > WORLD.x1 - 7500) d = Math.min(d, Math.abs(z - edgeFeat(1, 2, 1).pass)); }
  if (z < WORLD.z0 + 7500) d = Math.min(d, Math.abs(x - edgeFeat(0, 0, 0).pass));
  return d;
}
// how much of the home mountains' height is left at a point: less in the col of a pass (but not where one of the home rivers runs)
function homeNotch(x, z) {
  let k = 1;
  const cut = (f, s, t) => { const d = (s - f.pass) / 470; if (d * d >= 12) return; let m = 1; const T = f.rd;
    if (T) { const fi = (s - T.a0) / T.C, fj = (t - T.b0) / T.C, i = Math.floor(fi), j = Math.floor(fj); if (i >= 0 && j >= 0 && i < T.NI - 1 && j < T.NJ - 1) { const u = fi - i, v = fj - j, q = j * T.NI + i, D = T.D; m = smoothstep(130, 430, lerp(lerp(D[q], D[q + 1], u), lerp(D[q + T.NI], D[q + T.NI + 1], u), v)); } }
    k *= 1 - 0.83 * Math.exp(-d * d) * m; };
  if (z > WORLD.z0 - HOME_FALL - 2800) { if (x < WORLD.x0 + 7500) cut(edgeFeat(1, 0, 1), z, x); if (x > WORLD.x1 - 7500) cut(edgeFeat(1, 2, 1), z, x); }
  if (z < WORLD.z0 + 7500) cut(edgeFeat(0, 0, 0), x, z);
  return k;
}
// true within w metres of the line a river (kind 'gap') or a road ('pass') crosses a border by: there the high ground is breached
function inBreach(x, z, kind, w) {
  const d = homeOut(x, z); if (d < 7500 && kind === 'pass' && (d <= 0 || homeFlank(x, z) < HOME_FALL + 1000) && homePassD(x, z) < w) return true; if (d <= 0) return false;
  rimEval(tileI(x), tileJ(z), x, z); const f = edgeAt(); return Math.abs(RIM.s - f[kind]) < w;
}
// the high ground of the borders: foothills, then a range of separate peaks with cols between them, falling away again on the far side.
// Round the home country it is the mountain wall it always was; elsewhere a range in some stretches and a belt of hills in others
function rimHeight0(x, z) {
  const de = rimDist0(x, z); if (de > 3600) return 0;
  const sd = WSEED * 1.1, pk = ridgedMF(x / 900 + sd, z / 900, 5, 395), fine = ridgedMF(x / 260 + sd, z / 260, 3, 398);
  const mass = smoothstep(0.2, 0.8, 0.5 + 0.9 * fbm(x / 1800 + sd, z / 1800, 2, 397)); // where the highest peaks stand
  const plinth = smoothstep(3600, 300, de), wall = smoothstep(950, -250, de);
  // the land climbs through foothills to a range of separate peaks with cols between them, and on beyond into the high country
  return plinth * (0.4 + 0.6 * plinth) * 190 * (0.55 + 0.6 * pk) + wall * (280 + 380 * mass) * (0.4 + 0.8 * pk) + wall * 40 * fine + smoothstep(150, -700, de) * 230;
}
function rimHeight(x, z) {
  let h = 0; const d = homeOut(x, z), hf = d < 9000 ? -rimDist0(x, z) - 350 : 1e6;
  if (hf < 4600) { // the home mountains: as they were on the home country's side (its rivers were planned on them), falling away beyond the middle of the range, a col at each pass
    const notch = homeNotch(x, z);
    if (hf <= 0) return rimHeight0(x, z) * notch;
    const fr = hf + 420 * fbm(x / 1500 + 5.1, z / 1500, 3, 399 + WSEED * 7) * smoothstep(0, 400, hf); // (their outer foot runs in and out)
    if (fr < HOME_FALL) h = rimHeight0(x, z) * (1 - smoothstep(0, HOME_FALL - 300, fr)) * notch;
    const P = smoothstep(4600, 1500, hf) * smoothstep(0, 500, hf), sd = WSEED * 1.1; if (P > 0) h = Math.max(h, P * (0.4 + 0.6 * P) * 190 * (0.55 + 0.6 * ridgedMF(x / 900 + sd, z / 900, 5, 395)) * notch); // and foothills below them
  }
  if (d <= 0) return h; // (inside the home country's box no other border runs)
  rimEval(tileI(x), tileJ(z), x, z); const u = RIM.ug; if (u > 5500) return h;
  // a border is a high range in some stretches and a belt of wooded hills in others, broad here and narrow there
  const wf = lerp(0.5, 1.35, smoothstep(-0.3, 0.3, fbm(x / 3300 + 2.2, z / 3300, 2, 396 + WSEED * 7))), de = u / wf - 350; if (de > 3600) return h;
  const f = edgeAt(), s = RIM.s;
  let amp = lerp(0.12, 1, smoothstep(-0.05, 0.4, fbm(x / 8000 + 7.7, z / 8000, 2, 394 + WSEED * 7))) * smoothstep(0, 1500, Math.min(hf, d)); // (a belt that runs up to the home country dies away before it)
  amp *= regionP(x, z, RP.rim);                                                                                  // (low through the fen, high over the moor)
  if (f.gap === f.gap) { const q = (s - f.gap) / 520; if (q * q < 12) amp *= 1 - 0.985 * Math.exp(-q * q); }   // the river's gap
  if (f.pass === f.pass) { const q = (s - f.pass) / 470; if (q * q < 12) amp *= 1 - 0.83 * Math.exp(-q * q); }  // the pass: a col between two peaks
  const sd = WSEED * 1.1, pk = ridgedMF(x / 900 + sd, z / 900, 5, 395), fine = ridgedMF(x / 260 + sd, z / 260, 3, 398);
  const mass = smoothstep(0.2, 0.8, 0.5 + 0.9 * fbm(x / 1800 + sd, z / 1800, 2, 397));
  const plinth = smoothstep(3600, 300, de), wall = smoothstep(950, -250, de);
  return Math.max(h, amp * (plinth * (0.4 + 0.6 * plinth) * 190 * (0.55 + 0.6 * pk) + wall * (280 + 380 * mass) * (0.4 + 0.8 * pk) + wall * 40 * fine + smoothstep(150, -350, de) * 230));
}
// three of the layers beyond home (of unit weight): the knolls (as the home country's far out), the hillocks and the swells
function knollAt(x, z) { const wx = x + 40 * fbm(x / 300, z / 300, 2, 23), wz = z + 40 * fbm(x / 300 + 5, z / 300, 2, 24); return 22.72 * (0.6 * ridgeNoise(wx / 230, wz / 230, 4, 25) + 0.4 * (fbm(wx / 150, wz / 150, 4, 26) * 0.5 + 0.5) - 0.42); }
function hillockAt(x, z) { const wx = x + 25 * fbm(x / 160 + 3.3, z / 160, 2, 28), wz = z + 25 * fbm(x / 160, z / 160 + 7.1, 2, 29); return 24 * (0.65 * ridgeNoise(wx / 110, wz / 110, 3, 31 + WSEED * 3) + 0.35 * (fbm(wx / 70, wz / 70, 2, 33) * 0.5 + 0.5) - 0.481); }
function swellAt(x, z) { return 4.5 * fbm(x / 260 + 11, z / 260, 3, 21); }
// the raw height before level plots and roads are cut in, and before the rivers have cut their valleys (terrainRaw, in 03_water.js, adds those)
function terrainBase(x, z, noRim) {
  const dIn = SHORE - z; const r0 = Math.hypot(x, z);
  const wW = smoothstep(800, 1400, r0), rw = wW > 0 ? regionW(x, z) : null; // the kind of country this is (null: the home country's own)
  const RL = rw ? reliefAt(x, z, rw) : null, wr = RL ? RL.wild : wW > 0 ? wildReliefAt(x, z) : null; // (beyond home the relief is made in layers)
  let h = 0.6 + 45 * (1 - Math.exp(-Math.max(0, dIn) / 330));      // the land climbs away from the sea
  h += RL ? swellAt(x, z) * RL.swell * RL.lift : 4.5 * fbm(x / 260 + 11, z / 260, 3, 21); // broad swells
  const inside = pointInPoly(x, z, WALL_PTS) && z < SHORE + 2;
  const wd = inside ? 0 : wallDist(x, z);
  const out = smoothstep(4, 75, wd);
  h += (1 - out * 0.7) * 2.2 * fbm(x / 70, z / 70, 3, 22);         // small rises and dips in the streets
  h += 16 * Math.exp(-(x * x + (z + 128) * (z + 128)) / (42 * 42)); // the castle knoll
  if (RL) { // beyond home: the knolls and the hillocks by the kind of country, lower on the valley floors, and hillier in some stretches than others
    const fl = out * lerp(1, lerp(0.35, 1, wr[1]), wW) * (1 + RL.fade * (1.1 * smoothstep(-0.4, 0.4, fbm(x / 1700 + 2.9, z / 1700, 2, 35 + WSEED * 3)) - 0.55)), f = RL.lift;
    if (RL.knoll > 0.004) h += fl * RL.knoll * (RLAY.mean[2] + f * (knollAt(x, z) - RLAY.mean[2]));
    if (RL.hillock > 0.004) h += fl * RL.hillock * RL.fade * f * hillockAt(x, z);
  } else {
  // hills beyond the walls, bigger towards the horizon
  const far = smoothstep(330, 700, Math.hypot(x, z));
  const amp = out * (26 + 45 * far) * lerp(1, 0.32, smoothstep(700, 1700, r0)); // out in the country the big shapes carry the relief, the knolls calm down
  if (amp > 0.01) {
    const wx = x + 40 * fbm(x / 300, z / 300, 2, 23), wz = z + 40 * fbm(x / 300 + 5, z / 300, 2, 24);
    const hills = 0.6 * ridgeNoise(wx / 230, wz / 230, 4, 25) + 0.4 * (fbm(wx / 150, wz / 150, 4, 26) * 0.5 + 0.5);
    h += amp * (hills - 0.42) * (wr ? lerp(1, lerp(0.35, 1, wr[1]), wW) : 1);
  } }
  if (wr) h += out * wW * ((RL ? wr[0] + regionMix(rw, RP.lift) + regionShape(x, z, rw, RL.lift) : wr[0]) + 70 * smoothstep(1500, 14000, coastInland(x) - z)); // the land rises slowly towards the interior (each kind of country in its own shape)
  if (r0 > 5500 && !noRim) h += LEGACY ? rimHeight0(x, z) : rimHeight(x, z);
  if (Math.abs(x - 205) < 700 && Math.abs(z + 220) < 700) h += out * riseHeight(x, z); // it has faded to nothing long before the box ends
  // western downs framing the other side of the bay
  { const dx = x + 300, dz = z + 120; h += out * 30 * Math.exp(-(dx * dx) / (90 * 90) - (dz * dz) / (190 * 190)); }
  // the coast: beaches beside the walls, cliffs at the headlands
  const d = coastZ(x) - z;
  if (Math.abs(x) >= 158 || z > SHORE) {
    if (d < 0) h = SEA - 0.3 - Math.min(6, -d * 0.06);               // the sea bed shelves gently: a band of shallows
    else {
      const inland = Math.max(h, SEA + 0.5);
      // wide beaches near the city, cliffs at the headlands; far along, the shore slope grows with the height of the land behind it
      const W = lerp(lerp(40, 9, smoothstep(240, 420, Math.abs(x))), clamp((inland - SEA) * 0.8, 10, 110), smoothstep(900, 1500, Math.abs(x)));
      h = SEA + 0.15 + (inland - SEA - 0.15) * smoothstep(0, W, d);
    }
  }
  if (dIn > 30 && !inside && r0 < 1500) h = Math.max(h, 1.2 + (dIn - 30) * 0.01);  // no inland lakes below the sea
  if (r0 > 1400) { const dC = coastZ(x) - z; if (dC > 30) h = Math.max(h, SEA + 2.2 * smoothstep(30, 150, dC)); }
  // mountain ranges ring the land beyond the walkable country; the bay stays open to the south
  // a few islands far out in the bay
  for (const [ix, iz, ih, ir] of [[-330, 720, 34, 90], [120, 860, 22, 70], [360, 690, 16, 55]]) { const d = Math.hypot(x - ix, (z - iz) * 1.6); if (d < ir * 1.6) h = Math.max(h, SEA - 2 + (ih + 2) * Math.pow(Math.max(0, 1 - d / ir), 0.8) * (0.8 + 0.3 * fbm(x / 40, z / 40, 2, 81))); }
  // mountain massifs stand beyond the walkable country, each with foothills stepping down to the plain; the bay stays open
  if (Math.hypot(x, z) > 560) {
    let m = 0;
    for (const [mx, mz, H, rx, rz] of MASSIFS) {
      const ml = Math.hypot(mx, mz), ux = mx / ml, uz = mz / ml; const dx = x - mx, dz = z - mz; const lx = (dx * -uz + dz * ux) / rx, lz = (dx * ux + dz * uz) / rz;
      const d2 = lx * lx + lz * lz; if (d2 > 4) continue;
      const shape = Math.exp(-d2 * 1.3); const wx = x + 50 * fbm(x / 300, z / 300, 2, 71), wz = z + 50 * fbm(x / 300 + 9, z / 300, 2, 72);
      m = Math.max(m, H * shape * (0.55 + 0.6 * Math.pow(ridgeNoise(wx / 170, wz / 170, 5, 73), 1.3)) + 28 * smoothstep(4, 1, d2) * (0.5 + 0.5 * fbm(x / 90, z / 90, 3, 74)));
    }
    h += m * smoothstep(560, 700, Math.hypot(x, z));
  }
  return h;
}

/* ---------------- baking ---------------- */
// pads: level plots [{x, z, r} or {o: obb}], blended into the surrounding ground over `blend` metres
function bakeTerrain(pads = []) {
  const { C, R, N } = TG; const S = N + 1; TH = new Float32Array(S * S);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) TH[j * S + i] = terrainRaw(-R + i * C, -R + j * C);
  for (const p of pads) applyPad(p);
}
// the outermost ring keeps the raw heights, so the generated country beside it meets it without a crack
function sealTerrainEdge() {
  const { C, R, N } = TG; const S = N + 1;
  for (let i = 0; i <= N; i++) for (const j of [0, N]) { TH[j * S + i] = terrainRaw(-R + i * C, -R + j * C); TH[i * S + j] = terrainRaw(-R + j * C, -R + i * C); }
}
function padDist(p, x, z) {
  if (p.o) { const [lx, lz] = oLocal(p.o, x, z); const qx = Math.max(0, Math.abs(lx) - p.o.hx), qz = Math.max(0, Math.abs(lz) - p.o.hz); return Math.hypot(qx, qz); }
  return Math.max(0, Math.hypot(x - p.x, z - p.z) - p.r);
}
function applyPad(p) {
  const { C, R, N } = TG; const S = N + 1; const blend = p.blend ?? 10;
  const ext = p.o ? Math.max(p.o.hx, p.o.hz) * 1.5 : p.r; const cx = p.o ? p.o.x : p.x, cz = p.o ? p.o.z : p.z;
  const i0 = Math.max(0, Math.floor((cx - ext - blend + R) / C)), i1 = Math.min(N, Math.ceil((cx + ext + blend + R) / C));
  const j0 = Math.max(0, Math.floor((cz - ext - blend + R) / C)), j1 = Math.min(N, Math.ceil((cz + ext + blend + R) / C));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const d = padDist(p, -R + i * C, -R + j * C); if (d > blend) continue;
    const w = 1 - smoothstep(0, blend, d); const k = j * S + i; TH[k] = lerp(TH[k], p.h, w);
  }
}
// cut a road into the slope: level across, straight grade along (hA → hB)
function levelRoad(ax, az, bx, bz, hA, hB, w, blend = 3.5) {
  const { C, R, N } = TG; const S = N + 1; const pad = w / 2 + blend;
  const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad + R) / C)), i1 = Math.min(N, Math.ceil((Math.max(ax, bx) + pad + R) / C));
  const j0 = Math.max(0, Math.floor((Math.min(az, bz) - pad + R) / C)), j1 = Math.min(N, Math.ceil((Math.max(az, bz) + pad + R) / C));
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1e-9;
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = -R + i * C, z = -R + j * C; const t = clamp(((x - ax) * dx + (z - az) * dz) / L2, 0, 1);
    const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t)); if (d > pad) continue;
    const wgt = 1 - smoothstep(w / 2 + 0.5, pad, d); const k = j * S + i; TH[k] = lerp(TH[k], lerp(hA, hB, t), wgt);
  }
}
// lower the ground (never raise it) inside a rectangle to below hFn(x, z): built ramps and landings sit on it cleanly
function carveTerrain(x0, z0, x1, z1, hFn) {
  const { C, R, N } = TG; const S = N + 1;
  const i0 = Math.max(0, Math.floor((x0 + R) / C)), i1 = Math.min(N, Math.ceil((x1 + R) / C)), j0 = Math.max(0, Math.floor((z0 + R) / C)), j1 = Math.min(N, Math.ceil((z1 + R) / C));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * S + i; TH[k] = Math.min(TH[k], hFn(-R + i * C, -R + j * C)); }
}
// reshape the ground inside a rectangle: fn(x, z, h) returns the new height and reads the heights as they were before the call
function shapeTerrain(x0, z0, x1, z1, fn) {
  const { C, R, N } = TG; const S = N + 1, out = [];
  const i0 = Math.max(0, Math.floor((x0 + R) / C)), i1 = Math.min(N, Math.ceil((x1 + R) / C)), j0 = Math.max(0, Math.floor((z0 + R) / C)), j1 = Math.min(N, Math.ceil((z1 + R) / C));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * S + i; out.push(k, fn(-R + i * C, -R + j * C, TH[k])); }
  for (let q = 0; q < out.length; q += 2) TH[out[q]] = out[q + 1];
}
// height at any point; inside the fine grid this matches the rendered triangles exactly
// a map of its own (a land, src/08_land.js) answers for the ground while it is made or walked: the drapes, the slopes and the footing read it
let GROUND_H = null;
function terrainH(x, z) {
  if (GROUND_H) return GROUND_H(x, z);
  const { C, R, N } = TG; const fx = (x + R) / C, fz = (z + R) / C;
  const i = Math.floor(fx), j = Math.floor(fz);
  if (!TH || i < 0 || j < 0 || i >= N || j >= N) return Wild.heightAt(x, z);
  const u = fx - i, v = fz - j, S = N + 1, k = j * S + i;
  const h00 = TH[k], h10 = TH[k + 1], h01 = TH[k + S], h11 = TH[k + S + 1];
  return u >= v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h11 - h01) * u + (h01 - h00) * v;
}
function terrainSlope(x, z) { const e = 2; return Math.hypot(terrainH(x + e, z) - terrainH(x - e, z), terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e); }
function terrainNormal(x, z, e = 2) { const gx = (terrainH(x + e, z) - terrainH(x - e, z)) / (2 * e), gz = (terrainH(x, z + e) - terrainH(x, z - e)) / (2 * e); return v3norm([-gx, 1, -gz]); }

/* ---------------- routing over the land ---------------- */
// A* on the fine grid (16 directions). cost(x,z) returns Infinity where a road may not go.
// grade: comfortable slope; steeper ground costs quadratically more, so roads bend along the contours
function routeTerrain(from, to, { grade = 0.08, block = null, extra = null, maxNodes = 60000 } = {}) {
  const { C, R, N } = TG; const S = N + 1;
  const idx = (x, z) => [clamp(Math.round((x + R) / C), 0, N), clamp(Math.round((z + R) / C), 0, N)];
  const [si, sj] = idx(from[0], from[1]), [ti, tj] = idx(to[0], to[1]);
  const start = sj * S + si, goal = tj * S + ti;
  const g = new Float32Array(S * S).fill(Infinity), came = new Int32Array(S * S).fill(-1), closed = new Uint8Array(S * S);
  const heap = [], push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
  g[start] = 0; push(start, 0); let n = 0;
  while (heap.length && n++ < maxNodes) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1; if (k === goal) break;
    const i = k % S, j = (k - i) / S; const hk = TH[k];
    for (const [di, dj] of DIRS) {
      const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni > N || nj > N) continue;
      const nk = nj * S + ni; if (closed[nk]) continue;
      const x = -R + ni * C, z = -R + nj * C; if (block && nk !== goal && block(x, z)) continue;
      const len = Math.hypot(di, dj) * C; const gr = Math.abs(TH[nk] - hk) / len;
      let c = len * (1 + (gr / grade) * (gr / grade)); if (extra) c += extra(x, z) * len;
      const ng = g[k] + c; if (ng < g[nk]) { g[nk] = ng; came[nk] = k; push(nk, ng + Math.hypot(ti - ni, tj - nj) * C); }
    }
  }
  if (came[goal] < 0 && goal !== start) return null;
  const pts = []; for (let k = goal; k >= 0; k = came[k]) { const i = k % S, j = (k - i) / S; pts.push([-R + i * C, -R + j * C]); if (k === start) break; }
  pts.reverse(); pts[0] = from.slice(); pts[pts.length - 1] = to.slice();
  return pts;
}
// Ramer–Douglas–Peucker, then corner-cutting so routed roads curve instead of zig-zagging
function simplifyPath(pts, eps = 2.5) {
  if (pts.length < 3) return pts.slice();
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const rec = (a, b) => { let m = -1, md = eps; for (let i = a + 1; i < b; i++) { const d = segDist(pts[i][0], pts[i][1], pts[a][0], pts[a][1], pts[b][0], pts[b][1]).d; if (d > md) { md = d; m = i; } } if (m >= 0) { keep[m] = 1; rec(a, m); rec(m, b); } };
  rec(0, pts.length - 1); return pts.filter((_, i) => keep[i]);
}
function smoothPath(pts, iters = 2) {
  let P = pts;
  for (let it = 0; it < iters; it++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q.push(P[P.length - 1]); P = Q; }
  return P;
}
// points every `step` metres along the path (fewer or more than it had), ends kept
function resampleEven(pts, step) {
  const out = [pts[0].slice()]; let carry = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1], l = Math.hypot(bx - ax, bz - az); let t = step - carry;
    for (; t <= l; t += step) out.push([ax + (bx - ax) * t / l, az + (bz - az) * t / l]);
    carry = l - (t - step);
  }
  const e = pts[pts.length - 1], last = out[out.length - 1]; if (Math.hypot(e[0] - last[0], e[1] - last[1]) > step * 0.3) out.push(e.slice()); else out[out.length - 1] = e.slice();
  return out;
}
function resamplePath(pts, step) {
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1]; const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / step)); for (let k = 1; k <= n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); }
  return out;
}

/* ---------------- ground meshes ---------------- */
// Vertex-lit terrain: smooth normals from the heightfield, one geometry per ground material.
// mat(x, z, h, slope) picks the surface of a cell; tint(x, z, h) returns an rgb multiplier.
const CAV8 = [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]; // where a vertex looks for hollows and crests
const TERRAIN_LIGHT = v3norm([0.8, 0.42, 0.5]); // a low morning sun from the east-south-east, about 24° up
function terrainShade(n) { const d = Math.max(0, v3dot(n, TERRAIN_LIGHT)); const k = 0.52 + 0.88 * d; return [k * lerp(0.78, 1.2, d), k * lerp(0.86, 1.0, d), k * lerp(1.12, 0.72, d)]; }
function buildTerrainMeshes(mats, matOf, tintOf) {
  const groups = new Map(); const grp = k => { let g = groups.get(k); if (!g) groups.set(k, g = { p: [], u: [], c: [], i: [] }); return g; };
  const { C, R, N } = TG; const S = N + 1;
  // per-vertex colour once
  const col = new Float32Array(S * S * 3);
  const th = (i, j) => i < 0 || j < 0 || i > N || j > N ? terrainRaw(-R + i * C, -R + j * C) : TH[j * S + i];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -R + i * C, z = -R + j * C; const k = j * S + i;
    const hl = th(i - 1, j), hr = th(i + 1, j), hd = th(i, j - 1), hu = th(i, j + 1);
    const EX = 2.4; // relief is drawn a little steeper than it is, so gentle ground still reads from above
    const n = v3norm([-(hr - hl) / (2 * C) * EX, 1, -(hu - hd) / (2 * C) * EX]); const sh = terrainShade(n); const t = tintOf(x, z, TH[k], n);
    let avg = 0; for (const [di, dj] of CAV8) avg += th(i + di, j + dj); avg /= 8;
    const cav = clamp(1 + (TH[k] - avg) * 0.045, 0.72, 1.1); // hollows darker, crests catch the light
    col[k * 3] = sh[0] * t[0] * cav; col[k * 3 + 1] = sh[1] * t[1] * cav; col[k * 3 + 2] = sh[2] * t[2] * cav;
  }
  TCOL = col;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const k00 = j * S + i, k10 = k00 + 1, k01 = k00 + S, k11 = k01 + 1;
    const x = -R + i * C, z = -R + j * C; const hc = (TH[k00] + TH[k11]) / 2;
    if (Math.max(TH[k00], TH[k10], TH[k01], TH[k11]) < SEA - 3) continue; // deep water: nothing to see
    const slope = Math.hypot(TH[k10] - TH[k00] + TH[k11] - TH[k01], TH[k01] - TH[k00] + TH[k11] - TH[k10]) / (2 * C);
    const key = matOf(x + C / 2, z + C / 2, hc, slope); const g = grp(key); const b = g.p.length / 3;
    // steep rock: wrap the texture round the face instead of stretching it down the slope
    const steep = key === 'tRock' || key === 'tCrag', alongZ = Math.abs(TH[k10] - TH[k00] + TH[k11] - TH[k01]) > Math.abs(TH[k01] - TH[k00] + TH[k11] - TH[k10]);
    for (const [kk, di, dj] of [[k00, 0, 0], [k10, 1, 0], [k01, 0, 1], [k11, 1, 1]]) {
      const vx = x + di * C, vz = z + dj * C; g.p.push(vx, TH[kk], vz); g.u.push(steep ? (alongZ ? vz : vx) / 4 : vx / 5, steep ? TH[kk] / 4 : vz / 5); g.c.push(col[kk * 3], col[kk * 3 + 1], col[kk * 3 + 2]);
    }
    g.i.push(b, b + 3, b + 1, b, b + 2, b + 3); // (00,11,10) and (00,01,11): the same split terrainH uses
    // along the shore, grass fades out over the sand instead of ending in steps
    if (key === 'tSand' && Math.max(TH[k00], TH[k10], TH[k01], TH[k11]) > SEA + 0.6) {
      const f = grp('tGrassFade'); f.rgba = true; const fb = f.p.length / 3;
      for (const [kk, di, dj] of [[k00, 0, 0], [k10, 1, 0], [k01, 0, 1], [k11, 1, 1]]) {
        const vx = x + di * C, vz = z + dj * C; const tg = tintOf(vx, vz, SEA + 3, [0, 1, 0]);
        f.p.push(vx, TH[kk], vz); f.u.push(vx / 5, vz / 5); f.c.push(col[kk * 3] * tg[0], col[kk * 3 + 1] * tg[1], col[kk * 3 + 2] * tg[2], smoothstep(SEA + 0.7, SEA + 2.3, TH[kk]));
      }
      f.i.push(fb, fb + 3, fb + 1, fb, fb + 2, fb + 3);
    }
  }
  // a skirt hangs from the fine grid's outer edge, so the seam with the coarse ring can never show sky
  { const g = grp('farGround');
    const edge = (i0, j0, i1, j1) => { const k0 = j0 * S + i0, k1 = j1 * S + i1; const x0 = -R + i0 * C, z0 = -R + j0 * C, x1 = -R + i1 * C, z1 = -R + j1 * C; const b = g.p.length / 3;
      g.p.push(x0, TH[k0], z0, x1, TH[k1], z1, x1, TH[k1] - 8, z1, x0, TH[k0] - 8, z0); g.u.push(x0 / 5, 0, x1 / 5, 0, x1 / 5, 1.6, x0 / 5, 1.6); for (const k of [k0, k1, k1, k0]) g.c.push(col[k * 3] * 0.8, col[k * 3 + 1] * 0.8, col[k * 3 + 2] * 0.8);
      g.i.push(b, b + 1, b + 2, b, b + 2, b + 3, b, b + 2, b + 1, b, b + 3, b + 2); };
    for (let i = 0; i < N; i++) { edge(i, 0, i + 1, 0); edge(i, N, i + 1, N); edge(0, i, 0, i + 1); edge(N, i, N, i + 1); }
  }
  const out = new THREE.Group();
  for (const [k, g] of groups) {
    if (!g.i.length) continue; const m = mats[k]; if (!m) { console.warn('missing terrain material', k); continue; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(g.c, g.rgba ? 4 : 3));
    geo.setIndex(g.i); geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, m); mesh.matrixAutoUpdate = false; out.add(mesh);
  }
  return out;
}
// the sea: finer near the coast so shallows show lighter and a line of foam marks the shore
function buildWater(mat) {
  // one seamless grid (no T-junctions, so no pixel cracks): fine near the coast, coarse towards the horizon
  const xs = [-1500, -1200, -950, -760]; for (let x = -600; x <= 600; x += 8) xs.push(x); xs.push(760, 950, 1200, 1500);
  const zs = [-1500, -1000, -600, -300, -120, 40, 100]; for (let z = SHORE - 10; z <= 600; z += 8) zs.push(z); zs.push(760, 950, 1200, 1500);
  const shade = (x, z) => {
    const d = SEA - terrainH(x, z); const sh = smoothstep(2.8, 0.2, d), foam = smoothstep(0.45, 0.05, d);
    const far = smoothstep(250, 900, z); // toward the horizon the bay picks up the sky
    return [lerp(1, 1.3, sh) + foam * 0.5 + far * 0.18, lerp(1, 1.5, sh) + foam * 0.45 + far * 0.2, lerp(1, 1.36, sh) + foam * 0.4 + far * 0.18];
  };
  const p = [], u = [], c = [], idx = []; const NX = xs.length;
  for (const z of zs) for (const x of xs) { p.push(x, SEA, z); u.push(x / 6, z / 6); c.push(...shade(x, z)); }
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < NX - 1; i++) { const a = j * NX + i; idx.push(a, a + NX, a + 1, a + 1, a + NX, a + NX + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  geo.setIndex(idx); geo.computeBoundingSphere(); const m = new THREE.Mesh(geo, mat); m.matrixAutoUpdate = false; return m;
}
// the ground's own light (relief, cavities, baked shadows) at any point, so paving and yards are lit like the earth under them
let TCOL = null;
function groundColAt(x, z) {
  const { C, R, N } = TG; const S = N + 1; const fx = (x + R) / C, fz = (z + R) / C;
  const i = clamp(Math.floor(fx), 0, N - 1), j = clamp(Math.floor(fz), 0, N - 1), u = clamp(fx - i, 0, 1), v = clamp(fz - j, 0, 1);
  const k00 = (j * S + i) * 3, k10 = k00 + 3, k01 = k00 + S * 3, k11 = k01 + 3, out = [1, 1, 1];
  if (!TCOL) return out;
  for (let c = 0; c < 3; c++) out[c] = lerp(lerp(TCOL[k00 + c], TCOL[k10 + c], u), lerp(TCOL[k01 + c], TCOL[k11 + c], u), v);
  return out;
}
// relight every vertex of the given builder groups from the ground (keeps any alpha)
function relightGround(gb, keys, tints = {}) {
  for (const k of keys) { const g = gb.g.get(k); if (!g) continue; const st = g.rgba ? 4 : 3, t = tints[k] || [1, 1, 1];
    for (let v = 0, n = g.p.length / 3; v < n; v++) { const c = groundColAt(g.p[v * 3], g.p[v * 3 + 2]); g.c[v * st] = c[0] * t[0]; g.c[v * st + 1] = c[1] * t[1]; g.c[v * st + 2] = c[2] * t[2]; } }
}
// a soft margin either side of a strip: the surface thins out over the ground beside it, along a ragged line
function drapeFeather(gb, key, pts, w, f, { lift = 0.04, tw = 3, seed = 1 } = {}) {
  const L = pts.length; if (L < 2) return; const g = gb.grp(key); g.rgba = true; const saved = gb.xf; gb.xf = null;
  const rng = new RNG(seed);
  for (const s of [1, -1]) {
    let prev = null;
    for (let i = 0; i < L; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(L - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * s, nz = dx / l * s;
      const ww = w / 2 - 0.25 * f, fo = w / 2 + f * (0.35 + rng.next() * 1.1);
      const ix = pts[i][0] + nx * ww, iz = pts[i][1] + nz * ww, ox = pts[i][0] + nx * fo, oz = pts[i][1] + nz * fo;
      const cur = [[ix, terrainH(ix, iz) + lift, iz], [ox, terrainH(ox, oz) + lift, oz]];
      if (prev) { const base = g.p.length / 3;
        for (const [p, al] of [[prev[0], 1], [prev[1], 0], [cur[1], 0], [cur[0], 1]]) { g.p.push(p[0], p[1], p[2]); g.u.push(p[0] / tw, p[2] / tw); g.c.push(1, 1, 1, al); }
        if (s > 0) g.i.push(base, base + 2, base + 1, base, base + 3, base + 2); else g.i.push(base, base + 1, base + 2, base, base + 2, base + 3); }
      prev = cur;
    }
  }
  gb.xf = saved;
}
// a strip laid over the ground along a path (roads, paths): pts [[x,z]...], heights from hAt or the terrain
// uvAlong: the texture runs along the strip (kerbs), instead of being projected from above
function drapeStrip(gb, key, pts, w, { lift = 0.06, hAt = null, tw = 3, uvAlong = false } = {}) {
  const L = pts.length; if (L < 2) return;
  if (uvAlong) { let run = 0; const saved = gb.xf; gb.xf = null;
    for (let i = 1; i < L; i++) {
      const E = (k, s) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(L - 1, k + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; const x = pts[k][0] - dz / l * w / 2 * s, z = pts[k][1] + dx / l * w / 2 * s; return [x, terrainH(x, z) + lift, z]; };
      const seg = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / tw;
      gb.quad4(key, E(i - 1, 1), E(i, 1), E(i, -1), E(i - 1, -1), [run, 1], [run + seg, 1], [run + seg, 0], [run, 0], [0, 1, 0]); run += seg;
    }
    gb.xf = saved; return; }
  const edge = (i, s) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(L - 1, i + 1)]; const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    const x = pts[i][0] - dz / l * w / 2 * s, z = pts[i][1] + dx / l * w / 2 * s; const h = hAt ? hAt(i, x, z) : terrainH(x, z);
    return [x, h + lift, z];
  };
  let prevL = edge(0, 1), prevR = edge(0, -1);
  for (let i = 1; i < L; i++) {
    const l = edge(i, 1), r = edge(i, -1);
    gb.quad4(key, prevL, l, r, prevR, [prevL[0] / tw, prevL[2] / tw], [l[0] / tw, l[2] / tw], [r[0] / tw, r[2] / tw], [prevR[0] / tw, prevR[2] / tw], [0, 1, 0]);
    prevL = l; prevR = r;
  }
}
// a flat-ish polygon patch (squares, yards, fields) laid over the ground on a local grid
function drapePatch(gb, key, xf, x0, z0, x1, z1, { cell = 4, lift = 0.05, tw = 3, uvFrame = false } = {}) {
  const nx = Math.max(1, Math.ceil((x1 - x0) / cell)), nz = Math.max(1, Math.ceil((z1 - z0) / cell));
  const P = (a, b) => { const lx = x0 + (x1 - x0) * a / nx, lz = z0 + (z1 - z0) * b / nz; const [wx, wz] = xfP(xf, lx, lz); return { p: [wx, terrainH(wx, wz) + lift, wz], uv: uvFrame ? [lx / tw, lz / tw] : [wx / tw, wz / tw] }; };
  const saved = gb.xf; gb.xf = null;
  for (let b = 0; b < nz; b++) for (let a = 0; a < nx; a++) {
    const A = P(a, b), B = P(a + 1, b), Cc = P(a + 1, b + 1), D = P(a, b + 1);
    gb.quad4(key, A.p, B.p, Cc.p, D.p, A.uv, B.uv, Cc.uv, D.uv, [0, 1, 0]);
  }
  gb.xf = saved;
}
function drapeDisc(gb, key, cx, cz, r, { segs = 16, rings = 3, lift = 0.05, tw = 3, h = null } = {}) {
  const saved = gb.xf; gb.xf = null;
  const P = (rr, a) => { const x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr; return [x, (h ?? terrainH(x, z)) + lift, z]; };
  for (let ring = 0; ring < rings; ring++) {
    const r0 = r * ring / rings, r1 = r * (ring + 1) / rings;
    for (let i = 0; i < segs; i++) {
      const a0 = i / segs * Math.PI * 2, a1 = (i + 1) / segs * Math.PI * 2;
      const p0 = P(r0, a0), p1 = P(r1, a0), p2 = P(r1, a1), p3 = P(r0, a1); const uv = p => [p[0] / tw, p[2] / tw];
      if (ring === 0) gb.tri(key, p0, p1, p2, uv(p0), uv(p1), uv(p2), [0, 1, 0]);
      else gb.quad4(key, p0, p1, p2, p3, uv(p0), uv(p1), uv(p2), uv(p3), [0, 1, 0]);
    }
  }
  gb.xf = saved;
}
// relief shading for the automap, drawn once
function terrainMapImage(size = 512, landCol = null) {
  const [c, x] = cnv(size, size); const img = x.createImageData(size, size); const a = img.data; const W = TG.R * 2;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const wx = -TG.R + (px + 0.5) / size * W, wz = -TG.R + (py + 0.5) / size * W; const h = terrainH(wx, wz); const k = (py * size + px) * 4;
    if (h < SEA) { a[k] = 29; a[k + 1] = 52; a[k + 2] = 70; a[k + 3] = 255; continue; }
    const n = terrainNormal(wx, wz, 3); const sh = clamp(0.55 + 0.9 * (n[0] * -0.6 + n[2] * -0.6 + n[1] * 0.5 - 0.35), 0.35, 1.25);
    const e = clamp(h / 90, 0, 1); let r = lerp(44, 88, e), g = lerp(56, 80, e), b = lerp(34, 52, e);
    if (h < SEA + 1.2) { r = 106; g = 94; b = 68; }
    if (landCol) { const lc = landCol(wx, wz); if (lc) [r, g, b] = lc; }
    a[k] = r * sh; a[k + 1] = g * sh; a[k + 2] = b * sh; a[k + 3] = 255;
  }
  x.putImageData(img, 0, 0); return c;
}
