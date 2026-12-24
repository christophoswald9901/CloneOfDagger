/* =====================================================================
   Points of interest: small places out in the generated country that a
   traveller stumbles on — wayside shrines, an abandoned cottage, a
   hunters' camp, a cairn on the tops, a broken cart by the track. They
   are planned for the whole country at load (so the map and the road
   know of them) and built with the ground chunk they stand in.
   ===================================================================== */
const POI_KINDS = {
  shrine: { name: 'a wayside shrine', r: 7 }, cart: { name: 'a broken-down cart', r: 6 }, camp: { name: "a hunters' camp", r: 9 },
  hut: { name: "a woodcutter's hut", r: 9 }, hamlet: { name: 'a hamlet', r: 70 }, village: { name: 'a village', r: 110 }, ruin: { name: 'an abandoned cottage', r: 10 }, well: { name: 'an old well', r: 5 },
  fold: { name: 'a sheepfold', r: 9 }, cairn: { name: 'a burial cairn', r: 6 }, dolmen: { name: 'an ancient dolmen', r: 6 }, stone: { name: 'a lone standing stone', r: 4 }, oak: { name: 'a great old oak', r: 9 },
  mill: { name: 'a windmill', r: 9 }, cross: { name: 'a wayside cross', r: 5 }, // (only where they stand close: beyond home, and in the halved home)
};
const POI = {
  list: [], hash: new Map(), HC: 700, HCB: 350, discR: 55, // (HCB: the cell beyond the home country, where they stand half as far apart since 2026-12-08)
  // one chance in each cell of a coarse grid; what stands there follows the ground
  // the villages and hamlets come from the settlement plan (Settle): their houses, greens and fields are laid out there
  hamletNear(x, z, r) { return Settle.near(x, z, r); },
  housesIn(x0, z0, x1, z1) { return Settle.housesIn(x0, z0, x1, z1); },
  // the places of one country (each stands in the country its point lies in)
  plan(K) { const g = this.planGen(K); while (!g.next().done); },
  *planGen(K) {
    const home = K.home, near = home && !HOME_HALF, C = near ? this.HC : this.HCB, pre = !home ? 'q' : HOME_HALF ? 'r' : 'p'; if (home) { this.list = []; this.hash = new Map(); } // (the halved home's are as close set as those beyond it, and named apart from today's)
    for (const H of K.settle.list) { const p = { id: H.id, kind: H.kind, name: `the ${H.kind} of ${H.name}`, x: H.x, z: H.z, ang: 0, r: POI_KINDS[H.kind].r, hamlet: H, K }; this.list.push(p); this.addHash(p); }
    for (let i = Math.floor(K.x0 / C); i <= Math.floor(K.x1 / C); i++) for (let j = Math.floor(K.z0 / C); j <= Math.floor(K.z1 / C); j++) {
      if (!home && World.due()) yield;
      if (_h2(i, j, 6001 + WSEED) > 0.42) continue;
      // where they stand close (beyond home), the one of the cell's four spots that shows best: on a rise, or a little off a way
      let tries = [0, 1, 2, 3]; if (!near) { const sc = tries.map(t => { const x = (i + 0.15 + 0.7 * _h2(i, j, 6002 + t + WSEED)) * C, z = (j + 0.15 + 0.7 * _h2(i, j, 6010 + t + WSEED)) * C, h = terrainRaw(x, z);
        let m = 0; for (let a = 0; a < 6; a++) m += terrainRaw(x + 60 * Math.cos(a * 1.047), z + 60 * Math.sin(a * 1.047)) / 6; const td = Wild.trackD(x, z); return clamp(h - m, -4, 6) + (td > 25 && td < 100 ? 5 : td > 20 && td < 160 ? 2 : 0); });
        tries.sort((a, b) => sc[b] - sc[a]); }
      for (const t of tries) {
        const x = (i + 0.15 + 0.7 * _h2(i, j, 6002 + t + WSEED)) * C, z = (j + 0.15 + 0.7 * _h2(i, j, 6010 + t + WSEED)) * C;
        if (!home && (x < K.x0 || x >= K.x1 || z < K.z0 || z >= K.z1)) continue;
        if (Math.hypot(x, z) < 1100 || (home ? rimDist(x, z) : rimEval(K.i, K.j, x, z) - 350) < (near ? 1600 : 900) || coastZ(x) - z < 80 || siteWeight(x, z) > 0 || this.hamletNear(x, z, near ? 260 : 130)) continue; // (clear of the villages, hamlets and farms: where they stand closer, by half as much)
        const h = terrainRaw(x, z); if (h < SEA + 3) continue;
        const sl = Math.hypot(terrainRaw(x + 6, z) - terrainRaw(x - 6, z), terrainRaw(x, z + 6) - terrainRaw(x, z - 6)) / 12; if (sl > 0.22) continue;
        if (riverNear(x, z, 40)) continue;
        const tD = Wild.trackD(x, z), fm = Wild.env.forestMask(x, z, h), TL = wildTreeLine(x, z), u = _h2(i, j, 6020 + WSEED);
        if (tD < 14) continue; // not on the track itself
        let kind;
        if (h > TL - 30) kind = !near && u < 0.3 ? 'fold' : u < 0.55 ? 'cairn' : u < 0.8 ? 'stone' : 'dolmen';
        else if (tD < 70) kind = near ? (u < 0.45 ? 'shrine' : u < 0.75 ? 'cart' : 'well') : u < 0.35 ? 'cross' : u < 0.6 ? 'shrine' : u < 0.8 ? 'cart' : 'well';
        else if (fm > 0.5) kind = u < 0.5 ? 'hut' : 'camp';
        else if (!near && u < 0.7 && fm < 0.3 && (() => { let m = 0; for (let a = 0; a < 6; a++) m += terrainRaw(x + 60 * Math.cos(a * 1.047), z + 60 * Math.sin(a * 1.047)) / 6; return h - m > 2; })()
          && K.settle.list.some(S => S.kind === 'village' && Math.hypot(S.x - x, S.z - z) < 1500) && !this.list.some(q => q.K === K && q.kind === 'mill' && Math.hypot(q.x - x, q.z - z) < 1800)) kind = 'mill'; // a village's windmill on a rise near it, seen from far off
        else if (!near && u < 0.75 && fm < 0.3 && (S => { if (!S.USE) return false; const a = Math.round((x - S.X0) / S.C), b = Math.round((z - S.Z0) / S.C); return a >= 0 && b >= 0 && a < S.NI && b < S.NJ && S.USE[b * S.NI + a] === 1; })(K.settle)) kind = 'fold'; // (on the grazing, where the places stand close: the flocks' folds)
        else if (wildHeath(x, z, h) > 0.4) kind = !near && u < 0.3 ? 'fold' : u < 0.5 ? 'dolmen' : u < 0.8 ? 'stone' : 'cairn';
        else kind = u < 0.35 ? 'ruin' : u < 0.55 ? 'oak' : u < 0.7 ? 'camp' : u < 0.85 ? 'well' : 'stone';
        const p = { id: `${pre}${i}_${j}`, kind, name: POI_KINDS[kind].name, x, z, ang: _h2(i, j, 6030) * Math.PI * 2, r: POI_KINDS[kind].r, K }; if (!near && kind === 'ruin') p.gable = true; if (!near && kind === 'stone') p.tall = true; // (where they stand close, made to be seen over the fields: a ruin's gable end still standing, a taller stone)
        if (kind === 'cart' || kind === 'shrine' || kind === 'cross') { const tp = Wild.trackPtsNear(x - 90, z - 90, x + 90, z + 90, 2); let bd = 1e9, b = null; for (const q of tp) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < bd) { bd = d; b = q; } } if (b) p.ang = Math.atan2(b[0] - x, b[1] - z); } // facing the way
        this.list.push(p); this.addHash(p); break;
      }
    }
    // beside the ways, where the places stand close: a wayside cross, shrine, well or cart wherever some 450 m of a way would pass none
    // within 150 m (the cells above put most of them off the ways, so walking a way you passed one only every 3 or 4 km)
    if (!near) for (let ti = 0; ti < K.ways.tracks.length; ti++) { const t = K.ways.tracks[ti]; if (t.lane || t.length < 60) continue; let run = 0;
      for (let q = 6; q < t.length - 6; q += 4) {
        if (!home && q % 80 === 6 && World.due()) yield;
        const [px, pz] = t[q]; run += Math.hypot(px - t[q - 4][0], pz - t[q - 4][1]);
        if (this.near(px, pz, 150).some(o => o.K === K && o.kind !== 'hamlet' && o.kind !== 'village')) { run = 0; continue; } if (run < 450) continue; // (the country's own: its plan must not hang on which neighbour was planned first; the 450 m rule sat in this comment from 2026-12-08 to 2026-12-18, so they stood every 170 m or so)
        if (!home && (px < K.x0 || px >= K.x1 || pz < K.z0 || pz >= K.z1)) continue;
        const a = t[q - 4], b = t[q + 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, u = _h2(Math.round(px), Math.round(pz), 6040 + WSEED), sd = u < 0.5 ? 1 : -1;
        let done = null;
        for (const [s, off] of [[sd, 22], [sd, 32], [-sd, 22], [-sd, 32], [sd, 45], [-sd, 45]]) { const x = px + nx * off * s, z = pz + nz * off * s;
          if (Math.max(Math.abs(x), Math.abs(z)) - TG.R < 200 || TOWNS.some(Tn => Tn.rectOut(x, z) - Tn.cfg.moat.off - Tn.cfg.moat.w < 150) || (home ? rimDist(x, z) : rimEval(K.i, K.j, x, z) - 350) < 900 || coastZ(x) - z < 80 || siteWeight(x, z) > 0 || this.hamletNear(x, z, 60)) continue; // (clear of the city's and the towns' own ground; a cross may stand at a farm's gate)
          const h = terrainRaw(x, z); if (h < SEA + 3) continue;
          if (Math.hypot(terrainRaw(x + 6, z) - terrainRaw(x - 6, z), terrainRaw(x, z + 6) - terrainRaw(x, z - 6)) / 12 > 0.22 || riverNear(x, z, 40) || Wild.trackD(x, z) < 14) continue;
          const v = _h2(Math.round(px), Math.round(pz), 6041 + WSEED), kind = h > wildTreeLine(x, z) - 30 ? 'cairn' : v < 0.4 ? 'cross' : v < 0.62 ? 'shrine' : v < 0.8 ? 'well' : v < 0.9 ? 'cart' : 'stone';
          done = { id: `${pre}w${K.i}_${K.j}_${ti}_${q}`, kind, name: POI_KINDS[kind].name, x, z, ang: Math.atan2(px - x, pz - z), r: POI_KINDS[kind].r, K }; if (kind === 'stone') done.tall = true; break; }
        if (done) { this.list.push(done); this.addHash(done); run = 0; }
      } }
  },
  forget(K) { this.list = this.list.filter(p => p.K !== K); this.hash = new Map(); for (const p of this.list) this.addHash(p); },
  addHash(p) { const k = Math.floor(p.x / this.HC) * 100003 + Math.floor(p.z / this.HC); let l = this.hash.get(k); if (!l) this.hash.set(k, l = []); l.push(p); },
  near(x, z, r) { const C = this.HC, out = []; for (let i = Math.floor((x - r - 80) / C); i <= Math.floor((x + r + 80) / C); i++) for (let j = Math.floor((z - r - 80) / C); j <= Math.floor((z + r + 80) / C); j++) { const l = this.hash.get(i * 100003 + j); if (l) for (const p of l) if (Math.hypot(p.x - x, p.z - z) < r + p.r) out.push(p); } return out; },
  found(p) { return !!(G.flags.poi && G.flags.poi[p.id]); },
  // every place found so far: those of the countries that are planned, and those found in countries since left behind (kept by name and place)
  known() { const out = this.list.filter(p => this.found(p)), far = G.flags.far; if (far) { const have = new Set(out.map(p => p.id)); for (const id in far) if (!have.has(id)) { const [name, x, z, kind] = far[id]; out.push({ id, name, x, z, kind, r: 10 }); } } return out; },
  update(x, z) {
    if (!G.player || G.area !== G.city) return null; let hit = null;
    for (const p of this.near(x, z, this.discR)) if (!this.found(p) && Math.hypot(p.x - x, p.z - z) < this.discR + (p.kind === 'hamlet' ? 60 : p.kind === 'village' ? 100 : 0)) { (G.flags.poi || (G.flags.poi = {}))[p.id] = 1; if (p.K && !p.K.home) (G.flags.far || (G.flags.far = {}))[p.id] = [p.name, Math.round(p.x), Math.round(p.z), p.kind]; hit = p; msg(`You come upon ${p.name}.`, 'district'); }
    // the people of the nearest hamlet, about their doors by day
    const H = Settle.list.find(h => Math.hypot(h.x - x, h.z - z) < 380);
    if (this.folk && (this.folk.H !== H || this.folk.list[0].removed)) { for (const e of this.folk.list) if (!e.removed) e.remove(); this.folk = null; }
    if (H && H.houses.length && !this.folk) this.folk = { H, list: H.houses.slice(0, H.kind === 'village' ? 7 : 4).map((h, k) => { const r = new RNG(h.seed), g = r.chance(0.5) ? 'f' : 'm', [vx, vz] = xfP(makeXf(h.x, h.z, h.ang), r.range(-2, 2), 7);
      return spawnNPC(G.city, { name: personName(r, g), look: lookByWealth(r, g, 0.7), gender: g, x: vx, z: vz, role: 'wander', wanderR: 7, speed: 1.0, dialog: 'villager', spriteKey: 'ham' + (h.seed % 24), data: { hamlet: H.name } }); }) };
    if (this.folk) { const night = isNight(G.time); for (const e of this.folk.list) if (!e.dead) e.active = !night; }
    return hit;
  },
  // what a chunk builds for the places within it: geometry, colliders (cols), plants (fl), and ground kept clear (blocks)
  build(p, gb, cols, fl, blocks, hAt) {
    if (p.kind === 'hamlet' || p.kind === 'village') return; // (its houses are built with the chunk each stands in)
    const rng = new RNG(Math.floor(_h2(Math.round(p.x), Math.round(p.z), 6100) * 2147483647)), area = { colliders: cols };
    const at = (lx, lz) => xfP(makeXf(p.x, p.z, p.ang), lx, lz), y0 = Math.min(hAt(p.x - 3, p.z - 3), hAt(p.x + 3, p.z - 3), hAt(p.x - 3, p.z + 3), hAt(p.x + 3, p.z + 3), hAt(p.x, p.z));
    const box = (lx, lz, ang, y, x0, yb, z0, x1, yt, z1, k, tw = 2) => { const [wx, wz] = at(lx, lz); gb.setXf(wx, wz, p.ang + ang, y); gb.box(x0, yb, z0, x1, yt, z1, k, tw, tw); gb.xf = null; };
    const col = (lx, lz, ang, hx, hz, yb, yt) => { const [wx, wz] = at(lx, lz); siteCol(area, wx, wz, p.ang + ang, hx, hz, yb, yt); };
    blocks.push(mkObb(p.x, p.z, p.ang, p.r, p.r));
    switch (p.kind) {
      case 'shrine': // a little stone shrine under a pent roof, flowers left at its foot
        box(0, 0, 0, y0 - 0.3, -0.8, 0, -0.6, 0.8, 1.1, 0.6, { side: 'stone', top: 'stoneLight' }); box(0, 0, 0, y0 + 0.8, -0.45, 0, -0.35, 0.45, 1.5, 0.35, 'stoneLight');
        box(0, 0, 0, y0 + 2.3, -0.75, 0, -0.6, 0.75, 0.18, 0.6, { side: 'woodDark', top: 'roofSlate' }); col(0, 0, 0, 0.8, 0.6, y0 - 1, y0 + 2.5);
        for (let k = 0; k < 6; k++) { const [fx, fz] = at(rng.range(-1.6, 1.6), rng.range(0.8, 1.8)); fl['flowers' + rng.int(0, 3)].push([fx, hAt(fx, fz) - 0.03, fz, rng.range(0.7, 1)]); }
        break;
      case 'cart': { // a cart off the track with a broken wheel, its load spilled
        const y = y0 + 0.1; box(0, 0, 0.1, y + 0.55, -0.9, 0, -1.7, 0.9, 0.5, 1.7, { side: 'woodDark', top: 'wood' }); box(0, 0, 0.1, y + 1.05, -0.95, 0, -1.7, -0.85, 0.5, 1.7, 'woodDark'); box(0, 0, 0.1, y + 1.05, 0.85, 0, -1.7, 0.95, 0.5, 1.7, 'woodDark');
        box(0, -2.8, 0.1, y + 0.75, -0.06, 0, 0, 0.06, 0.1, 1.2, 'woodDark'); box(0.4, -2.8, 0.1, y + 0.75, -0.06, 0, 0, 0.06, 0.1, 1.2, 'woodDark'); // the shafts
        for (const [lx, up] of [[-1.05, true], [1.05, false]]) { const [wx, wz] = at(lx, 0.4); gb.setXf(wx, wz, p.ang + 0.1, y); if (up) gb.box(-0.08, 0, -0.55, 0.08, 1.1, 0.55, 'woodDark', 1, 1); else gb.box(-0.55, -0.1, -0.55, 0.55, 0.06, 0.55, 'woodDark', 1, 1); gb.xf = null; }
        for (let k = 0; k < 3; k++) box(rng.range(1.5, 3), rng.range(-1, 1.5), rng.range(0, 3), y - 0.05, -0.4, 0, -0.3, 0.4, 0.6, 0.3, { side: 'wood', top: 'woodDark' }); // crates
        col(0, 0, 0.1, 1, 1.8, y - 1, y + 1.2); break;
      }
      case 'camp': // two tents, a ring of stones round a cold fire, a log to sit on
        for (const [lx, lz, a] of [[-3.5, -1, 0.3], [2.8, -2.5, -0.5]]) { const [wx, wz] = at(lx, lz), y = hAt(wx, wz); gb.setXf(wx, wz, p.ang + a, y);
          gb.quad4('cloth', [-1.2, 0, -1.4], [-1.2, 0, 1.4], [0, 1.5, 1.4], [0, 1.5, -1.4], [0, 0], [1, 0], [1, 1], [0, 1], [-1, 0.6, 0]); gb.quad4('cloth', [1.2, 0, 1.4], [1.2, 0, -1.4], [0, 1.5, -1.4], [0, 1.5, 1.4], [0, 0], [1, 0], [1, 1], [0, 1], [1, 0.6, 0]);
          gb.xf = null; col(lx, lz, a, 1.2, 1.4, y - 1, y + 1.5); }
        for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, [fx, fz] = at(Math.cos(a) * 0.8, 1.8 + Math.sin(a) * 0.8); boulder(gb, 'boulder', fx, hAt(fx, fz), fz, 0.22, rng); }
        { const [fx, fz] = at(0, 1.8); gb.disc('woodDark', fx, hAt(fx, fz) + 0.05, fz, 0.5, 6, 1); }
        box(0, 3.4, 1.4, y0, -0.2, 0, -1.1, 0.2, 0.35, 1.1, 'woodDark'); break;
      case 'hut': { const [wx, wz] = at(0, 0); gb.setXf(wx, wz, p.ang, y0 + 0.1);
        makeBuilding(area, gb, rng, { fp: { x0: -3, z0: -2.5, x1: 3, z1: 2.5 }, stories: 1, h: 2.7, style: 'wood', roof: 'gable', roofKey: 'roofThatch', roofTint: [0.9, 0.85, 0.75], doorT: 0.5, found: 0.8, chimney: 1, winRate: 0.5, wealth: 0.4 });
        gb.xf = null; for (let k = 0; k < 4; k++) box(rng.range(4, 6), rng.range(-2, 2), rng.range(0, 3), y0 - 0.1, -0.25, 0, -1.2, 0.25, 0.5, 1.2, 'woodDark'); // a log pile
        break; }
      case 'ruin': { const pts = [[-4, -3], [4, -3], [4, 3], [-4, 3]].map(([a, b]) => at(a, b)); for (let k = 0; k < 4; k++) if (!(p.gable && k === 1)) ruinWall(gb, area, hAt, ...pts[k], ...pts[(k + 1) % 4], 0.6, 3.6, 0.7, k * 3.3 + p.x, rng, k === 2 ? 1 : -1);
        if (p.gable) { const [wx, wz] = at(4, 0), y = Math.min(hAt(...pts[1]), hAt(...pts[2]), hAt(wx, wz)) - 0.6, T = 0.35; gb.setXf(wx, wz, p.ang, y); // the east gable: the wall to the eaves, and its peak
          gb.box(-T, 0, -3.1, T, 4.9, 3.1, { side: 'stone', top: 'stone' }, 3, 3); for (const s of [-1, 1]) { gb.quad4('stone', [s * T, 4.9, -3.1], [s * T, 4.9, 3.1], [s * T, 7.6, 0.2], [s * T, 7.6, -0.2], [0, 1.6], [2, 1.6], [1.1, 2.5], [0.9, 2.5], [s, 0, 0]);
            gb.quad4('stone', [-T, 4.9, s * 3.1], [T, 4.9, s * 3.1], [T, 7.6, s * 0.2], [-T, 7.6, s * 0.2], [0, 1.6], [0.25, 1.6], [0.25, 2.5], [0, 2.5], [0, 0.7, s]); } gb.xf = null;
          col(4, 0, 0, T, 3.1, y - 1, y + 7.6); }
        const [tx, tz] = at(rng.range(-6, 6), rng.range(5, 8)); fl.dead.push([tx, hAt(tx, tz) - 0.15, tz, rng.range(0.9, 1.2)]); cols.push({ x0: tx - 0.35, z0: tz - 0.35, x1: tx + 0.35, z1: tz + 0.35, y0: y0 - 1, y1: y0 + 8 });
        for (let k = 0; k < 6; k++) { const [bx, bz] = at(rng.range(-6, 6), rng.range(-5, 5)); fl[rng.chance(0.5) ? 'bush' : 'bushB'].push([bx, hAt(bx, bz) - 0.1, bz, rng.range(0.6, 1)]); }
        break; }
      case 'well': { const [wx, wz] = at(0, 0); gb.cyl('stone', wx, wz, 0.95, y0 - 0.4, y0 + 0.8, 9, 2, 2); gb.disc('water', wx, y0 + 0.4, wz, 0.8, 9, 2);
        box(-1.1, 0, 0, y0, -0.08, 0, -0.08, 0.08, 2.2, 0.08, 'woodDark'); box(1.1, 0, 0, y0, -0.08, 0, -0.08, 0.08, 2.2, 0.08, 'woodDark'); box(0, 0, 0, y0 + 2.1, -1.2, 0, -0.07, 1.2, 0.12, 0.07, 'woodDark');
        box(0, 0, 0, y0 + 2.2, -1.3, 0, -0.75, 1.3, 0.12, 0.75, { side: 'woodDark', top: 'roofThatch' }); siteCol(area, wx, wz, 0, 1, 1, y0 - 1, y0 + 0.8); break; }
      case 'mill': { // a post mill: its body turned on a great post to face the wind, its four sails spread
        const [wx, wz] = at(0, 0), tl = _h2(Math.round(p.x), Math.round(p.z), 6120) * 1.5;
        for (const a of [0, Math.PI / 2]) { gb.setXf(wx, wz, p.ang + a + 0.785, y0); gb.box(-2.6, -0.4, -0.22, 2.6, 0.3, 0.22, 'woodDark', 1, 1); } // the cross-trees
        gb.xf = null; gb.cyl('woodDark', wx, wz, 0.34, y0, y0 + 3.3, 6, 1, 2);
        gb.setXf(wx, wz, p.ang, y0); gb.box(-1.7, 3.1, -2.0, 1.7, 7.6, 2.0, { side: 'wood', top: null, bottom: 'woodDark' }, 2, 2); // the body, weatherboarded
        for (const s of [-1, 1]) { gb.quad4('woodDark', [s * 1.9, 7.5, -2.2], [s * 1.9, 7.5, 2.2], [0, 8.9, 2.2], [0, 8.9, -2.2], [0, 0], [2.2, 0], [2.2, 1.2], [0, 1.2], [s, 1, 0]); // its roof, and the gables under it
          gb.tri('wood', [-1.7, 7.6, s * 2.0], [1.7, 7.6, s * 2.0], [0, 8.8, s * 2.0], [0, 0], [1.7, 0], [0.85, 0.6], [0, 0, s]); }
        gb.box(-0.5, 1.2, -4.6, 0.5, 1.35, -2.0, 'woodDark', 1, 1); // the ladder's foot, and the tail pole that turns it
        const hy = 6.6, hz = 2.35; gb.box(-0.35, hy - 0.35, 2.0, 0.35, hy + 0.35, 2.7, 'woodDark', 1, 1); // the windshaft's end
        for (let k = 0; k < 4; k++) { const a = tl + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), P = (r, s) => [ca * r - sa * s, hy + sa * r + ca * s, hz];
          for (const hn of [[0, 0, 1], [0, 0, -1]]) gb.quad4('woodDark', P(0, -0.12), P(8.8, -0.12), P(8.8, 0.12), P(0, 0.12), [0, 0], [4, 0], [4, 0.1], [0, 0.1], hn); // the stock
          gb.quad4('cloth', P(1.6, 0.18), P(8.4, 0.18), P(8.4, 1.55), P(1.6, 1.55), [0, 0], [3, 0], [3, 1], [0, 1], [0, 0, sunSide(p.ang)]); } // the sail, as light from behind as from the front: the sun comes through the cloth
        gb.xf = null; col(0, 0, 0, 2.6, 2.6, y0 - 1, y0 + 8.9); break; }
      case 'cross': // a wayside cross of stone on two steps, its arms across the way
        box(0, 0, 0, y0 - 0.4, -1.1, 0, -1.1, 1.1, 0.75, 1.1, { side: 'stone', top: 'stoneLight' }); box(0, 0, 0, y0 + 0.35, -0.7, 0, -0.7, 0.7, 0.75, 0.7, { side: 'stone', top: 'stoneLight' });
        box(0, 0, 0, y0 + 1.1, -0.19, 0, -0.19, 0.19, 3.6, 0.19, 'stoneLight'); box(0, 0, 0, y0 + 3.45, -0.85, 0, -0.17, 0.85, 0.36, 0.17, 'stoneLight'); col(0, 0, 0, 1.1, 1.1, y0 - 1, y0 + 4.7); break;
      case 'cairn': for (let k = 0; k < 9; k++) { const s = 1.5 - k * 0.13, a = k * 2.4, r = k < 6 ? 0.9 * (1 - k / 6) : 0; boulder(gb, 'boulder', p.x + Math.cos(a) * r, y0 + k * 0.32, p.z + Math.sin(a) * r, s * 0.65, rng); }
        siteCol(area, p.x, p.z, 0, 1.2, 1.2, y0 - 1, y0 + 2.6); break;
      case 'dolmen': box(-1.1, 0, 0, y0 - 0.4, -0.35, 0, -0.7, 0.35, 2.0, 0.7, 'rock'); box(1.1, 0, 0, y0 - 0.4, -0.35, 0, -0.7, 0.35, 2.0, 0.7, 'rock'); box(0, -0.6, 0, y0 - 0.4, -0.4, 0, -0.5, 0.4, 1.7, 0.5, 'rock');
        box(0, 0, 0.08, y0 + 1.6, -1.7, 0, -1.1, 1.7, 0.55, 1.1, 'rock'); col(-1.1, 0, 0, 0.35, 0.7, y0 - 1, y0 + 2.2); col(1.1, 0, 0, 0.35, 0.7, y0 - 1, y0 + 2.2); col(0, -0.6, 0, 0.4, 0.5, y0 - 1, y0 + 2.2); break;
      case 'stone': { const sh = p.tall ? 5.3 : 3.6, sw = p.tall ? 1.25 : 1; box(0, 0, 0, y0 - 0.5, -0.6 * sw, 0, -0.35 * sw, 0.6 * sw, sh, 0.35 * sw, 'rock'); box(0, 0, 0, y0 + sh - 0.5, -0.45 * sw, 0, -0.28 * sw, 0.4 * sw, 0.45, 0.28 * sw, 'rock'); col(0, 0, 0, 0.6 * sw, 0.35 * sw, y0 - 1, y0 + sh - 0.1); break; }
      case 'fold': { // a dry-stone sheepfold on the grazing, a shepherd's bothy in one corner, the flock about it
        const wall = (lx, lz, hx, hz) => { const [wx, wz] = at(lx, lz), y = hAt(wx, wz) - 0.35; box(lx, lz, 0, y, -hx, 0, -hz, hx, 1.6, hz, { side: 'stone', top: 'stoneLight' }); col(lx, lz, 0, hx, hz, y - 1, y + 1.6); };
        for (const c of [-4.125, -1.375, 1.375, 4.125]) { wall(c, -4, 1.4, 0.3); if (c !== 1.375) wall(c, 4, 1.4, 0.3); } // (its gate on the one side)
        for (const c of [-2.67, 0, 2.67]) { wall(-5.5, c, 0.3, 1.36); wall(5.5, c, 0.3, 1.36); }
        { const [wx, wz] = at(-3.8, -2.45), y = hAt(wx, wz) - 0.3; box(-3.8, -2.45, 0, y, -1.4, 0, -1.25, 1.4, 2.4, 1.25, { side: 'stone', top: 'stoneLight' }); box(-3.8, -2.45, 0, y + 2.4, -1.65, 0, -1.5, 1.65, 0.22, 1.5, { side: 'woodDark', top: 'roofSlate' }); col(-3.8, -2.45, 0, 1.4, 1.25, y - 1, y + 2.6); }
        for (let k = 0, n = rng.int(4, 8); k < n; k++) { const [sx, sz] = k < 3 ? at(rng.range(-1.5, 4.5), rng.range(-3, 3)) : at(rng.range(-14, 14), rng.range(6, 16) * (rng.chance(0.5) ? 1 : -1)); fl.sheep.push([sx, hAt(sx, sz), sz, rng.range(0.85, 1.1)]); }
        break; }
      case 'oak': { fl.oak0.push([p.x, y0 - 0.2, p.z, 2.1]); cols.push({ x0: p.x - 0.8, z0: p.z - 0.8, x1: p.x + 0.8, z1: p.z + 0.8, y0: y0 - 1, y1: y0 + 18 });
        for (let k = 0; k < 7; k++) { const a = rng.range(0, 6.283), r = rng.range(5, 8), bx = p.x + Math.cos(a) * r, bz = p.z + Math.sin(a) * r; fl[rng.chance(0.5) ? 'bush' : 'bushB'].push([bx, hAt(bx, bz) - 0.1, bz, rng.range(0.6, 0.9)]); }
        break; }
    }
  },
};
