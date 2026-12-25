/* =====================================================================
   Settlement: where the people of the generated country live and farm,
   planned once for the whole country at load (after the rivers, the lie
   of the land and the tracks). Villages and hamlets stand where people
   would settle: on dry, gentle ground near water, by a track, at a
   junction or a crossing, on the valley floor or its edge, out of the
   wind. Each has a territory: fields on the good land round it, pasture
   on the slopes beyond, then wood or moor. Farmsteads stand in it, joined
   by lanes to the village and the tracks. The fields are laid out as
   blocks of strips (furlongs) on a lattice turned to a lane, the contour
   or the city's own fields, filling the farmland and thinning outwards.
   The chunks draw from this plan: a block's strips are worked out the
   same whichever chunk asks.
   ===================================================================== */
const SETTLE_R = { village: [950, 1400], hamlet: [520, 850], city: [2200, 2900], town: [1400, 1850] }; // how far (in walking effort) the fields and the pasture reach
// how close set the places are, of the home country's spacing: beyond it (since 2026-12-08) villages and hamlets stand half as far apart, and
// each one's fields and pasture reach half as far, so the pattern of farm and wild is the same at half its size (the places keep their size)
const SETTLE_K = { home: HOME_HALF ? 0.5 : 1, beyond: 0.5, homeVillage: HOME_HALF ? 0.7 : 1 }; // (the halved home: as beyond it, but its villages 0.7 as far apart as today's, as they stand beyond it with each kind's own spacing)
// and how far each one's fields reach, of the home country's: a little more than half, so the farmland between the closer places still meets
const SETTLE_REACH = { home: HOME_HALF ? 0.8 : 1, beyond: 0.62 }; // (the halved home's villages stand 0.7 as far apart: their fields reach 0.8 as far, so they meet)
// the kinds of way, by the traffic they carry: a high road (gravel, between the towns and through the busiest country), a cart track,
// a lane to the farms, and a green lane (two worn ruts in the grass, little used)
const WAY = { track: 0, road: 1, lane: 2, green: 3 }, WAY_W = [3.4, 5.0, 2.5, 2.4];
const SETTLE_NAMES = [['Ash', 'Bram', 'Cold', 'Elm', 'Fern', 'Gor', 'Hart', 'Kel', 'Lark', 'Mer', 'Oak', 'Rook', 'Sedge', 'Thorn', 'Wil', 'Bar', 'Dun', 'Hol', 'Brack', 'Stan', 'Ald', 'Bur', 'Cran', 'Ever', 'Fox', 'Lang', 'Mill', 'Nor', 'Sut', 'Wether'],
  ['ford', 'ham', 'wick', 'by', 'stead', 'ley', 'combe', 'thorpe', 'well', 'hollow', 'cote', 'mere', 'field', 'bridge', 'worth', 'ton', 'den', 'hurst']];
// where the places stand close (beyond home, and in the halved home) a country has more of them than names to share out: more parts
const SETTLE_NAMES_CLOSE = [[...SETTLE_NAMES[0], 'Ark', 'Bex', 'Chal', 'Clay', 'Dray', 'Eg', 'Fal', 'Gat', 'Hather', 'Hen', 'Ick', 'Kirk', 'Lid', 'Mar', 'Ned', 'Ock', 'Ox', 'Pen', 'Pres', 'Red', 'Rush', 'Sal', 'Shep', 'Tad', 'Wen', 'Wool'],
  [...SETTLE_NAMES[1], 'bury', 'ing', 'stow', 'wold', 'ey', 'brook', 'hope', 'wood', 'ridge', 'holt']];
function _chamfer(D, NI, NJ, C) { // distances on a grid from the cells set to 0 (two passes)
  const d1 = C, d2 = C * 1.4142;
  for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const k = j * NI + i; let v = D[k]; if (i > 0) v = Math.min(v, D[k - 1] + d1); if (j > 0) { v = Math.min(v, D[k - NI] + d1); if (i > 0) v = Math.min(v, D[k - NI - 1] + d2); if (i < NI - 1) v = Math.min(v, D[k - NI + 1] + d2); } D[k] = v; }
  for (let j = NJ - 1; j >= 0; j--) for (let i = NI - 1; i >= 0; i--) { const k = j * NI + i; let v = D[k]; if (i < NI - 1) v = Math.min(v, D[k + 1] + d1); if (j < NJ - 1) { v = Math.min(v, D[k + NI] + d1); if (i < NI - 1) v = Math.min(v, D[k + NI + 1] + d2); if (i > 0) v = Math.min(v, D[k + NI - 1] + d2); } D[k] = v; }
}
// a binary heap of (key, value) pairs, smallest key first
class _Heap { constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(key, val) { const K = this.k, V = this.v; let i = K.length; K.push(key); V.push(val); while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= key) break; K[i] = K[p]; V[i] = V[p]; i = p; } K[i] = key; V[i] = val; }
  pop() { const K = this.k, V = this.v, top = V[0], lk = K.pop(), lv = V.pop(), n = K.length; if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && K[c + 1] < K[c]) c++; if (K[c] >= lk) break; K[i] = K[c]; V[i] = V[c]; i = c; } K[i] = lk; V[i] = lv; } return top; }
}

// one country's plan (the facade Settle below answers for all of them)
const SettleProto = {
  ready: false, list: [], owners: [], farms: [], blocks: [], seeds: [], builds: [], ms: 0,
  *planGen() {
    const K = this.K, home = K.home, t0 = performance.now(), T = K.land.lf, W = K.ways, ss = smoothstep, prof = [['start', t0]]; if (!T) return;
    const { C, X0, Z0, NI, NJ, H, SL, TPI, TPL, WET, SUN } = T, n = NI * NJ, cx = i => X0 + i * C, cz = j => Z0 + j * C;
    const cellOf = (x, z) => { const i = Math.round((x - X0) / C), j = Math.round((z - Z0) / C); return i < 0 || j < 0 || i >= NI || j >= NJ ? -1 : j * NI + i; };
    /* ---- what each 50 m cell of the country is good for ---- */
    const EX = new Uint8Array(n), AR = new Float32Array(n), PA = new Float32Array(n), AR0 = home ? AR : new Float32Array(n); // (AR0: the land as it lies, before the custom of the country is counted) // EX 1: no one lives or farms here (sea, mountains, the city's own ground), 2: kept as it is (a landmark's or a town's ground)
    for (let j = 0; j < NJ; j++) { if (!home && World.due()) yield; for (let i = 0; i < NI; i++) {
      const k = j * NI + i, x = cx(i), z = cz(j), h = H[k];
      if (h < SEA + 2.5 || x < K.x0 || x > K.x1 || z < K.z0 || z > K.z1 || Math.max(Math.abs(x), Math.abs(z)) < TG.R + 30 || coastZ(x) - z < 60 || (home ? rimDist(x, z) : rimEval(K.i, K.j, x, z) - 350) < (home ? 1000 : 650)) { EX[k] = 1; continue; } // (beyond home the farms climb nearer the border ranges)
      if (townCore(x, z) > 0 || siteWild(x, z) > 0.05) { EX[k] = 2; continue; }
      const TL = wildTreeLine(x, z), sl = SL[k], expo = clamp(0.62 * ss(4, 30, TPI[k]) + 0.5 * ss(10, 90, TPL[k]), 0, 1), wet = WET[k];
      AR[k] = (1 - ss(0.06, 0.16, sl)) * (1 - ss(0.42, 0.8, expo)) * (1 - ss(0.5, 0.85, wet)) * (1 - ss(TL - 110, TL - 45, h)); // the plough: gentle, sheltered, drained, low
      PA[k] = (1 - ss(0.15, 0.3, sl)) * (1 - ss(0.6, 0.95, expo)) * (1 - ss(0.72, 0.95, wet)) * (1 - ss(TL - 50, TL - 5, h));     // the grazing: the slopes beyond
      if (!home) { AR0[k] = AR[k]; const rw = regionW(x, z); if (rw) { AR[k] *= regionMix(rw, RP.plough); PA[k] = Math.min(1, PA[k] * regionMix(rw, RP.graze)); if (rw[RG.fen] > 0.8 && mereAt(x, z) > 0.05) { EX[k] = 1; AR[k] = PA[k] = 0; } } } // the kind of country: sheepwalk on the chalk, little plough on the moor, none in a mere
    } }
    // how far each cell lies from running water (any stream), and which cells a river too wide to wade runs through
    const SD = new Float32Array(n).fill(1e4), WR = new Uint8Array(n);
    for (const R of K.land.rivers) for (let q = 0; q < R.P.length; q += 3) { const k = cellOf(R.P[q][0], R.P[q][1]); if (k < 0) continue; SD[k] = 0; if (R.w[q] >= 4.5) WR[k] = 1; }
    _chamfer(SD, NI, NJ, C);
    // the good land round each place: the mean of the plough's ground within some 400 m (a village must feed itself)
    const IW = NI + 1, I = new Float64Array(IW * (NJ + 1));
    for (let j = 0; j < NJ; j++) { let row = 0; for (let i = 0; i < NI; i++) { row += AR[j * NI + i]; I[(j + 1) * IW + i + 1] = I[j * IW + i + 1] + row; } }
    const meanAR = (i, j, r) => { const i0 = Math.max(0, i - r), i1 = Math.min(NI - 1, i + r), j0 = Math.max(0, j - r), j1 = Math.min(NJ - 1, j + r); return (I[(j1 + 1) * IW + i1 + 1] - I[j0 * IW + i1 + 1] - I[(j1 + 1) * IW + i0] + I[j0 * IW + i0]) / ((i1 - i0 + 1) * (j1 - j0 + 1)); };
    /* ---- where the ways meet and cross the water ---- */
    const ways = W.tracks.filter(t => !t.lane), junc = [], cross = [];
    for (const t of ways) if (t.joined) junc.push(t[t.length - 1]);
    for (const b of W.bridges) cross.push([b.x, b.z]);
    for (const t of ways) for (let q = 0; q < t.length; q += 4) { const [x, z] = t[q], rv = riverNear(x, z, 12); if (rv && rv.d < rv.w / 2 + 3 && !cross.some(p => Math.hypot(p[0] - x, p[1] - z) < 150)) cross.push([x, z]); } // the fords
    this.houseHash = new SHash(32); this.builds = []; const wayHash = new SHash(64);
    const addWay = (t, ti) => { for (let q = 1; q < t.length; q++) { const [ax, az] = t[q - 1], [bx, bz] = t[q]; wayHash.add([ax, az, bx, bz, ti, q], [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]); } };
    W.tracks.forEach(addWay);
    const wayNear = (x, z, r, skip = -1) => { let best = null, bd = r; for (const s of wayHash.query(x - r, z - r, x + r, z + r)) { if (s[4] === skip) continue; const q = segDist(x, z, s[0], s[1], s[2], s[3]); if (q.d < bd) { bd = q.d; best = { d: q.d, x: q.x, z: q.z, ang: Math.atan2(s[2] - s[0], s[3] - s[1]), ti: s[4] }; } } return best; };
    const nearest = (L, x, z) => { let d = 1e9; for (const p of L) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) d = e; } return d; };
    const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
    const cityOut = (x, z) => Math.max(Math.abs(x), Math.abs(z)) - TG.R, townOut = (x, z) => { let d = 1e9; for (const Tn of TOWNS) d = Math.min(d, Tn.rectOut(x, z) - Tn.cfg.moat.off - Tn.cfg.moat.w); return d; };
    prof.push(['cand', performance.now()]); if (!home) yield;
    /* ---- the places worth settling, best first ---- */
    const cand = [];
    for (let j = 2; j < NJ - 2; j++) { if (!home && World.due()) yield; for (let i = 2; i < NI - 2; i++) {
      const k = j * NI + i; if (EX[k] || AR0[k] < 0.5 || SL[k] > 0.09 || WET[k] > 0.5) continue;
      const x = cx(i), z = cz(j), td = W.trackD(x, z); if (cityOut(x, z) < 1150 || townOut(x, z) < 1150) continue;
      const floor = ss(-3, -14, TPI[k]) * (1 - ss(0.06, 0.16, SL[k])), expo = clamp(0.62 * ss(4, 30, TPI[k]) + 0.5 * ss(10, 90, TPL[k]), 0, 1), sd = SD[k];
      const s = 1.5 * meanAR(i, j, 8) + 0.4 * AR[k]
        + 0.45 * (1 - ss(120, 700, sd)) - 0.5 * (1 - ss(30, 80, sd))       // water near, but not on the bank
        + 0.55 * (1 - ss(30, 320, td))                                       // on a way
        + 0.45 * (1 - ss(80, 500, nearest(junc, x, z))) + 0.35 * (1 - ss(80, 450, nearest(cross, x, z))) // where ways meet, or cross the water
        + 0.3 * floor - 0.4 * expo + 0.12 * SUN[k] + 0.3 * _h2(i, j, 7300 + WSEED); // the valley floor or its edge, out of the wind, in the sun
      cand.push({ k, x, z, s, td });
    } }
    cand.sort((a, b) => b.s - a.s);
    prof.push(['sort', performance.now()]);
    const list = [], used = new Set(), rng = new RNG(7301 + WSEED * 131 + (home ? 0 : Math.floor(_h2(K.i, K.j, 7302) * 1e6)));
    const flatAt = (x, z, r, lim) => { let lo = 1e9, hi = -1e9; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const v = terrainRaw(x + a * r, z + b * r); lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo < lim && lo > SEA + 2.5; };
    const okSpot = (x, z) => !siteZone(x, z, 250) && townCore(x, z) === 0 && !riverNear(x, z, 40) && flatAt(x, z, 10, 9) && !W.bridges.some(b => Math.hypot(b.x - x, b.z - z) < b.half + 40);
    // the nearest point of a way (not a lane) to a place
    const wayPt = (x, z, r) => { const w = wayNear(x, z, r); if (!w) return null; const s2 = wayHash.query(w.x - 1, w.z - 1, w.x + 1, w.z + 1).find(s => s[4] === w.ti); const t = W.tracks[w.ti]; return t.lane ? null : { ti: ways.indexOf(t), q: s2 ? s2[5] : 1, d: w.d }; };
    const tiOf = t => W.tracks.indexOf(t);
    const close = !home || HOME_HALF, parts = []; // (the parts of the names given, where the places stand close)
    const place = (c, kind) => {
      // (the custom of the country: villages or scattered hamlets, close set or far apart)
      if (!home) { const rw = regionW(c.x, c.z); if (rw && _h2(Math.round(c.x / 50), Math.round(c.z / 50), 7303 + WSEED) >= regionMix(rw, kind === 'village' ? RP.village : RP.hamlet)) return; }
      const sk = home ? SETTLE_K.home : SETTLE_K.beyond * regionP(c.x, c.z, kind === 'village' ? RP.vgap : RP.hgap), far = 1900 * (home ? SETTLE_K.homeVillage : sk); if (list.some(o => Math.hypot(o.x - c.x, o.z - c.z) < (o.kind === 'village' && kind === 'village' ? far : 1100 * sk))) return;
      let x = c.x, z = c.z, ti = -1, q = -1;
      const wp = wayPt(x, z, kind === 'village' ? 230 : 110);
      if (wp) { // on the way: the houses line it
        const t = ways[wp.ti]; let ok = false;
        for (const dq of [0, 8, -8, 16, -16, 26, -26, 40, -40]) { const qq = wp.q + dq; if (qq < 12 || qq > t.length - 12) continue; const [px, pz] = t[qq]; if (okSpot(px, pz)) { x = px; z = pz; ti = tiOf(t); q = qq; ok = true; break; } }
        if (!ok) return;
      } else if (!okSpot(x, z)) return;
      if (list.some(o => Math.hypot(o.x - x, o.z - z) < (o.kind === 'village' && kind === 'village' ? far : 1050 * sk)) || cityOut(x, z) < 1150 || townOut(x, z) < 1150) return;
      const name = (() => { const NM = close ? SETTLE_NAMES_CLOSE : SETTLE_NAMES; for (let t = 0; t < (close ? 45 : 30); t++) { const a = rng.pick(NM[0]), b = rng.pick(NM[1]), nm = a + b; if (used.has(nm)) continue;
          // (where they stand close: no Millley, Holhollow or Sedgeey; a first part once in the country if it can be, else not twice within some 4 km; no ending more than three times)
          if (close && t < 36 && (/(.)\1\1/i.test(nm) || b.startsWith(a.toLowerCase()) || /[aeiouy]$/i.test(a) && /^[aeiouy]/.test(b) || parts.filter(e => e[1] === b).length >= 3 || parts.some(e => e[0] === a && (t < 18 || Math.hypot(e[2] - x, e[3] - z) < 4000)))) continue;
          used.add(nm); if (close) parts.push([a, b, x, z]); return nm; } return 'Newton'; })();
      list.push({ kind, x, z, ti, q, name, id: (kind === 'village' ? 'v' : 'h') + Math.round(x) + '_' + Math.round(z), score: c.s });
    };
    { let nc = 0; for (const c of cand) { if (!home && World.due()) yield; if (cityOut(c.x, c.z) > 1700 && townOut(c.x, c.z) > 1600) place(c, 'village'); } }
    const sMin = cand.length ? cand[Math.floor(cand.length * 0.6)].s : 0;
    { let nc = 0; for (const c of cand) { if (!home && World.due()) yield; if (c.s > sMin) place(c, 'hamlet'); } }
    prof.push(['use', performance.now()]); if (!home) yield;
    /* ---- the houses of each place: along its way, a green with a well; a village has its chapel ---- */
    prof.push(['places', performance.now()]);
    /* ---- the lanes: on the 50 m grid, easy grades, round the wide rivers, joining the first way they meet ---- */
    const WAY = new Uint8Array(n); const markWay = t => { for (let q = 0; q < t.length; q += 4) { const k = cellOf(t[q][0], t[q][1]); if (k >= 0) WAY[k] = 1; } };
    W.tracks.forEach(markWay);
    const lanes = [], HC = new Set(), RT = { n: 0, dist: new Float64Array(n), prev: new Int32Array(n), seen: new Int32Array(n) };
    // where a lane meets the way: the nearest point it can reach without passing through a house
    const clearLine = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), hs = this.houseHash.query(Math.min(ax, bx) - 12, Math.min(az, bz) - 12, Math.max(ax, bx) + 12, Math.max(az, bz) + 12).map(h => h.o).concat(this.builds.map(b => b.o));
      for (let t = 0; t <= L; t += 3) { const x = lerp(ax, bx, t / (L || 1)), z = lerp(az, bz, t / (L || 1)); if (hs.some(o => circleObb(x, z, 5, o))) return false; } return true; };
    const joinPt = (px, pz, ex, ez) => { const c = []; for (const s of wayHash.query(ex - 150, ez - 150, ex + 150, ez + 150)) for (const f of [0, 0.5, 1]) { const x = lerp(s[0], s[2], f), z = lerp(s[1], s[3], f); c.push([Math.hypot(x - ex, z - ez), x, z]); }
      const q0 = wayNear(ex, ez, 150); if (q0) c.push([q0.d, q0.x, q0.z]); c.sort((a, b) => a[0] - b[0]);
      for (const [, x, z] of c) { if (wetAt(x, z)) continue; if (clearLine(px, pz, x, z)) return [x, z]; } return null; };
    // a lane does not join a way where it is out over a river too wide to wade, on its bridge: it would wade in to reach it (today's home country keeps its plan)
    const dryJoin = !home || HOME_HALF, wetAt = (x, z) => dryJoin && (rv => !!rv && rv.w >= 4.5 && rv.d < rv.w / 2 + 4)(riverNear(x, z, 30));
    const route = (from, to, seed, BX = 16) => {
      const s = cellOf(from[0], from[1]), g = to ? cellOf(to[0], to[1]) : -1; if (s < 0) return null;
      const si = s % NI, sj = (s - si) / NI, gi = g >= 0 ? g % NI : 0, gj = g >= 0 ? (g - gi) / NI : 0, B = BX; // a box round the two ends
      const i0 = Math.max(0, Math.min(si, g >= 0 ? gi : si) - B), i1 = Math.min(NI - 1, Math.max(si, g >= 0 ? gi : si) + B), j0 = Math.max(0, Math.min(sj, g >= 0 ? gj : sj) - B), j1 = Math.min(NJ - 1, Math.max(sj, g >= 0 ? gj : sj) + B);
      const stamp = ++RT.n, dist = RT.dist, prev = RT.prev, seen = RT.seen, h2 = new _Heap(); seen[s] = stamp; dist[s] = 0; prev[s] = -1; h2.push(0, s); let end = -1, it = 0;
      while (h2.size && it++ < 60000) { const k = h2.pop(), d = dist[k], i = k % NI, j = (k - i) / NI;
        if (k === g || (WAY[k] && !(dryJoin && WR[k]) && Math.hypot(i - si, j - sj) > 1.6)) { end = k; break; } // (and not where the way is on its bridge)
        for (let e = 0; e < 8; e++) { const a = i + DI[e], b = j + DJ[e]; if (a < i0 || b < j0 || a > i1 || b > j1) continue; const q = b * NI + a; if (H[q] < SEA + 0.5 || EX[q] === 2) continue;
          const len = e < 4 ? C : C * 1.4142, gr = Math.abs(H[q] - H[k]) / len, c = len * (1 + (gr / 0.08) ** 2 + (WR[q] ? 25 : 0) + (SD[q] < 30 ? 0.6 : 0) + (EX[q] ? 4 : 0) + (HC.has(q) ? 6 : 0) + 0.3 * _h2(a, b, seed)) - (WAY[q] ? len * 0.3 : 0);
          const nd = d + c; if (seen[q] !== stamp || nd < dist[q]) { seen[q] = stamp; dist[q] = nd; prev[q] = k; h2.push(nd + (g >= 0 ? Math.hypot(a - gi, b - gj) * C * 0.95 : 0), q); } } }
      if (end < 0) return null;
      const cells = []; for (let k = end; k >= 0; k = prev[k]) cells.push(k); cells.reverse();
      const pts = [from.slice(), ...cells.slice(1, -1).map(k => { const i = k % NI; return [cx(i), cz((k - i) / NI)]; })];
      const [ex, ez] = (() => { const k = cells[cells.length - 1], i = k % NI; return [cx(i), cz((k - i) / NI)]; })();
      if (end === g && !wetAt(to[0], to[1])) pts.push(to.slice()); else { const p = pts[pts.length - 1], j = joinPt(p[0], p[1], ex, ez); pts.push(j || [ex, ez]); }
      return pts;
    };
    const addLane = (pts, spur) => {
      let out = spur ? resampleEven(pts, 3) : resampleEven(smoothPath(simplifyPath(pts, 6), 3), 3); if (out.length < 3) return null;
      if (!spur) { const L = out.length, sd = _h2(out.length, Math.round(out[0][0]), 7320 + WSEED) * 100;
        out = out.map((p, q) => { const a = out[Math.max(0, q - 2)], b = out[Math.min(L - 1, q + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = Math.min(1, q * 3 / 30, (L - 1 - q) * 3 / 30), off = 4 * k * fbm(q * 3 / 90 + sd, 2.2, 2, 384); return [p[0] - (b[1] - a[1]) / l * off, p[1] + (b[0] - a[0]) / l * off]; }); }
      out.lane = true; out.joined = true; if (spur) out.spur = true; lanes.push(out); markWay(out); addWay(out, W.tracks.length + lanes.length - 1); return out;
    };
    // a place off the way gets its lane first: its houses stand along it
    // (the nearest first, so a lane from further off can join one laid before it: the lanes grow out from the tracks into the country)
    { const todo = list.filter(S => S.ti < 0);
      for (const S of todo) { S.w = null; for (const r of [600, 1500, 4000]) { const w = wayNear(S.x, S.z, r); if (w) { S.w = w; break; } } }
      while (todo.length) { if (!home) yield; let bi = -1, bd = 1e9; todo.forEach((S, q) => { if (S.w && S.w.d < bd) { bd = S.w.d; bi = q; } }); if (bi < 0) { for (const S of todo) S.dead = true; break; }
        const S = todo.splice(bi, 1)[0], bw = S.w; delete S.w;
        const r = route([S.x, S.z], [bw.x, bw.z], 7330 + list.indexOf(S), Math.ceil(bd / C) + 10), L = r && addLane(r);
        if (L) { S.ti = W.tracks.length + lanes.indexOf(L); S.own = L; { const want = Math.min(L.length - 3, 2 + Math.round((S.kind === 'village' ? 5 : 3.5) * 7)); S.q = 2; for (let d = 0; d < L.length; d++) { const q = want + (d % 2 ? -1 : 1) * Math.ceil(d / 2); if (q < 2 || q > L.length - 3) continue; if (!riverNear(L[q][0], L[q][1], 30) && !(dryJoin && terrainRaw(L[q][0], L[q][1]) < SEA + 2.5)) { S.q = q; break; } } } // (its middle on dry ground, and not down on the flats of a river's mouth)
          for (const o of todo) for (let q = 0; q < L.length; q += 3) { const d = Math.hypot(L[q][0] - o.x, L[q][1] - o.z); if (d < (o.w ? o.w.d : 1e9) && wetAt(L[q][0], L[q][1])) continue; if (!o.w || d < o.w.d) o.w = { d, x: L[q][0], z: L[q][1] }; } } else S.dead = true; } // (a lane laid is a way the others may join)
      for (let q = list.length - 1; q >= 0; q--) if (list[q].dead) list.splice(q, 1); }
    prof.push(['placeLanes', performance.now()]); if (!home) yield;
    /* ---- each place's territory: the land nearer to it than to any other, in walking effort ---- */
    const owners = [...list]; for (const o of list) o.spread = home ? SETTLE_REACH.home : SETTLE_REACH.beyond * regionP(o.x, o.z, RP.spread);
    if (home) { owners.push({ kind: 'city', x: 0, z: 0 }); for (const Tn of TOWNS) owners.push({ kind: 'town', x: Tn.x, z: Tn.z, town: Tn }); }
    const D = new Float32Array(n).fill(Infinity), OWN = new Int16Array(n).fill(-1), hp = new _Heap();
    const src = (k, o) => { if (k < 0 || H[k] < SEA) return; D[k] = 0; OWN[k] = o; hp.push(0, k); };
    owners.forEach((o, oi) => {
      if (o.kind === 'city') { for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const d = Math.max(Math.abs(cx(i)), Math.abs(cz(j))) - TG.R; if (d >= 0 && d < 60) src(j * NI + i, oi); } }
      else if (o.kind === 'town') { const Tn = o.town, b = Tn.cfg.moat.off + Tn.cfg.moat.w + 40; for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) { const x = cx(i), z = cz(j); if (Math.abs(x - Tn.x) > 3000 || Math.abs(z - Tn.z) > 3000) continue; const d = Tn.rectOut(x, z) - b; if (d >= 0 && d < 60) src(j * NI + i, oi); } }
      else src(cellOf(o.x, o.z), oi);
    });
    const stepCost = (k, q, len) => { const g = Math.abs(H[q] - H[k]) / len; return len * (1 + (g / 0.1) ** 2 + (EX[q] === 1 ? 3 : 0) + (WR[q] ? 5 : 0)); };
    let nt = 0; while (hp.size) { if (!home && World.due()) yield; const k = hp.pop(), d = D[k]; if (d > 3600) continue; const i = k % NI, j = (k - i) / NI;
      for (let e = 0; e < 8; e++) { const a = i + DI[e], b = j + DJ[e]; if (a < 0 || b < 0 || a >= NI || b >= NJ) continue; const q = b * NI + a; if (H[q] < SEA) continue;
        const nd = d + stepCost(k, q, e < 4 ? C : C * 1.4142); if (nd < D[q]) { D[q] = nd; OWN[q] = OWN[k]; hp.push(nd, q); } } }
    prof.push(['terr', performance.now()]); if (!home) yield;
    /* ---- what the land is used for: 2 ploughed, 1 grazed, 0 left wild ---- */
    let USE = new Uint8Array(n);
    for (let j = 0; j < NJ; j++) for (let i = 0; i < NI; i++) {
      const k = j * NI + i; if (EX[k] || OWN[k] < 0) continue; const o = owners[OWN[k]], [Rf, Rp] = SETTLE_R[o.kind], x = cx(i), z = cz(j), sp = o.spread || 1;
      const nz = 0.22 * fbm(x / 450, z / 450, 2, 7310 + WSEED), d1 = D[k] / (Rf * sp) + nz, d2 = D[k] / (Rp * sp) + nz;
      if (d1 < 1 && AR[k] > 0.3 + 0.5 * ss(0.5, 1, d1)) USE[k] = 2; else if (d2 < 1 && PA[k] > 0.3 + 0.45 * ss(0.55, 1, d2)) USE[k] = 1;
    }
    { const U2 = USE.slice(); for (let j = 1; j < NJ - 1; j++) for (let i = 1; i < NI - 1; i++) { const k = j * NI + i; let f = 0, a = 0; for (let e = 0; e < 8; e++) { const u = USE[k + DJ[e] * NI + DI[e]]; if (u) { f++; if (u === 2) a++; } }
      if (USE[k] && f < 2) U2[k] = 0; else if (!USE[k] && !EX[k] && OWN[k] >= 0 && f >= 6) U2[k] = a >= 4 ? 2 : 1; } USE = U2; } // no lone patches, no holes
    const UF = new Float32Array(n); for (let k = 0; k < n; k++) UF[k] = USE[k] === 2 ? 1 : USE[k] === 1 ? 0.62 : 0;
    Object.assign(this, { C, X0, Z0, NI, NJ, USE, UF, OWN, D, owners, list });
    const trackPts = ti => ti < W.tracks.length ? W.tracks[ti] : lanes[ti - W.tracks.length];
    for (const S of list) {
      if (!home) yield;
      const t = S.own || trackPts(S.ti); if (!t) continue; if (S.own) { S.x = t[S.q][0]; S.z = t[S.q][1]; }
      const r = new RNG(Math.floor(_h2(Math.round(S.x), Math.round(S.z), 7340 + WSEED) * 2147483647)), vil = S.kind === 'village', nH = vil ? r.int(9, 13) : r.int(3, 5), pitch = vil ? 5.5 : 7;
      const frame = q => { const a = t[Math.max(0, q - 1)], b = t[Math.min(t.length - 1, q + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      const [ux, uz] = frame(S.q), gs = r.chance(0.5) ? 1 : -1; // the green lies to one side of the way
      S.houses = []; S.green = vil ? [S.x - uz * gs * 30, S.z + ux * gs * 30, 15] : null; S.well = vil ? [S.green[0], S.green[1]] : [S.x - uz * 7, S.z + ux * 7];
      const okHouse = o => !riverNear(o.x, o.z, 22) && terrainRaw(o.x, o.z) > SEA + 2 && !wayNear(o.x, o.z, 9, S.ti) && !siteZone(o.x, o.z, 20) && townCore(o.x, o.z) === 0 && !S.houses.some(h => obbOverlap(h.o, o, 1.5)) && !(S.green && circleObb(S.green[0], S.green[1], S.green[2], o));
      for (let m = 0; m < nH; m++) {
        const qq = clamp(S.q + Math.round((m - (nH - 1) / 2) * pitch + r.range(-1, 1)), 1, t.length - 2), sd = m % 2 ? 1 : -1, [px, pz] = t[qq], [fx, fz] = frame(qq), nx = -fz * sd, nz = fx * sd, off = r.range(11, 15);
        const hx = px + nx * off, hz = pz + nz * off, ang = Math.atan2(-nx, -nz), o = mkObb(hx, hz, ang, 6, 5), h = { x: hx, z: hz, ang, seed: r.int(1, 1e9), o };
        if (okHouse(o)) S.houses.push(h);
      }
      if (vil) { // round the green: a few more houses facing it, and the chapel at its far side
        const [gx, gz, gr] = S.green, nx = -uz * gs, nz = ux * gs; // (out from the way, across the green)
        const ch = { kind: 'chapel', x: gx + nx * (gr + 9), z: gz + nz * (gr + 9), ang: Math.atan2(-nx, -nz), seed: r.int(1, 1e9) }; ch.o = mkObb(ch.x, ch.z, ch.ang, 8.5, 6);
        if (okHouse(ch.o) && flatAt(ch.x, ch.z, 4, 3.5)) { this.builds.push(ch); S.chapel = ch; }
        for (const a of [-1.15, 1.15, -0.55, 0.55]) { const ca = Math.cos(a), sa = Math.sin(a), dx = nx * ca - nz * sa, dz = nx * sa + nz * ca, hx = gx + dx * (gr + 10), hz = gz + dz * (gr + 10), ang = Math.atan2(-dx, -dz), o = mkObb(hx, hz, ang, 6, 5);
          if (!(S.chapel && obbOverlap(o, S.chapel.o, 2)) && okHouse(o)) S.houses.push({ x: hx, z: hz, ang, seed: r.int(1, 1e9), o }); }
      }
      for (const h of S.houses) { this.houseHash.add(h, obbAabb(h.o)); HC.add(cellOf(h.x, h.z)); } if (S.chapel) HC.add(cellOf(S.chapel.x, S.chapel.z));
    }
    prof.push(['houses', performance.now()]); if (!home) yield;
    /* ---- the farmsteads: within each territory, on good dry ground, a few hundred metres apart; each joined by a lane ---- */
    const farms = [], cap = { village: 8, hamlet: 3, city: 40, town: 24 }, cnt = new Map(), farmHash = new SHash(200);
    const farmOk = (x, z, oi) => {
      if (farmHash.query(x - 280, z - 280, x + 280, z + 280).some(f => Math.hypot(f.x - x, f.z - z) < 270)) return false;
      if (list.some(S => Math.hypot(S.x - x, S.z - z) < (owners.indexOf(S) === oi ? (S.kind === 'village' ? 190 : 150) : 200))) return false;
      if (cityOut(x, z) < 60 || townCore(x, z) > 0 || siteWild(x, z) > 0 || siteZone(x, z, 60) || W.handFD(x, z) < 45 || W.trackD(x, z) < 26 || riverNear(x, z, 45)) return false;
      if (W.handHash.query(x - 30, z - 30, x + 30, z + 30).some(o => circleObb(x, z, 26, o)) || this.houseHash.query(x - 40, z - 40, x + 40, z + 40).length) return false;
      return flatAt(x, z, 7, 6);
    };
    for (const f of W.endFarms) { const k = cellOf(f.x, f.z), F = { x: f.x, z: f.z, ang: f.ang, end: true, owner: k >= 0 ? OWN[k] : -1 }; farms.push(F); farmHash.add(F, [f.x, f.z, f.x, f.z]); }
    // (the sites in the order of the grid. A rule to try those beside a way first never ran, and was taken out on 2026-12-18: measured, it set
    // more farms beside the ways but left a tenth fewer in all, as each keeps the others 270 m off)
    { for (let k = 0; k < n; k++) { if (!USE[k] || OWN[k] < 0) continue;
        if (!home && World.due()) yield;
        const oi = OWN[k], o = owners[oi]; if (o.fcap === undefined) o.fcap = home ? cap[o.kind] : Math.round(cap[o.kind] * regionP(o.x, o.z, RP.farms));
        if ((cnt.get(oi) || 0) >= o.fcap || (AR[k] < 0.45 && PA[k] < 0.6)) continue;
        const i = k % NI, j = (k - i) / NI; let x = cx(i) + (_h2(i, j, 7351) - 0.5) * C * 0.8, z = cz(j) + (_h2(i, j, 7352) - 0.5) * C * 0.8;
        const ci = W.ci(x), cj = W.ci(z), x0 = -TG.R + ci * WC, z0 = -TG.R + cj * WC; x = clamp(x, x0 + 34, x0 + WC - 34); z = clamp(z, z0 + 34, z0 + WC - 34); // well inside one chunk, which builds it
        if (!farmOk(x, z, oi)) continue;
        const F = { x, z, owner: oi, d: D[k] }; farms.push(F); farmHash.add(F, [x, z, x, z]); cnt.set(oi, (cnt.get(oi) || 0) + 1);
      } }
    prof.push(['farms', performance.now()]);
    // their lanes, nearest the village first, so the later ones join them
    let nl = 0; for (const F of farms.filter(F => !F.end).sort((a, b) => a.d - b.d)) {
      if (!home && World.due()) yield;
      const o = owners[F.owner], w = wayNear(F.x, F.z, 170), hpt = o && (o.kind === 'village' || o.kind === 'hamlet') ? [o.x, o.z] : null;
      let tx, tz; if (w) { tx = w.x; tz = w.z; } else if (hpt) { tx = hpt[0]; tz = hpt[1]; } else { const w2 = wayNear(F.x, F.z, 1500); if (!w2) { tx = F.x; tz = F.z + 1; } else { tx = w2.x; tz = w2.z; } }
      const dl = Math.hypot(tx - F.x, tz - F.z) || 1; F.ang = Math.atan2(-(tx - F.x) / dl, -(tz - F.z) / dl) + Math.PI; // its front to the way
      const FX = makeXf(F.x, F.z, F.ang), gate = xfP(FX, 0, 12);
      if (w) { const j = joinPt(gate[0], gate[1], gate[0], gate[1]); F.lane = j && Math.hypot(j[0] - gate[0], j[1] - gate[1]) < 200 ? addLane([gate, j], true) : null; }
      else { const r = route(gate, hpt, 7360 + farms.indexOf(F)); F.lane = r ? addLane(r) : null; }
    }
    prof.push(['farmLanes', performance.now()]);
    const kept = farms.filter(F => F.end || F.lane); this.farmHash = new SHash(200);
    for (const F of kept) { F.o = mkObb(F.x, F.z, F.ang, 16, 15); this.farmHash.add(F, [F.x, F.z, F.x, F.z]); }
    this.farms = kept; this.lanes = lanes; if (!home) yield;
    yield* W.addLanesGen(lanes);
    prof.push(['addLanes', performance.now()]); if (!home) yield;
    /* ---- the field systems: seeds of furlong lattices over the farmland, each turned to a lane, the contour or the city's fields ---- */
    const seeds = [], seedHash = new SHash(300); let sid = 0;
    { const order = []; for (let k = 0; k < n; k++) if (USE[k]) order.push([_h2(k % NI, Math.floor(k / NI), 7370 + WSEED), k]); order.sort((a, b) => a[0] - b[0]);
      let ns = 0; for (const [, k] of order) { if (!home && World.due()) yield; const i = k % NI, j = (k - i) / NI, x = cx(i) + (_h2(i, j, 7371) - 0.5) * C, z = cz(j) + (_h2(i, j, 7372) - 0.5) * C;
        if (seedHash.query(x - 300, z - 300, x + 300, z + 300).some(s => Math.hypot(s.x - x, s.z - z) < 290)) continue;
        const fd = W.handFD(x, z), ha = fd < 340 ? W.handAng(x, z) : NaN; let ang;
        if (ha === ha) ang = ha + (_h2(i, j, 7373) - 0.5) * 0.08;
        else { const w = wayNear(x, z, 150), a = Math.max(0, i - 2), b = Math.min(NI - 1, i + 2), c2 = Math.max(0, j - 2), d2 = Math.min(NJ - 1, j + 2), gx = (H[j * NI + b] - H[j * NI + a]) / ((b - a) * C), gz = (H[d2 * NI + i] - H[c2 * NI + i]) / ((d2 - c2) * C);
          if (w && _h2(i, j, 7374) < 0.75) ang = w.ang + (_h2(i, j, 7375) < 0.6 ? Math.PI / 2 : 0); // the strips run off the lane, or along it
          else if (Math.hypot(gx, gz) > 0.03) ang = Math.atan2(gz, -gx);                          // along the contour
          else ang = 1.6 * fbm(x / 1400, z / 1400, 1, 368); }
        const S = { id: sid++, x, z, ang, owner: OWN[k], grow: smoothstep(120, 900, fd), fs: home ? 1 : regionP(x, z, RP.field), openF: home ? 0.45 : regionP(x, z, RP.openF) }; seeds.push(S); seedHash.add(S, [x, z, x, z]); } }
    this.seeds = seeds; this.seedHash = seedHash;
    prof.push(['seeds', performance.now()]);
    // the lattice: columns of blocks (each a few strips wide) side by side, the blocks of a column end to end, the columns staggered
    const blocks = [], blockHash = new SHash(64), RS = 440;
    for (const S of seeds) {
      if (!home && World.due()) yield;
      const ca = Math.cos(S.ang), sa = Math.sin(S.ang); let u = -RS - _h2(S.id, 0, 7380) * 30, col = 0;
      while (u < RS) {
        const nS = 3 + Math.floor(_h2(S.id, col, 7381) * 5), pw = (14 + 8 * _h2(S.id, col, 7382)) * S.fs, wc = nS * (pw + 2.4), uc = u + (wc - 2.4) / 2;
        let v = -RS - _h2(S.id, col, 7383) * 80, row = 0;
        while (v < RS) {
          const pl = (48 + 34 * _h2(S.id * 131 + col, row, 7384)) * S.fs, vc = v + pl / 2, x = S.x + uc * ca + vc * sa, z = S.z - uc * sa + vc * ca; v += pl + 2.4; row++;
          if (this.seedAt(x, z) !== S) continue;
          const o = mkObb(x, z, S.ang, (wc - 2.4) / 2, pl / 2); let good = this.ufAt(x, z) > 0.3 ? 1 : 0; for (const [px, pz] of obbCorners(o)) if (this.ufAt(px, pz) > 0.3) good++; if (good < 3) continue;
          const k = cellOf(x, z); if (k < 0 || OWN[k] < 0) continue; const past = USE[k] !== 2, ow = owners[OWN[k]], Rp = SETTLE_R[ow.kind][1] * (ow.spread || 1);
          if (past && _h2(S.id * 977 + col, row, 7385) < 0.55 * ss(0.72, 1.02, D[k] / Rp + 0.22 * fbm(x / 450, z / 450, 2, 7310 + WSEED))) continue; // the pasture thins out at the edge of the territory
          let nn = nS, pw2 = pw; if (past) { nn = Math.max(1, Math.round(wc / ((32 + 12 * _h2(S.id, col, 7386)) * S.fs))); pw2 = wc / nn - 2.4; } // hedged pasture: fewer, wider closes
          Object.assign(o, { id: blocks.length, st: this, n: nn, pw: pw2, past, seed: S, owner: OWN[k], grow: S.grow, open: !past && S.grow > 0.35 && _h2(S.id, col * 31 + row, 7387) < S.openF, wall: past && H[k] > 70 });
          // what bounds the fields is the custom of the country: hedges, dry-stone walls, or nothing that stands (the fen's ditches, the open downland)
          { const rw = home ? null : regionW(x, z); if (rw) { const bk = RG_BOUND[regionPick(x, z, _h2(S.id * 53 + col, row, 7388))]; o.wall = bk === 'wall'; o.nob = bk === 'none'; o.rk = regionKind(x, z); } }
          blocks.push(o); blockHash.add(o, obbAabb(o));
        }
        u += wc; col++;
      }
    }
    this.blocks = blocks; this.blockHash = blockHash; this.stripCache = new Map();
    prof.push(['blocks', performance.now()]);
    // how farmed each place is, from the blocks themselves (25 m), with the commons round each village
    if (!home) yield;
    { const C2 = 25, X1 = K.x0 - 400, Z1 = K.z0 - 400, N2 = Math.ceil((K.x1 - K.x0 + 800) / C2) + 1, M2 = Math.ceil((K.z1 - K.z0 + 800) / C2) + 1, CU = new Float32Array(N2 * M2);
      let nb = 0; for (const o of blocks) { if (!home && World.due()) yield; const [a0, b0, a1, b1] = obbAabb(o), v = o.past ? 0.72 : 0.92;
        for (let j = Math.max(0, Math.floor((b0 - 32 - Z1) / C2)); j <= Math.min(M2 - 1, Math.ceil((b1 + 32 - Z1) / C2)); j++) for (let i = Math.max(0, Math.floor((a0 - 32 - X1) / C2)); i <= Math.min(N2 - 1, Math.ceil((a1 + 32 - X1) / C2)); i++) {
          const d = padDist({ o }, X1 + i * C2, Z1 + j * C2), c = v * (1 - ss(4, 30, d)); if (c > CU[j * N2 + i]) CU[j * N2 + i] = c; } }
      for (const S of list) { const R = S.kind === 'village' ? 260 : 150; for (let j = Math.max(0, Math.floor((S.z - R - Z1) / C2)); j <= Math.min(M2 - 1, Math.ceil((S.z + R - Z1) / C2)); j++) for (let i = Math.max(0, Math.floor((S.x - R - X1) / C2)); i <= Math.min(N2 - 1, Math.ceil((S.x + R - X1) / C2)); i++) {
        const c = 0.55 * (1 - ss(R * 0.4, R, Math.hypot(X1 + i * C2 - S.x, Z1 + j * C2 - S.z))); if (c > CU[j * N2 + i]) CU[j * N2 + i] = c; } } // the green, the crofts and the commons round the houses
      this.cu = { C: C2, X0: X1, Z0: Z1, NI: N2, NJ: M2, CU }; }
    prof.push(['cult', performance.now()]); this.prof = prof.slice(1).map(([k, t], q) => k + ':' + Math.round(t - prof[q][1])).join(' '); this.ready = true; this.ms = Math.round(performance.now() - t0);
  },
  /* ---- the kinds of way: every village and hamlet sends its people to the nearer market town (Aldhaven or a town) along the ways,
     and the two towns trade with each other; a way that carries much of it is a high road, a lane that carries a village's is a cart
     track, the rest stay lanes. Lanes and tracks on a slope wear down into hollow ways. ---- */
  classifyWays() { const g = this.classifyGen(); while (!g.next().done); },
  *classifyGen() {
    const t0 = performance.now(), K = this.K, Wy = K.ways, TT = Wy.tracks, off = []; let N = 0; for (const T of TT) { off.push(N); N += T.length; }
    const X = new Float32Array(N), Z = new Float32Array(N), TI = new Int32Array(N), HC = 32, hash = new Map(), hk = (x, z) => Math.floor(x / HC) * 100003 + Math.floor(z / HC);
    TT.forEach((T, ti) => { for (let q = 0; q < T.length; q++) { const k = off[ti] + q; X[k] = T[q][0]; Z[k] = T[q][1]; TI[k] = ti; const h = hk(X[k], Z[k]); let l = hash.get(h); if (!l) hash.set(h, l = []); l.push(k); } });
    const nearNodes = (x, z, r, f) => { for (let i = Math.floor((x - r) / HC); i <= Math.floor((x + r) / HC); i++) for (let j = Math.floor((z - r) / HC); j <= Math.floor((z + r) / HC); j++) { const l = hash.get(i * 100003 + j); if (l) for (const k of l) if (Math.hypot(X[k] - x, Z[k] - z) < r) f(k); } };
    // where the ways meet: each end of a way joins the nearest point of another
    const links = new Map(), junc = [], addL = (a, b) => { for (const [u, v] of [[a, b], [b, a]]) { let l = links.get(u); if (!l) links.set(u, l = []); l.push(v); } };
    TT.forEach((T, ti) => { for (const q of [0, T.length - 1]) { const k = off[ti] + q; let bj = -1, bd = 40; nearNodes(X[k], Z[k], 40, j => { if (TI[j] === ti || (TT[TI[j]].over && !T.over)) return; const d = Math.hypot(X[j] - X[k], Z[j] - Z[k]); if (d < bd) { bd = d; bj = j; } }); if (bj >= 0) { if (!T.over) addL(k, bj); junc.push([X[k], Z[k]]); } } }); // (a road laid over a pass after the plan (T.over) carries none of its trade)
    const walk = srcs => { const dist = new Float64Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), hp = new _Heap(); for (const k of srcs) { dist[k] = 0; hp.push(0, k); }
      const relax = (k, j) => { const nd = dist[k] + Math.hypot(X[j] - X[k], Z[j] - Z[k]) + 0.01; if (nd < dist[j]) { dist[j] = nd; prev[j] = k; hp.push(nd, j); } };
      while (hp.size) { const k = hp.pop(); if (k > 0 && TI[k - 1] === TI[k]) relax(k, k - 1); if (k < N - 1 && TI[k + 1] === TI[k]) relax(k, k + 1); const l = links.get(k); if (l) for (const j of l) relax(k, j); }
      return { dist, prev }; };
    const cityS = [], townS = [];
    if (K.home) { TT.forEach((T, ti) => { if (!T.lane && Math.max(Math.abs(T[0][0]), Math.abs(T[0][1])) < TG.R + 220) cityS.push(off[ti]); });
      for (const Tn of TOWNS) for (const g of Tn.gates) nearNodes(g.ox, g.oz, 260, k => { if (!TT[TI[k]].lane) townS.push(k); }); }
    else nearNodes(Wy.centre[0], Wy.centre[1], 120, k => { if (!TT[TI[k]].lane) cityS.push(k); }); // (a country's own market is the meeting place at its middle)
    yield; const C = walk(cityS); yield; const Tw = townS.length ? walk(townS) : null, WT = new Float32Array(N);
    const carry = (prev, k, w) => { for (let n = 0; k >= 0 && n < N; k = prev[k], n++) WT[k] += w; };
    for (const S of this.list) { if (S.ti < 0 || !TT[S.ti]) continue; const k = off[S.ti] + clamp(S.q, 0, TT[S.ti].length - 1), dc = C.dist[k], dt = Tw ? Tw.dist[k] : Infinity; if (!isFinite(dc) && !isFinite(dt)) continue;
      carry(dc <= dt ? C.prev : Tw.prev, k, S.kind === 'village' ? 3 : 1); }
    if (K.home) for (const S of SITES) if (S.track >= 0 && TT[S.track] && isFinite(C.dist[off[S.track]])) carry(C.prev, off[S.track], 1); // (the landmarks draw a few visitors from the city)
    TT.forEach((T, ti) => { if (T.pass && isFinite(C.dist[off[ti]])) carry(C.prev, off[ti], T.pass.trade); }); // the trade over each pass with the next country: the same on both sides of it
    if (townS.length) { let bk = -1, bd = Infinity; for (const k of townS) if (C.dist[k] < bd) { bd = C.dist[k]; bk = k; } if (bk >= 0) carry(C.prev, bk, 12); } // the city and the towns trade along one way
    yield;
    // the kind of each point of each way, with no stretch of high road shorter than some 150 m
    const ROAD = 9, km = [0, 0, 0, 0]; this.milestones = [];
    for (let ti = 0; ti < TT.length; ti++) { if (!K.home && World.due()) yield; const T = TT[ti];
      const L = T.length, cls = new Uint8Array(L), green = T.lane && !T.spur && !this.list.some(S => S.own === T) && (K.home ? _h2(ti, L, 7500 + WSEED) < 0.5 || terrainRaw(T[L >> 1][0], T[L >> 1][1]) > 75 : _h2(ti, L, 7500 + WSEED) < regionP(T[L >> 1][0], T[L >> 1][1], RP.green));
      for (let q = 0; q < L; q++) { const w = WT[off[ti] + q]; cls[q] = !T.lane ? (w >= ROAD ? WAY.road : WAY.track) : w >= 2.5 ? WAY.track : green ? WAY.green : WAY.lane; }
      if (T.fixedN) { const S = SITES.find(s => s.id === T.site); if (S && S.wayKind != null) for (let q = 0; q < T.fixedN; q++) cls[q] = S.wayKind; } // a landmark's own way is of the kind it was built as
      for (let q = 0; q < L;) { if (cls[q] !== WAY.road) { q++; continue; } let e = q; while (e < L && cls[e] === WAY.road) e++; if (e - q < 50) for (let k = q; k < e; k++) cls[k] = WAY.track; q = e; }
      T.cls = cls; for (let q = 1; q < L; q++) km[cls[q]] += Math.hypot(T[q][0] - T[q - 1][0], T[q][1] - T[q - 1][1]) / 1000;
      // a milestone every mile or so along a high road, on its left hand
      let run = 0; for (let q = 1; q < L - 1; q++) { if (cls[q] !== WAY.road) { run = 0; continue; } run += Math.hypot(T[q][0] - T[q - 1][0], T[q][1] - T[q - 1][1]); if (run < 1400) continue; run = 0;
        const [ax, az] = T[q - 1], [bx, bz] = T[q + 1], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, x = T[q][0] + nx * 3.6, z = T[q][1] + nz * 3.6;
        if (!riverNear(x, z, 12) && !Wy.bridges.some(b => Math.hypot(b.x - x, b.z - z) < b.half + 8)) this.milestones.push({ x, z, ang: Math.atan2(bx - ax, bz - az), seed: ti * 977 + q }); }
    }
    for (const b of Wy.bridges) { const T = TT[b.ti]; if (T.cls && T.cls[clamp(b.q, 0, T.length - 1)] === WAY.road) b.stone = true; } // the high roads cross the rivers on stone
    yield;
    // hollow ways: where a lane or a track climbs a slope its bed has worn down below the fields, a metre or two, between banks;
    // not at its ends, its meetings, a crossing, a yard or among houses, where it comes up to the level of the ground
    const jh = new SHash(48); for (const p of junc) jh.add(p, [p[0], p[1], p[0], p[1]]);
    const calm = (x, z) => jh.query(x - 45, z - 45, x + 45, z + 45).some(p => Math.hypot(p[0] - x, p[1] - z) < 45) || this.list.some(S => Math.hypot(S.x - x, S.z - z) < 170) || this.farmHash.query(x - 50, z - 50, x + 50, z + 50).length > 0 || riverNear(x, z, 45) || Wy.bridges.some(b => Math.hypot(b.x - x, b.z - z) < b.half + 50);
    let sunk = 0;
    for (let ti = 0; ti < TT.length; ti++) { if (!K.home && World.due()) yield; const T = TT[ti];
      const L = T.length, H = Wy.trackH[ti]; if (!H || L < 30 || !T.cls) continue; let any = false; const sk = new Float32Array(L);
      for (let q = 12; q < L - 12; q++) { const c = T.cls[q]; if (c === WAY.road) continue; const g = Math.abs(H[Math.min(L - 1, q + 5)] - H[Math.max(0, q - 5)]) / 30; if (g < 0.045) continue;
        sk[q] = (c === WAY.track ? 1.3 : 2.1) * smoothstep(0.045, 0.11, g) * (K.home ? 1 : regionP(T[q][0], T[q][1], RP.sunk)); any = true; }
      // through the fen a way runs on a causeway, raised above the wet (a negative sinking)
      let cw = null; if (!K.home) for (let q = 0; q < L; q += 4) { const f = regionIs(T[q][0], T[q][1], RG.fen); if (f > 0.55 && !riverNear(T[q][0], T[q][1], 40)) { if (!cw) cw = new Float32Array(L); const v = (c0 => c0 === WAY.road ? 1.1 : c0 === WAY.green ? 0.45 : 0.8)(T.cls[q]) * smoothstep(0.55, 0.85, f); for (let k = q; k < Math.min(L, q + 4); k++) cw[k] = v; } }
      if (!any && !cw) continue;
      for (let q = 0; q < L; q += 3) if (sk[q] > 0 || sk[Math.min(L - 1, q + 1)] > 0 || sk[Math.min(L - 1, q + 2)] > 0) { if (calm(T[q][0], T[q][1])) for (let k = Math.max(0, q - 3); k <= Math.min(L - 1, q + 5); k++) sk[k] = -1; }
      for (let q = 0; q < L; q++) if (sk[q] < 0) sk[q] = 0;
      const out = new Float32Array(L); for (let q = 0; q < L; q++) { let a = 0, n = 0; for (let k = -9; k <= 9; k++) { const v = sk[clamp(q + k, 0, L - 1)]; a += v; n++; } out[q] = a / n * Math.min(1, q / 12, (L - 1 - q) / 12); } // (in and out of it gradually)
      if (cw) for (let q = 0; q < L; q++) { let a = 0; for (let k = -6; k <= 6; k++) a += cw[clamp(q + k, 0, L - 1)]; if (out[q] < 0.05) out[q] = -a / 13 * Math.min(1, q / 10, (L - 1 - q) / 10); }
      let m = 0; for (let q = 0; q < L; q++) m = Math.max(m, Math.abs(out[q])); if (m > 0.2) { T.sink = out; for (let q = 1; q < L; q++) if (out[q] > 0.6) sunk += 3; }
    }
    this.wayKm = { road: Math.round(km[1]), track: Math.round(km[0]), lane: Math.round(km[2]), green: Math.round(km[3]), hollow: Math.round(sunk / 1000), ms: Math.round(performance.now() - t0) };
  },
  // the nearest seed of a field system (the lattice a place belongs to)
  seedAt(x, z) { let best = null, bd = 1e9; for (const s of this.seedHash.query(x - 600, z - 600, x + 600, z + 600)) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < bd) { bd = d; best = s; } } return best; },
  seedAt2(x, z) { let a = null, b = null, da = 1e18, db = 1e18; for (const s of this.seedHash.query(x - 600, z - 600, x + 600, z + 600)) { const d = (s.x - x) ** 2 + (s.z - z) ** 2; if (d < da) { b = a; db = da; a = s; da = d; } else if (d < db) { b = s; db = d; } } return [a, Math.sqrt(da), Math.sqrt(db)]; },
  // how farmed the land is here by the plan (0 wild, 0.62 pasture, 1 ploughed), smoothly
  ufAt(x, z) { const T = this; if (!T.UF) return 0; const fx = clamp((x - T.X0) / T.C, 0, T.NI - 1.001), fz = clamp((z - T.Z0) / T.C, 0, T.NJ - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * T.NI + i, U = T.UF, N = T.NI; return (U[k] * (1 - u) + U[k + 1] * u) * (1 - v) + (U[k + N] * (1 - u) + U[k + N + 1] * u) * v; },
  cultAt(x, z) { const T = this.cu; if (!T) return 0; const fx = (x - T.X0) / T.C, fz = (z - T.Z0) / T.C, i = Math.floor(fx), j = Math.floor(fz); if (i < 0 || j < 0 || i >= T.NI - 1 || j >= T.NJ - 1) return 0; const u = fx - i, v = fz - j, k = j * T.NI + i, U = T.CU, N = T.NI; return (U[k] * (1 - u) + U[k + 1] * u) * (1 - v) + (U[k + N] * (1 - u) + U[k + N + 1] * u) * v; },
  // the block (furlong) at a place, if any
  blockAt(x, z) { if (!this.blockHash) return null; for (const o of this.blockHash.query(x, z, x, z)) { const [lx, lz] = oLocal(o, x, z); if (Math.abs(lx) <= o.hx && Math.abs(lz) <= o.hz) return o; } return null; },
  blocksIn(x0, z0, x1, z1) { return this.blockHash ? this.blockHash.query(x0, z0, x1, z1) : []; },
  farmsIn(x0, z0, x1, z1) { return this.farmHash ? this.farmHash.query(x0, z0, x1, z1).filter(f => f.x >= x0 && f.x < x1 && f.z >= z0 && f.z < z1) : []; },
  housesIn(x0, z0, x1, z1) { return this.houseHash ? this.houseHash.query(x0, z0, x1, z1) : []; },
  near(x, z, r) { return this.list.some(S => Math.hypot(S.x - x, S.z - z) < r + (S.kind === 'village' ? 140 : 70)) || (this.farmHash && this.farmHash.query(x - r - 30, z - r - 30, x + r + 30, z + r + 30).some(f => Math.hypot(f.x - x, f.z - z) < r + 30)); },
  // the crop of a strip of a block (the k-th across it): the same for the chunk and for the far ground
  cropOf(o, k) {
    if (o.past) return 'fMeadow';
    let q = _h2(o.id, k, 7400 + WSEED), key = 'fMeadow'; const mix = o.grow < 0.35 ? [['fMeadow', 0.42], ['fWheat', 0.36], ['fBarley', 0.22]] : FIELD_KEYS; for (const [kk, w] of mix) { if (q < w) { key = kk; break; } q -= w; }
    if (key === 'fGreens' && !this.farmHash.query(o.x - 120, o.z - 120, o.x + 120, o.z + 120).some(f => Math.hypot(f.x - o.x, f.z - o.z) < 120)) key = 'fPlowed'; // market greens only by a farmstead
    return key;
  },
  // the crop at a point of a block, for the far ground: per strip close to, one for the whole block further off
  cropAt(o, x, z, fine) { if (!fine) return this.cropOf(o, 0); const [lx] = oLocal(o, x, z), k = clamp(Math.floor((lx + o.hx + 1.2) / (o.pw + 2.4)), 0, o.n - 1); return this.cropOf(o, k); },
  // the strips of a block as laid on the ground: each runs the length of the block, broken where the land turns bad or a way, a stream,
  // a yard or a house is in the way, and ending where another field system takes over. The same whichever chunk asks.
  strips(o) {
    let out = this.stripCache.get(o.id); if (out) return out;
    out = []; const W = this.K.ways, LD = this.K.land, ss = smoothstep, S = o.seed, step = 4, NS = Math.max(2, Math.round(2 * o.hz / step)), dv = 2 * o.hz / NS;
    const [bx0, bz0, bx1, bz1] = obbAabb(o), m = 30, segs = [];
    for (const T of W.tracks) { if (T.box && (T.box[0] > bx1 + m || T.box[2] < bx0 - m || T.box[1] > bz1 + m || T.box[3] < bz0 - m)) continue;
      for (let q = 1; q < T.length; q++) { const [ax, az] = T[q - 1], [cx, cz] = T[q]; if (Math.max(ax, cx) < bx0 - m || Math.min(ax, cx) > bx1 + m || Math.max(az, cz) < bz0 - m || Math.min(az, cz) > bz1 + m) continue; const k = T.cls ? T.cls[q] : T.lane ? WAY.lane : WAY.track; segs.push([ax, az, cx, cz, [11, 13, 6, 6][k] + (T.sink && T.sink[q] > 0.3 ? 2.5 : 0)]); } }
    if (LD.wh) { const WH = LD.wh, CC = WH.C; for (let i = Math.floor((bx0 - m) / CC); i <= Math.floor((bx1 + m) / CC); i++) for (let j = Math.floor((bz0 - m) / CC); j <= Math.floor((bz1 + m) / CC); j++) { const l = WH.get((i + 4096) * 8192 + j + 4096); if (!l) continue;
      for (let q = 0; q < l.length; q += 2) { const R = LD.rivers[l[q]], p = l[q + 1]; segs.push([...R.P[p - 1], ...R.P[p], R.w[p] / 2 + 18]); } } }
    const HF = W.handHash.query(bx0 - 10, bz0 - 10, bx1 + 10, bz1 + 10), FM = this.farmHash.query(bx0 - 40, bz0 - 40, bx1 + 40, bz1 + 40), HS = this.houseHash.query(bx0 - 20, bz0 - 20, bx1 + 20, bz1 + 20);
    const PO = POI.list.length ? POI.near((bx0 + bx1) / 2, (bz0 + bz1) / 2, Math.hypot(bx1 - bx0, bz1 - bz0) / 2 + 20).filter(p => p.kind !== 'hamlet' && p.kind !== 'village') : [], GR = this.list.filter(V => V.green && Math.abs(V.x - o.x) < 400 && Math.abs(V.z - o.z) < 400);
    const BU = this.builds.filter(b => Math.abs(b.x - o.x) < 300 && Math.abs(b.z - o.z) < 300), sited = siteZone(o.x, o.z, Math.max(o.hx, o.hz) + 40), towned = TOWNS.some(Tn => Math.abs(o.x - Tn.x) < 3200 && Math.abs(o.z - Tn.z) < 3200);
    const bad = (x, z) => {
      if (Math.max(Math.abs(x), Math.abs(z)) < TG.R + 8) return true;
      if (this.ufAt(x + 22 * fbm(x / 70, z / 70, 1, 7410), z + 22 * fbm(x / 70 + 5, z / 70, 1, 7411)) < 0.3) return true; // (the line drawn across the plan's grid with a ragged edge)
      const [s1, d1, d2] = this.seedAt2(x, z); if (s1 !== S || d2 - d1 < 5) return true;                                       // another field system's ground (a lane's width between them)
      if (sited && siteWild(x, z) > 0.05) return true; if (towned && townCore(x, z) > 0) return true;
      for (const s of segs) if (segDist(x, z, s[0], s[1], s[2], s[3]).d < s[4]) return true;
      for (const f of HF) if (circleObb(x, z, 4, f)) return true; for (const f of FM) if (circleObb(x, z, 9, f.o)) return true;
      for (const h of HS) if (circleObb(x, z, 8, h.o)) return true; for (const b of BU) if (circleObb(x, z, 10, b.o)) return true;
      for (const V of GR) if (Math.hypot(V.green[0] - x, V.green[1] - z) < V.green[2] + 8) return true;
      for (const p of PO) if (Math.hypot(p.x - x, p.z - z) < p.r + 12) return true;
      return false;
    };
    for (let k = 0; k < o.n; k++) {
      const lx = -o.hx + o.pw / 2 + k * (o.pw + 2.4), e = o.pw / 2 + 1.5, ok = [], hs = [];
      for (let s = 0; s <= NS; s++) { const lz = -o.hz + s * dv, [ax, az] = xfP(o, lx - e, lz), [mx, mz] = xfP(o, lx, lz), [bx, bz] = xfP(o, lx + e, lz);
        const ha = terrainRaw(ax, az), hb = terrainRaw(bx, bz); hs.push((ha + hb) / 2);
        ok.push(!(Math.min(ha, hb) < SEA + 1.5 || Math.abs(ha - hb) / (2 * e) > 0.24 || bad(ax, az) || bad(mx, mz) || bad(bx, bz))); }
      for (let s = 1; s <= NS; s++) if (Math.abs(hs[s] - hs[s - 1]) / dv > 0.24) ok[s] = false; // too steep along it
      let s0 = -1, seg = 0;
      for (let s = 0; s <= NS + 1; s++) {
        if (s <= NS && ok[s]) { if (s0 < 0) s0 = s; continue; }
        if (s0 >= 0) { const a = -o.hz + s0 * dv, b = -o.hz + (s - 1) * dv, len = b - a;
          if (len >= Math.max(2.2 * o.pw, 26)) { const [x, z] = xfP(o, lx, (a + b) / 2), f = mkObb(x, z, o.ang, o.pw / 2, len / 2); let sl = 0; for (let q = s0 + 1; q < s; q++) sl = Math.max(sl, Math.abs(hs[q] - hs[q - 1]) / dv);
            Object.assign(f, { id: o.id * 64 + k * 8 + Math.min(7, seg++), blk: o.id, k, grow: o.grow, key: sl > 0.14 ? 'fMeadow' : this.cropOf(o, k), nofill: o.past && sl > 0.19, past: o.past || sl > 0.14, wall: o.wall, open: o.open, nob: o.nob, rk: o.rk || 0 }); out.push(f); } }
        s0 = -1;
      }
    }
    if (out.length === 1 && !out[0].past) { out[0].key = 'fMeadow'; out[0].past = true; } // a strip left on its own is hedged pasture, not a lone crop field
    this.stripCache.set(o.id, out); if (this.stripCache.size > 3000) this.stripCache.delete(this.stripCache.keys().next().value);
    return out;
  },
};
function makeSettle(K) { const S = Object.create(SettleProto); return Object.assign(S, { K, list: [], owners: [], farms: [], blocks: [], seeds: [], builds: [], milestones: [] }); }
// the settlement of every planned country: what the chunks, the far ground and the map ask of it
const Settle = {
  get home() { return World.home.settle; },
  get ready() { const S = World.home.settle; return !!(S && S.ready); }, get ms() { return World.home.settle.ms; }, get prof() { return World.home.settle.prof; }, get wayKm() { return World.home.settle.wayKm; },
  // the home country, at load: its plan as it always was
  plan() { const K = World.home, S = K.settle = makeSettle(K); homePlan(() => { const g = S.planGen(); while (!g.next().done); });
},
  // the home country's roads out through the passes, and the kinds of way (after the places are planned, so they are where they always were)
  finishHome() { const K = World.home, o = World.only; World.only = K; try { K.ways.homePasses(); K.ways.farRoads(); K.settle.classifyWays(); } finally { World.only = o; } },
  of(x, z) { const K = World.only || World.at(x, z); return K && K.settle && K.settle.ready ? K.settle : null; },
  each(x0, z0, x1, z1, m, f) { if (World.only) { const S = World.only.settle; if (S && S.blockHash) f(S); return; } for (const K of World.inBox(x0, z0, x1, z1, m)) if (K.settle && K.settle.ready) f(K.settle); },
  get list() { return World.only ? (World.only.settle ? World.only.settle.list : []) : World.all('places'); },
  get farms() { return World.all('farms'); }, get builds() { return World.all('builds'); }, get milestones() { return World.all('milestones'); }, get blocks() { return World.all('blocks'); }, get lanes() { return World.home.settle.lanes; },
  ufAt(x, z) { const S = this.of(x, z); return S ? S.ufAt(x, z) : 0; },
  cultAt(x, z) { const S = this.of(x, z); return S ? S.cultAt(x, z) : 0; },
  blockAt(x, z) { const S = this.of(x, z); return S ? S.blockAt(x, z) : null; },
  blocksIn(x0, z0, x1, z1) { let out = null; this.each(x0, z0, x1, z1, 500, S => { const l = S.blocksIn(x0, z0, x1, z1); out = out ? out.concat(l) : l; }); return out || []; },
  farmsIn(x0, z0, x1, z1) { let out = null; this.each(x0, z0, x1, z1, 500, S => { const l = S.farmsIn(x0, z0, x1, z1); out = out ? out.concat(l) : l; }); return out || []; },
  housesIn(x0, z0, x1, z1) { let out = null; this.each(x0, z0, x1, z1, 500, S => { const l = S.housesIn(x0, z0, x1, z1); out = out ? out.concat(l) : l; }); return out || []; },
  near(x, z, r) { let hit = false; this.each(x - r, z - r, x + r, z + r, 700, S => { if (!hit && S.near(x, z, r)) hit = true; }); return hit; },
  cropOf(o, k) { return o.st.cropOf(o, k); }, cropAt(o, x, z, fine) { return o.st.cropAt(o, x, z, fine); }, strips(o) { return o.st.strips(o); },
};
