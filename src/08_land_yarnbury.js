/* =====================================================================
   Yarnbury: a fair in a coombe at the foot of the downs, closed by the
   jagged bank of the stream that runs along the hillside above the
   valley. The stream is the main carrier of the water meadows: taken
   off the downs far to the north, it keeps its level along the scarp,
   and where the coombe opens into the valley it is carried across the
   mouth on a bank of its own, bowed out in an arc. Inside the arc, with
   the coombe's slopes all round, three parishes hold their fair. Made
   on a map of its own (src/08_land.js), a start of a new game; notes in
   docs/YARNBURY.md. Local metres about the fair, +x east, +z south. It
   is meant for where the raised stream was first found, in the country
   west of the home country (world -17430, -660, seed 0).
   ===================================================================== */
const YB = { origin: [-17430, -660] };
// the land as rebuilt on 2026-12-02 (the user's second feedback): a valley running north and south, the river in its floor, the downs'
// scarp along its east side, a coombe cut into the scarp. The fair lies in the coombe; the carrier runs along the scarp at its own level and
// crosses the coombe's mouth on its bank. Everything the place needs lies within a few hundred metres of the fair
// the river: down the valley floor west of the fair, falling towards the sea far to the south
YB.riverLv = z => z < -450 ? lerp(12.0, 34.0, smoothstep(-450, -1800, z)) : z < 450 ? lerp(12.0, 8.0, (z + 450) / 900) : z < 800 ? lerp(8.0, 4.5, (z - 450) / 350) : lerp(4.5, SEA + 0.2, smoothstep(800, 1150, z));
YB.river = (() => {
  const P = smoothLine([[-110, -1800], [-200, -1500], [-350, -1250], [-430, -1000], [-360, -760], [-268, -560], [-250, -300], [-272, -120], [-258, 60], [-244, 240], [-262, 420], [-236, 640], [-180, 860], [-205, 1080], [-275, 1300], [-310, 1550], [-325, 1800]], 8).map(([x, z]) => [x + 20 * Math.sin(z / 130 + 0.5) + 7 * Math.sin(z / 47 + 1.3) + 72 * smoothstep(210, 360, Math.abs(z)) * Math.sin(z / 82 - 0.3) * (0.75 + 0.25 * Math.sin(z / 190)) + 40 * smoothstep(220, 380, Math.abs(z)) * Math.sin(z / 47 + 1.1), z]); // (bending across its floor; beyond the fair in wide meanders from one side to the other, loops within the swings)
  return { P, wl: P.map(([, z]) => YB.riverLv(z)), w: P.map(([, z]) => 12 + 1.5 * smoothstep(-300, 400, z)), name: 'the river' };
})();
// where the river runs at a given z (a table every 2 m: it is asked for at every point of the ground)
YB.riverTab = (() => { const P = YB.river.P, t = new Float32Array(1801); for (let q = 0; q <= 1800; q++) { const z = -1800 + q * 2; let x = -265; for (let k = 1; k < P.length; k++) if ((P[k - 1][1] - z) * (P[k][1] - z) <= 0) { x = lerp(P[k - 1][0], P[k][0], (z - P[k - 1][1]) / ((P[k][1] - P[k - 1][1]) || 1)); break; } t[q] = x; } return t; })();
function yarnRiverX(z) { const f = clamp((z + 1800) / 2, 0, 1799.999), q = Math.floor(f); return lerp(YB.riverTab[q], YB.riverTab[q + 1], f - q); }
// the scarp: round the fair its foot wanders a little along the valley and the turf climbs some 45 m to the downs in about 125 m, rounded at
// its brow and easing out at its foot. Some 200 m north and south of the coombe it runs on in bays and spurs, wider and narrower, a great spur
// thrown out west to the north (the river bends round it), and the downs above rise and fall along it and climb a little behind its brow
YB.far = z => smoothstep(135, 260, Math.abs(z)); // (0 round the fair, 1 beyond: the arc's ends, 125 m out, stand where they did)
YB.scarpFoot = z => lerp(-22 + 14 * Math.sin(z / 230 + 0.8) + 8 * Math.sin(z / 97 + 2), Math.max(yarnRiverX(z) + 30, -165 + 45 * Math.sin(z / 125 + 1.2) + 22 * Math.sin(z / 52 + 0.3) - 40 * Math.exp(-(((z + 940) / 230) ** 2)) + 45 * Math.exp(-(((z - 760) / 190) ** 2)) + 75 * Math.exp(-(((z - 340) / 80) ** 2))), smoothstep(135, 330, Math.abs(z))); // (beyond the fair its spurs come down to within 30–120 m of the river)
YB.scarpW = z => lerp(125 + 18 * Math.sin(z / 310 + 0.4), 150 + 28 * Math.sin(z / 95 + 2.2) + 12 * Math.sin(z / 41 + 1), YB.far(z)); // (beyond the fair 110–190 m: the face no steeper than about 33°)
YB.downs = (x, z) => { const r0 = Math.max(0, x - 100 + 8 * Math.sin(z / 70 + 0.6)), h0 = 58 + 3 * fbm(x / 300 + 2, z / 300, 2, 4130) + 0.2 * r0 * r0 / (r0 + 30), f = Math.max(YB.far(z), smoothstep(230, 420, x)); if (f <= 0) return h0;
  const e = x - YB.scarpFoot(z) - YB.scarpW(z), h1 = 57 + 6 * Math.sin(z / 160 + 0.4) + 3.5 * Math.sin(z / 70 + 1.9) + 3.5 * fbm(x / 430 + 2, z / 430, 2, 4131) + 6 * smoothstep(-70, 80, e) - 0.016 * Math.max(0, e - 80); // (a rounded shoulder behind the brow, then the long fall of the dip slope)
  return lerp(h0, h1, f); }; // (behind the fair the top no longer levels off behind its brow (the user's "flatland up the hill"): it climbs on at 7–9° from the brow, the first of Yarnbury's shoulders)
// the coombe: a dry valley cut back into the scarp, its floor rising gently from the mouth to the foot of its head, its sides and head steep
YB.coombe = { half: x => lerp(60, 40, smoothstep(-40, 105, x)), floor: x => 15.2 + 6 * smoothstep(-20, 100, x), axis: x => 5 * Math.sin(x / 55), head: [70, 145] };
// the valleys cut into the hill's face: coombes cut back into it, each running on from its head as a dry valley up the hill and branching
// there; short gullies down the face between them; and the fair's own coombe running on as a dry valley behind its head (the hills about
// have their own valleys). Where each comes out on the valley floor it has spread a low fan
YB.coombes = [[-250, 0.8, -0.25, 1], [-385, 0.45, 0.1, 2], [-530, 1.2, -0.35, 3], [-700, 0.7, 0.2, 4], [-860, 1.0, -0.5, 5], [-1080, 0.8, 0.35, 6], [-1270, 1.1, -0.1, 7], [-1480, 0.7, 0.3, 8], [-1680, 1.0, -0.2, 9],
  [240, 0.85, 0.25, 11], [360, 0.5, -0.1, 12], [505, 1.15, 0.35, 13], [665, 0.7, -0.2, 14], [840, 1.0, 0.3, 15], [1010, 0.9, -0.15, 16], [1200, 0.8, 0.2, 17]]; // (where each meets the valley, its size, its heading off due east, its seed)
YB.gullies = [-178, 186, -312, -612, -730, -1170, -1580, 300, 585, 640, 1105]; // (unevenly spaced: some coombes have a gully beside them, some none)
YB.fans = YB.coombes.map(([z0, sz]) => [YB.scarpFoot(z0) - 34, z0, 0.8 + 1.2 * sz, 45 + 45 * sz]);
YB.fanAt = (x, z) => { let h = 0; for (const [fx, fz, A, R] of YB.fans) { const dx = x - fx, dz = z - fz; if (dx > R || dx < -R || dz > R || dz < -R) continue; const r = Math.hypot(dx, dz) / R; if (r < 1) h += A * (1 - r) * (1 - r); } return h; };
// the land as laid out on 2026-12-02 round the fair: the valley floor (with the fans), the scarp and the fair's coombe, on which the fair, the
// bank, its humps and the meads were made. It is kept within about 135 m of the fair's middle (YB.far 0) and west of x = 105, just behind the coombe's head
function yarnSurf0(x, z) {
  const rx = yarnRiverX(z), rl = YB.riverLv(z);
  const floor = rl + 0.9 + YB.floorRise(x, z) + 0.35 * fbm(x / 90, z / 90, 2, 4107) + YB.fanAt(x, z), xf = YB.scarpFoot(z), u = clamp((x - xf) / YB.scarpW(z), 0, 1);
  let h = lerp(floor, YB.downs(x, z), smoothstep(0, 1, u ** lerp(1, 1.5, YB.far(z)))); // (beyond the fair the chalk's own profile: a long gentle foot, steep above, rounded at the brow)
  const Cb = YB.coombe, q = Math.abs(z - Cb.axis(x)) / Cb.half(x), f = (1 - smoothstep(0.26, 1.15, q)) * (1 - smoothstep(Cb.head[0], Cb.head[1], x));
  if (f > 0) h = lerp(h, Math.min(h, Cb.floor(x) + 2.5 * q * q), f);
  return h;
}
// the hill country round it (the user's fourth feedback, 2026-12-04): hills on both sides of the valley, the river's floor narrow between
// their spurs. Yarnbury's hill is the first of the mountains: above the fair its top climbs on in shoulders to a crest, and beyond a saddle the
// range stands east and north-east
// the floor east of the river: level along the river and at the meads and the fair (the old design, within 130 m of the fair's middle), elsewhere
// a foot slope rising at 2–4° from some 16 m out to the hills' feet. Round the old loop the level ground reaches out over it first
// on the floor by the fair, away from the meads, the bank, the start and the old loop: the river's old bars, low ridges along the
// valley with swales between (some 2.5 m), so the floor is not a table. (The meads' bounds and the start, YB.startAt, are written out: the
// brooks are laid on this ground before those are defined. The meads' ground reaches out round them with rounded, uneven corners)
// the edge of the level ground by the fair: where it meets the foot slope (|z| 130–190 m from the fair's middle), wandering some 30 m in and
// out west of x = -60 (east of there, at the start, the bank and the arc's ends, the line is as it was): a straight edge across the valley read as made
YB.lvlZ = (x, z) => { const w = 1 - smoothstep(-110, -75, x); return Math.abs(z) + (w > 0 ? w * (22 * fbm(x / 45, z > 0 ? 3.7 : -2.9, 2, 4197) + 12 * Math.sin((x + 140) / 26 + (z > 0 ? 1.3 : 0.2))) : 0); };
YB.bankX0 = z => Math.abs(z) <= 125 ? 41.5 + 0.0385 * z - 77.5 * Math.cos(Math.PI * z / 250) ** 2 : lerp(z > 0 ? 46.3 : 36.7, YB.scarpFoot(z), smoothstep(125, 170, Math.abs(z))); // (the bank's line, YB.dX, written out: it is laid on this ground)
YB.swale = (x, z) => { const k = 1 - smoothstep(130, 190, YB.lvlZ(x, z)); if (k <= 0) return 0; const rx = yarnRiverX(z), d = x - rx; if (d < 14) return 0;
  const ex = Math.max(-228 - x, x + 52), ez = Math.max(-28 - z, z - 56), mx = (ex > 0 && ez > 0 ? Math.hypot(ex, ez) : Math.max(ex, ez)) + 6 * fbm(x / 45, z / 45, 2, 4198);
  const w = k * smoothstep(14, 40, d) * smoothstep(35, 70, YB.bankX0(z) - x) * smoothstep(10, 35, mx) * smoothstep(12, 35, Math.hypot(x + 56, z + 129)) * smoothstep(22, 42, Math.abs(Math.hypot(x + 172, z - 150) - 60)); if (w <= 0) return 0; // (off the bank, the meads, the start and the old loop's channel: inside the loop too, its own bars)
  const qz = z + 40 * fbm(x / 150, z / 150, 2, 4196), qd = d + 30 * Math.sin(z / 55 + 0.7) + 14 * fbm(z / 130, 1.9, 2, 4199); return w * 2.6 * smoothstep(-0.05, 0.45, fbm(qd / 40, qz / 170, 2, 4195)); }; // (the bars bowed, as the river's old bends left them: across the valley by the river's own distance, wandering)
YB.floorRise = (x, z) => { const rx = yarnRiverX(z), lv = rx + 7 + 12 * (0.5 + 0.5 * fbm(z / 170, 6.1, 2, 4191)), xl = Math.max(lv, lerp(lv, -92, 1 - smoothstep(60, 110, Math.abs(z - 150)))), d = Math.max(0, x - xl), m = smoothstep(130, 190, YB.lvlZ(x, z));
  const dt = 28 + 30 * (0.5 + 0.5 * fbm(z / 230, 2.2, 2, 4192)); return YB.swale(x, z) + lerp(0.012 * Math.max(0, x - rx - 25), 0.068 * d * d / (d + 30) + 1.8 * smoothstep(dt - 4, dt + 4, d) * smoothstep(-0.2, 0.2, fbm(z / 300, 5.5, 2, 4193)), m); }; // (and here and there a low terrace step, 2 m)
YB.floorH = (x, z) => { const rx = yarnRiverX(z), rl = YB.riverLv(z); return rl + 0.9 + 0.35 * fbm(x / 90, z / 90, 2, 4107) + (x > rx ? YB.floorRise(x, z) + YB.fanAt(x, z) : 0); }; // (the river's floor, rising to the hills' feet)
YB.hillN = (x, z, s) => { const wx = x + 45 * fbm(x / 260 + s, z / 260, 2, 4150), wz = z + 45 * fbm(x / 260, z / 260 + s, 2, 4151); return 0.6 * ridgeNoise(wx / 190, wz / 190, 4, 4152 + s) + 0.4 * (fbm(wx / 120, wz / 120, 4, 4153 + s) * 0.5 + 0.5); }; // (the game's own hills, at the size of a walk: crests some 200 m apart)
// the villages' and farms' shoulders (centre, radius of the gentle ground, radius it reaches out to): the land there is laid back to a slope of
// at most 3.5° along its own fall, blending out into the hillside (a village takes the gentlest ground about; the land adapts to it)
YB.shelves = [[-350, -200, 55, 170, 21], [-165, 345, 40, 120], [312, -214, 40, 150], [-140, -250, 30, 90], [288, 116, 30, 120]];
YB.calm = (x, z) => { let c = 1; for (const [vx, vz, r] of YB.shelves) c *= smoothstep(r * 0.45, r, Math.hypot(x - vx, z - vz)); return c; }; // (the villages and the farms on gentler ground)
// side valleys: the zero lines of a field stretched across the valley, so they run down to the river between spurs (0 on a valley's floor, 1 on
// the spurs; the generator's own valleys, src/03_terrain.js wildValley, wind along such lines)
YB.vale = (x, z, s) => { const qx = x + 90 * fbm(x / 420, z / 420, 2, 4170 + s), qz = z + 90 * fbm(x / 420 + 3.1, z / 420, 2, 4171 + s), f = fbm(qx / 650, qz / 320, 2, 4172 + s) + 0.025 * fbm(x / 60, z / 60, 2, 4173 + s);
  const u = Math.min(1, Math.abs(f) / 0.55); return u * u * (3 - 2 * u) * 0.8 + 0.2 * u; }; // (a valley some 300 m from the next, its floor rounded; the spurs between rounded too, highest along their middles)
YB.vale2 = (x, z, s) => { const qx = x + 110 * fbm(x / 380, z / 380, 2, 4175 + s), qz = z + 110 * fbm(x / 380 + 1.7, z / 380, 2, 4176 + s), f = fbm(qx / 340, qz / 560, 2, 4177 + s) + 0.03 * fbm(x / 50, z / 50, 2, 4178 + s);
  const u = Math.min(1, Math.abs(f) / 0.5); return u * u * (3 - 2 * u) * 0.8 + 0.2 * u; }; // (a second set, crossing the first: the valleys branch and differ in size)
YB.rangeM = (x, z) => { const a = smoothstep(380, 1250, x + 200 * fbm(z / 800, 1.3, 2, 4160)), b = smoothstep(-650, -1700, z + 180 * fbm(x / 800, 2.1, 2, 4161)) * smoothstep(-1100, 200, x); return (1 - (1 - a) * (1 - b)) * (1 - smoothstep(450, 1250, z)); }; // (east and north-east, rising out of the hills; open to the estuary in the south; the two arms joined softly, not by a max, which left a straight crease)
YB.rangeH = (x, z, V) => { const m = YB.rangeM(x, z); if (m <= 0) return 0; const qx = x + 110 * fbm(x / 380, z / 380, 2, 4162), qz = z + 110 * fbm(x / 380 + 5, z / 380, 2, 4163);
  return m * (120 + 260 * ridgedMF(qx / 620, qz / 620, 5, 4164, 1.6)) * (0.72 + 0.5 * (0.5 + 0.5 * fbm(x / 650, z / 650, 2, 4166))) * (1 - 0.6 * smoothstep(2000, 2600, Math.max(x, -z))); }; // (ridges and peaks with shoulders and spurs, as the generator's ranges, the side valleys running on up into them; lower towards the map's far edge)
YB.eastLand = (x, z, F) => { const e = x - YB.scarpFoot(z), W = YB.scarpW(z), u = clamp(e / W, 0, 1), V = Math.min(YB.vale(x, z, 23), lerp(1, YB.vale2(x, z, 24), 0.6 * smoothstep(60, 260, e))), c = YB.calm(x, z), hill = (1 - smoothstep(200, 360, Math.abs(z + 20))) * smoothstep(-60, 120, e); // (Yarnbury's own hill: only shallow dips across its top, and none just behind its brow: a dip running along there left a level shelf, the user's "flatland up the hill")
  const top = 58 + 6 * Math.sin(z / 160 + 0.4) + 3.5 * Math.sin(z / 70 + 1.9) + 24 * YB.far(z) * smoothstep(300, 600, Math.abs(z)) * fbm(z / 260, 3.3, 2, 4190), face = (top - F) * smoothstep(0, 1, u ** lerp(1, 0.8, YB.far(z))), r = e - 0.8 * W; // (its face as the scarp's round the fair: the same height at its brow)
  const T = face + lerp(0.15, 0.22, smoothstep(180, 330, x)) * (r > 0 ? r + 25 * Math.exp(-r / 25) - 25 : 0) + 34 * Math.exp(-(((x - 390) / 160) ** 2) - (((z + 30) / 340) ** 2)) * smoothstep(0.6, 1.1, e / W); // (then the shoulders climbing on to Yarnbury's crest, not levelling off)
  let h = F + T - Math.min(T * (1 - lerp(0.32, 0.85, hill)), 38) * (1 - lerp(V, 1, 1 - c)) * (1 - hill * smoothstep(0.85, 1.0, e / W) * (1 - smoothstep(1.1, 1.7, e / W))); const lt = (1 - smoothstep(380, 480, Math.abs(z))) * (1 - smoothstep(220, 320, x)); // (along the stretch of hillside the carrier follows, its side valleys no lower
  if (lt > 0) h = lerp(h, Math.max(h, Math.min(F + T, 42)), lt);                                                                                         //  than some 10 m above it: its level then runs on round the face, into the coombes and out)
  return h + 20 * (YB.hillN(x, z, 0) - 0.42) * smoothstep(0.75, 1.35, u) * c + YB.rangeH(x, z, V); }; // (the face itself smooth between its coombes and gullies: the noise's creases read as combing)
YB.westLand = (x, z, F, d) => { const dw = 5 + 14 * (0.5 + 0.5 * fbm(z / 260, 4.4, 2, 4174)), e = Math.max(0, d - dw), V = Math.min(YB.vale(x, z, 11), lerp(1, YB.vale2(x, z, 12), 0.75)), c = YB.calm(x, z); // (a strip of flood plain this side too, 8–26 m)
  const e2 = e * e / (e + 35 + 60 * Math.exp(-(((z + 200) / 80) ** 2))), wx = x + 120 * fbm(x / 700, z / 700, 2, 4181), wz = z + 120 * fbm(x / 700 + 2.7, z / 700, 2, 4182);
  const T = 104 * (1 - Math.exp(-e2 / 135)) + 0.03 * Math.max(0, e - 600) + 24 * Math.exp(-(((z - 930) / 240) ** 2)) * smoothstep(15, 260, d) + 60 * smoothstep(40, 450, e) * (ridgeNoise(wx / 520, wz / 520, 3, 4180) - 0.35) + 42 * Math.exp(-(((z - 540) / 130) ** 2)) * smoothstep(10, 140, d) + 90 * smoothstep(800, 2100, e) * (0.6 + 0.4 * fbm(x / 900, z / 900, 2, 4184)); // (and further out the hills grow, some 150 m)
  return F + T - Math.min(T * 0.7, 46 + 10 * fbm(x / 300, z / 300, 2, 4183)) * (1 - lerp(V, 1, 1 - c)) + 27 * (YB.hillN(x, z, 7.3) - 0.42) * smoothstep(0, 150, e) * c * (0.55 + 0.9 * smoothstep(-0.4, 0.4, fbm(x / 520, z / 520, 2, 4185))); }; // (its foot concave: level, then steepening over some 40 m)
const yarnOver = (F, L, k) => { const t = L - F; return t <= 0 ? F : F + t * t / (t + k); }; // (the land L where it stands above the floor F, met smoothly: the floor itself not lifted)
function yarnSurf(x, z) {
  let h = yarnSurf1(x, z);
  for (const S of YB.shelves) { const dx = x - S[0], dz = z - S[1]; if (dx > S[3] || dx < -S[3] || dz > S[3] || dz < -S[3]) continue; const r = Math.hypot(dx, dz); if (r >= S[3]) continue;
    if (!S.P) { const e = S[2] * 0.6, c = S[4] ?? yarnSurf1(S[0], S[1]), gx = (yarnSurf1(S[0] + e, S[1]) - yarnSurf1(S[0] - e, S[1])) / (2 * e), gz = (yarnSurf1(S[0], S[1] + e) - yarnSurf1(S[0], S[1] - e)) / (2 * e), g = Math.hypot(gx, gz) || 1e-6, k = g > 0.06 ? 0.06 / g : 1; S.P = [c, gx * k, gz * k, gx / g, gz / g, S[0] * 0.013 + S[1] * 0.007]; }
    const [c, px, pz, ux, uz, sd] = S.P, a = dx * ux + dz * uz, b = dz * ux - dx * uz, q = Math.hypot(a * 1.35, b) / (1 + 0.18 * Math.sin(2 * Math.atan2(b, a) + sd) + 0.1 * Math.sin(3 * Math.atan2(b, a) + 2 * sd)); // (longer along the contour than down the fall, its edge irregular)
    if (q < S[3]) h = lerp(h, c + px * dx + pz * dz, 1 - smoothstep(S[2], S[3], q)); }
  return h;
}
function yarnSurf1(x, z) {
  const rx = yarnRiverX(z), kw = x > rx ? (1 - YB.far(z)) * (1 - smoothstep(105, lerp(150, 190, 1 - smoothstep(40, 75, Math.abs(z))), x)) : 0; // (the old design given over to the hill by x = 150, by 190 round the fair's coombe and its head)
  const h0 = kw > 0 ? yarnSurf0(x, z) : 0; if (kw >= 1) return h0;
  const F = YB.floorH(x, z); let h = yarnOver(F, x < rx ? YB.westLand(x, z, F, rx - x) : YB.eastLand(x, z, F), 3); // (the floor where the hills go down below it)
  return kw > 0 ? lerp(h, h0, kw) : h;
}
const yarnSmin = (a, b, k) => { if (k <= 0) return Math.min(a, b); const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
YB.net = (() => {
  const rng = new RNG(7311), segs = [], lines = {}; let vid = 0;
  // a line walked from (x, z) heading a (radians: 0 east, π/2 south), wandering a little; a point every st m
  const walk = (x, z, a, len, wan, sd, st = 8) => { const P = [[x, z]]; for (let s = st; s <= len + 0.1; s += st) { const b = a + wan * fbm(s / 150 + sd * 3.7, sd * 1.31, 2, 5201); x += st * Math.cos(b); z += st * Math.sin(b); P.push([x, z]); } return P; };
  // each point: x, z, the floor's height, the floor's half-width, the sides' steepness, the bottom's roundness (m), the land's height there,
  // how far out its sides reach, and whether it is cut down from the land wherever it lies (rel: a gully down a slope, whose sides follow the
  // slope) or has a floor of its own
  const lay = (P, prof, down, rel) => { let L = 0; const Q = [];
    for (let i = 0; i < P.length; i++) { if (i) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); const S = yarnSurf(P[i][0], P[i][1]), [fl, w, k, rb] = prof(L, S); Q.push([P[i][0], P[i][1], Math.min(fl, S - 0.2), w, k, rb, S]); }
    for (let i = 1; i < Q.length; i++) Q[i][2] = down ? Math.min(Q[i][2], Q[i - 1][2]) : Math.max(Q[i][2], Q[i - 1][2]); // (a valley's floor never falls upstream; down: walked downstream)
    for (const q of Q) { q[7] = q[3] + q[5] + (q[6] - q[2] + 3) / q[4]; q[8] = rel ? 1 : 0; } // (how far out its sides reach: out to the land about it, and no further)
    const id = vid++; for (let i = 1; i < Q.length; i++) segs.push([Q[i - 1], Q[i], id, i === 1, i === Q.length - 1]); return Q; }; // (and whether it is the valley's first or last stretch)
  // a dry valley walked up from (x, z): d0 m deep where it starts (or deepening from nothing, rising out of the valley floor), shallowing to
  // nothing at its head; it branches once or twice, the branches at a sharp angle pointing up the land
  const dry = (x, z, a, len, d0, wd, sd, lev, rise, rel) => {
    const P = walk(x, z, a, len, 0.55, sd, 16), Q = lay(P, (s, S) => { const e = s / len, d = d0 * (rise ? smoothstep(0, 0.25, e) : 1) * Math.max(0, 1 - e) ** 0.8; return [S - d, wd * lerp(1, 0.55, e), clamp(d / 55, 0.11, 0.3) + 0.02 * Math.sin(sd * 1.9), 34]; }, false, rel); // (its sides steeper where it is deeper: a dry valley some 150 m across; rel: cut down from the land wherever it lies, its sides following the hill's own slope)
    if (lev >= 2) return Q; const nb = len > 300 ? 2 : len > 160 ? 1 : 0;
    for (let b = 0; b < nb; b++) { const i = Math.floor(lerp(0.22, 0.62, (b + rng.next()) / nb) * (Q.length - 2)), q = Q[i], q2 = Q[i + 1], ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + ((b + sd) % 2 ? 1 : -1) * rng.range(0.6, 1.0);
      dry(q[0], q[1], ang, len * rng.range(0.35, 0.55), Math.max(0.5, q[6] - q[2]), wd * 0.7, sd * 7 + b + 1, lev + 1, false, rel); } return Q; };
  for (const [z0, sz, tilt, sd] of YB.coombes) {
    const x0 = YB.scarpFoot(z0) - 30, Lc = 80 + 80 * sz, P = walk(x0, z0, tilt, 30 + Lc, 0.35, sd), m = P[P.length - 1], m2 = P[P.length - 2];
    const flm = yarnSurf(x0, z0), dh = 5 + 5 * sz, flh = yarnSurf(m[0], m[1]) - dh - 10, kc = 0.48 + 0.07 * Math.sin(sd * 2.3);
    const Q = lines[z0] = lay(P, s => { const t = clamp((s - 30) / Lc, 0, 1); return [flm + (flh - flm) * (t < 0.3 ? 1.75 * 0.3 ** -0.75 * t * t - 0.75 * 0.3 ** -1.75 * t ** 3 : t ** 1.25), lerp(7, 11 + 7 * sz, t), kc, lerp(16, 24, t)]; }); // (round-bottomed, its floor 15–35 m across)
    const Qh = dry(m[0], m[1], Math.atan2(m[1] - m2[1], m[0] - m2[0]), 130 + 120 * sz, dh + 4, 10 + 8 * sz, sd + 50, 1, false, true); lines[z0] = Q.concat(Qh.slice(1)); // (its head valley, up to the crest; the coombe's line runs on up it)
    if (sz >= 0.95) { const i = Math.floor(Q.length * 0.55), q = Q[i], q2 = Q[i + 1], ang = Math.atan2(q2[1] - q[1], q2[0] - q[0]) + (sd % 2 ? 0.9 : -0.9), L2 = Lc * 0.55, P2 = walk(q[0], q[1], ang, L2, 0.3, sd + 70), e2 = P2[P2.length - 1], fh2 = yarnSurf(e2[0], e2[1]) - 9; // (a side coombe off the bigger ones)
      lay(P2, s => [q[2] + (fh2 - q[2]) * (s / L2) ** 1.4, 5, kc + 0.04, 14]); }
  }
  for (const z0 of YB.gullies) { const sd = z0 / 97, x0 = YB.scarpFoot(z0) - 8, len = YB.scarpW(z0) * 0.97 + 8, P = walk(x0, z0, 0.2 * Math.sin(sd), len, 0.3, sd + 40), dg = 4 + 2.5 * Math.abs(Math.sin(sd * 1.3)); // (from the foot to the brow: a gully that stopped partway up would never close)
    lay(P, (s, S) => [S - dg * Math.sin(Math.PI * clamp(s / len, 0, 1)) ** 0.7, 2, 0.5, 12], false, true); }
  dry(150, 4, 0.18, 240, 6, 14, 31, 1, false, true); // (the fair's coombe, on behind its head up the hill)
  // an index of the lines by 40 m cells, each listing the stretches near enough to cut the land in it
  const C = 40, o = -1880, n = 94, cells = Array.from({ length: n * n }, () => []);
  for (const sg of segs) { const [a, b] = sg, r = Math.max(a[7], b[7]) + 30; // (out to where its sides meet the land, and the rounding of its shoulders)
    const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - r - o) / C)), i1 = Math.min(n - 1, Math.floor((Math.max(a[0], b[0]) + r - o) / C)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - r - o) / C)), j1 = Math.min(n - 1, Math.floor((Math.max(a[1], b[1]) + r - o) / C));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[j * n + i].push(sg); }
  return { segs, cells, C, o, n, lines };
})();
// the land cut by its valleys: the lowest of them wherever one lies under the land, its shoulders rounded into the land about it
YB.carveV = []; YB.carveC = new Float64Array(4 * 4096); // (each valley's cut at a point, its floor and its sides' steepness there; and its stretches near the point)
YB.carve = (x, z, S) => { const N = YB.net, i = Math.floor((x - N.o) / N.C), j = Math.floor((z - N.o) / N.C); if (i < 0 || j < 0 || i >= N.n || j >= N.n) return S;
  // each valley cuts as its nearest stretch does (its own cross-section there), taken softly over the stretches lying within a few metres of
  // as near (weights fading to nothing at 6 m), so the land does not jump where two stretches lie about equally near. (Taken where its
  // stretches cut lowest, as before, each stretch's end undercut the stretch beside it wherever the floor rose or deepened, and the floors and
  // sides of the coombes and dry valleys climbed in steps every 8 or 16 m: from afar a comb of ribs down the hill's face)
  const V = YB.carveV, Cd = YB.carveC, T = 1.5, E6 = Math.exp(-6 / T), E8 = Math.exp(-8 / T); let nv = 0, id = -1, dm = 1e9, nc = 0, lo = 1e9;
  const put = () => { if (nc) { let sw = 0, sc = 0, sf = 0, sk = 0; for (let q = 0; q < nc; q += 4) { const w = Math.exp((dm - Cd[q + 3]) / T) - E6; if (w > 0) { sw += w; sc += w * Cd[q]; sf += w * Cd[q + 1]; sk += w * Cd[q + 2]; } }
    const c = sc / sw; V[nv++] = [c, sf / sw, sk / sw]; lo = Math.min(lo, c); } nc = 0; dm = 1e9; };
  for (const sg of N.cells[j * N.n + i]) { if (sg[2] !== id) { put(); id = sg[2]; }
    const a = sg[0], b = sg[1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9; let t = ((x - a[0]) * dx + (z - a[1]) * dz) / L2;
    const tb = (a[3] + 8) / Math.sqrt(L2), te = t < 0 ? (sg[3] ? 0 : Math.max(t, -tb)) : t > 1 ? (sg[4] ? 1 : Math.min(t, 1 + tb)) : t; t = t < 0 ? 0 : t > 1 ? 1 : t; // (te: its floor and depth carried on along its own line a little past its ends, where the valley runs on, so the stretch beside, blended in, agrees)
    const f0 = a[2] + (b[2] - a[2]) * te, dep = a[8] ? a[6] + (b[6] - a[6]) * te - f0 : 0, fl = a[8] ? Math.max(S - dep, f0) : f0; if (fl > lo + 8 || fl > S + 10) continue; // (fl: its floor here)
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), e = d - (a[3] + (b[3] - a[3]) * t), k = a[4] + (b[4] - a[4]) * t, rb = a[5] + (b[5] - a[5]) * t, re = a[7] + (b[7] - a[7]) * t;
    const pr = e <= 0 ? 0 : e < rb ? k * e * e / (2 * rb) : k * (e - rb / 2), c0 = a[8] ? Math.max(S - Math.max(0, dep - pr), f0) : f0 + pr, c = d > re ? lerp(c0, Math.max(c0, S + 12), smoothstep(re, re + 28, d)) : c0; // (beyond its reach it fades back into the land, and out of the rounding's reach above it: a valley never cuts into higher land far off)
    if (nc < Cd.length) { Cd[nc++] = c; Cd[nc++] = fl; Cd[nc++] = k; Cd[nc++] = d; if (d < dm) dm = d; } }
  put(); if (!nv) return S;
  // the valleys met all together: where valleys' sides meet high above their floors, a rounded spur between them; where one's floor runs
  // into another, none (the rounding as wide as the meeting lies above the higher floor)
  let m0 = 1e9; for (let q = 0; q < nv; q++) m0 = Math.min(m0, V[q][0]);
  let gw = 0, fw = 0, kw = 0, fx = 0; for (let q = 0; q < nv; q++) { const g = Math.exp((m0 - V[q][0]) / T) - E8; if (g > 0) { gw += g; fw += g * V[q][1]; kw += g * V[q][2]; fx += g * Math.exp((V[q][1] - m0) / 2); } }
  fw /= gw; kw /= gw; fx = m0 + 2 * Math.log(fx / gw); // (fx: the higher floors, softly)
  const kj = clamp((m0 - fx) * 0.35, 0, Math.min(8, 25 * kw)); let bump = 0;
  if (kj > 0) for (let q = 0; q < nv; q++) { const dm = V[q][0] - m0; if (dm < kj) bump += (1 - dm / kj) ** 2; }
  const cm = m0 - Math.min(Math.max(bump - 1, 0), 1.2) * kj * 0.25;
  return cm >= S + 10 ? S : yarnSmin(S, cm, clamp(Math.min((S - fw) * 0.35, kw * 25), 0, 10)); }; // (the rounding as wide as the sides are steep)
// the broad lie of the land (no small relief)
function yarnBroad(x, z) { return YB.carve(x, z, yarnSurf(x, z)); }
// the carrier: off the downs far to the north, along the scarp at its own level (a channel cut in the hillside, winding into every coombe and
// out round every spur), then across the coombe's mouth on its bank, bowed out westward in an arc, and on south along the hillside. Its level
// falls about 1.7 m in a kilometre
YB.wlC = z => z < -125 ? lerp(30.8, 30.2, (z + 480) / 355) : z < 125 ? lerp(30.2, 29.8, (z + 125) / 250) : lerp(29.8, 29.2, (z - 125) / 355);
YB.contourX = z => { const wl = YB.wlC(z) - 0.15; let a = YB.scarpFoot(z), b = 260; for (let k = 0; k < 36; k++) { const m = (a + b) / 2; if (yarnBroad(m, z) < wl) a = m; else b = m; } return (a + b) / 2; }; // (where the land lies just under the water, along a row: used where the land is kept as it was, at the arc's ends)
// the line along the hillside at one level (falling gently with the course), followed from (x, z) north (dz0 -1) or south (+1), as far as
// where it crosses the floor of a coombe (the line `stop`)
YB.lineD = (x, z, Q) => { let b = { d: 1e9 }; for (let k = 1; k < Q.length; k++) { const s = segDist(x, z, Q[k - 1][0], Q[k - 1][1], Q[k][0], Q[k][1]); if (s.d < b.d) b = { d: s.d, k, t: s.t }; } return b; };
YB.trace = (x, z, dz0, L0, grad, stop) => { const B = yarnBroad, P = [[x, z, L0]], gr = (x, z) => [(B(x + 0.7, z) - B(x - 0.7, z)) / 1.4, (B(x, z + 0.7) - B(x, z - 0.7)) / 1.4]; let tx = 0, tz = dz0, s = 0;
  for (let k = 0; k < 3000; k++) {
    let [gx, gz] = gr(x, z); const gl = Math.hypot(gx, gz) || 1e-6; let ax = -gz / gl, az = gx / gl; if (ax * tx + az * tz < 0) { ax = -ax; az = -az; }
    tx = ax; tz = az; x += 2 * tx; z += 2 * tz; s += 2; const off = lerp(-0.15, 0.5, smoothstep(0, 40, s)), L = L0 + grad * s + off; // (cut into the slope: the land on its line half a metre above the water)
    for (let q = 0; q < 4; q++) { [gx, gz] = gr(x, z); const g2 = gx * gx + gz * gz || 1e-6, e = B(x, z) - L; let mx = -e * gx / g2, mz = -e * gz / g2; const ml = Math.hypot(mx, mz); if (ml > 2) { mx *= 2 / ml; mz *= 2 / ml; } x += mx; z += mz; }
    P.push([x, z, L - off]); if (Math.abs(z) > 470 || Math.abs(x) > 470) break;
    if (stop) { const q0 = P[P.length - 2], q1 = P[P.length - 1]; let hit = null; // (where its step crosses the coombe's floor line: there it stops, on the line)
      for (let k = 1; k < stop.length && !hit; k++) { const A = stop[k - 1], Bq = stop[k], rx = q1[0] - q0[0], rz = q1[1] - q0[1], sx = Bq[0] - A[0], sz = Bq[1] - A[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) continue;
        const u = ((A[0] - q0[0]) * sz - (A[1] - q0[1]) * sx) / den, t = ((A[0] - q0[0]) * rz - (A[1] - q0[1]) * rx) / den; if (u >= 0 && u <= 1 && t >= 0 && t <= 1) hit = { k, t, d: 0 }; }
      if (hit) { const A = stop[hit.k - 1], Bq = stop[hit.k]; P[P.length - 1] = [lerp(A[0], Bq[0], hit.t), lerp(A[1], Bq[1], hit.t), q1[2]]; P.cross = hit; break; } } }
  const R = [P[0]]; let acc = 0; for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc >= 6) { R.push(P[i]); acc = 0; } } // (a point every 6 m)
  if (P.cross && R[R.length - 1] !== P[P.length - 1]) R.push(P[P.length - 1]); // (ending on the coombe's floor line)
  let Q = R; for (let r = 0; r < 12; r++) Q = Q.map((p, i) => i === 0 || i === Q.length - 1 ? p : [(Q[i - 1][0] + 2 * p[0] + Q[i + 1][0]) / 4, (Q[i - 1][1] + 2 * p[1] + Q[i + 1][1]) / 4, p[2]]); // (eased round the bends: across the floor of a tight coombe it runs on a short bank)
  Q.cross = P.cross; return Q; };
YB.arc = { Z: 125, apex: -36 }; // (the arc leaves the hillside 125 m north of the coombe's middle and comes back to it 125 m south; at its middle it stands at x = -36)
YB.arc.n = YB.contourX(-YB.arc.Z); YB.arc.s = YB.contourX(YB.arc.Z);
YB.dX = z => { const A = YB.arc, xc = lerp(A.n, A.s, (z + A.Z) / (2 * A.Z)), dep = lerp(A.n, A.s, 0.5) - A.apex; return xc - dep * Math.cos(Math.PI * z / (2 * A.Z)) ** 2; }; // (the line of the bank: a D, joining the hillside smoothly at both ends)
YB.carrier = (() => {
  const g = 0.6 / 355, N = YB.trace(YB.arc.n, -YB.arc.Z, -1, YB.wlC(-YB.arc.Z), g, YB.net.lines[-385]), S = YB.trace(YB.arc.s, YB.arc.Z, 1, YB.wlC(YB.arc.Z), -g, YB.net.lines[240]), A = []; YB.takeN = N; YB.takeS = S;
  for (let z = -YB.arc.Z; z <= YB.arc.Z + 0.1; z += 5) A.push([YB.dX(z), z, YB.wlC(z), 0]);
  const run = Q => { let s = 0; return Q.map((p, i) => { if (i) s += Math.hypot(p[0] - Q[i - 1][0], p[1] - Q[i - 1][1]); return [p[0], p[1], p[2], s]; }); };
  const all = [...run(N).slice(1).reverse(), ...A, ...run(S).slice(1)], P = all.map(p => [p[0], p[1]]), wl = all.map(p => p[2]);
  const w = all.map(p => lerp(4.4, 3.0, smoothstep(YB.arc.Z - 10, YB.arc.Z + 30, p[3] ? YB.arc.Z + p[3] : Math.abs(p[1])))); // (narrower as a leat along the hillside)
  return { P, wl, w, name: 'the carrier', raised: true, lip: 0.9, teeth: 4.2, deckUp: 4.2, saddle: [14, 38], bridgeOver: 2,
    cones: YB.conesOn === false ? null : { seed: 3920, step: [7.5, 12.5], off: [1.2, 4.2], tip: [-1.2, 0.9], low: 0.15, wide: [0.34, 0.52], vary: 0.05, lean: 0.3, twin: 0.08, floor: [0.12, 0.28], band: 5.0 }, // the bank in separate cones on both faces, as first found (null: the plain wall with small teeth)
    smooth: [[YB.dX(2) - 8, 2, 4, 11]], plainAt: (x, z) => smoothstep(150, 175, Math.abs(z)) }; // (the bank closes up on its west face at the hatch, where the chute leaves it) // (a way over it is always bridged: no one fords a stream on top of a bank) // (no peaks for some 60 m either side of a bridge: the hump stands up out of a saddle in the bank)
})();
// inside the arc and up the coombe: the fair's ground, kept open (no fields, no woods)
function yarnCourt(x, z, m = 0) { return Math.abs(z) < YB.arc.Z + m && x > YB.dX(clamp(z, -YB.arc.Z, YB.arc.Z)) - m && x < 175 + m; }
// how far a point lies from the carrier's line (a table every 8 m, made when first asked)
function yarnCarrierD(x, z) {
  const n = 128, o = -508;
  if (!YB.cdTab) { const t = new Float32Array(n * n), P = YB.carrier.P; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const px = o + i * 8, pz = o + j * 8; let bd = 1e9; for (let k = 1; k < P.length; k++) bd = Math.min(bd, segDist(px, pz, P[k - 1][0], P[k - 1][1], P[k][0], P[k][1]).d); t[j * n + i] = bd; } YB.cdTab = t; }
  const fx = clamp((x - o) / 8, 0, n - 1.001), fz = clamp((z - o) / 8, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, t = YB.cdTab;
  return lerp(lerp(t[j * n + i], t[j * n + i + 1], u), lerp(t[(j + 1) * n + i], t[(j + 1) * n + i + 1], u), v);
}
// the water meadows below the bank, west of the arc: beds 12 m wide running west from the feeder at the bank's foot to the main drain
YB.mead = { z0: -28, z1: 56, pitch: 12, xd: -228 };
YB.feederLine = offsetLine(YB.carrier.P.filter(([, z]) => z > -44 && z < 72), 19); // (19 m out from the bank's line, along its west face: clear of the bank's foot)
YB.feederX = z => { const F = YB.feederLine; for (let k = 1; k < F.length; k++) if ((F[k - 1][1] - z) * (F[k][1] - z) <= 0) return lerp(F[k - 1][0], F[k][0], (z - F[k - 1][1]) / ((F[k][1] - F[k - 1][1]) || 1)); return -60; };
YB.inMead = (x, z, m = 0) => z > YB.mead.z0 - 6 - m && z < YB.mead.z1 + 6 + m && x < YB.feederX(z) + 2 + m && x > YB.mead.xd - 6 - m;
// the small lie of the land, on top of its broad shape: long low swells of a metre or two, the turf a little uneven (the valleys are in its
// broad shape). None on the floated meads, which want an even fall, little on the fair's floor and the river's flood plain, none along the bank's
// feet or round the start (so the first view sees the bank from its foot), none where the land runs down to the sea
// how much a point is on the valley floor (the flood plain)
YB.floorAt = (x, z) => { const rx = yarnRiverX(z); return x > rx ? 1 - smoothstep(-20, 30, x - YB.scarpFoot(z)) : 1 - smoothstep(20, 70, rx - x); };
// the river's old loops on the floor: crescents about as wide as the river and half a metre to a metre deep, their ends tapering (centre, radius,
// from and to as angles in turns of π: 0 east, 0.5 south; width, depth). The first still holds water in two pools along it (YB.ponds)
YB.oxbows = [[-172, 150, 60, -0.5, 0.75, 32, 0.9]]; // (the west side's two went with its flood plain: the hills come down to the river there)
YB.oldCh = (x, z) => { let v = 0; for (const [cx, cz, r, a0, a1, w, dp] of YB.oxbows) { const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz); if (Math.abs(d - r) > w * 1.6) continue;
    let a = Math.atan2(dz, dx) / Math.PI; while (a < a0) a += 2; const e = (a <= a1 ? Math.min(a - a0, a1 - a) : -Math.min(a - a1, a0 + 2 - a)) * Math.PI * r; // (e: how far in from its nearer end, along it)
    v = Math.max(v, dp * Math.exp(-(((d - r) / (w * 0.45)) ** 2)) * smoothstep(-0.3 * w, 1.2 * w, e)); } return v; };
function yarnRelief(x, z, h) {
  const mx = Math.max(YB.mead.xd - x, x - YB.feederX(z), YB.mead.z0 - z, z - YB.mead.z1), med = smoothstep(4, 40, mx), vale = smoothstep(25, 110, Math.abs(x - yarnRiverX(z)));
  const fair = 1 - 0.7 * (1 - smoothstep(30, 80, Math.hypot(x - 25, z - 5))), vf = x < yarnRiverX(z) ? 1 : lerp(0.4, 1, smoothstep(-10, 40, x - YB.scarpFoot(z))); // (the valley floor, a flood plain, lies nearly level)
  const sw = 1.5 * fbm(x / 160 + 11, z / 160 - 3, 2, 4111) + 0.7 * fbm(x / 55 + 5, z / 55, 2, 4112), hm = 0.3 * fbm(x / 13, z / 13, 1, 4113); // (long low swells; the turf a little uneven)
  const bank = smoothstep(40, 120, yarnCarrierD(x, z)) * smoothstep(45, 110, Math.hypot(x - YB.startAt[0], z - YB.startAt[1])); // (the ground along the bank's feet lies even, the spoil spread when it was raised)
  const fl = YB.floorAt(x, z), old = -YB.oldCh(x, z) + (fl > 0 ? 0.6 * smoothstep(0.1, 0.4, fbm(x / 90 + 2, z / 150, 2, 4142)) * fl * smoothstep(14, 30, Math.abs(x - yarnRiverX(z))) : 0); // (the old loops, and low gravel swells) // (on the valley floor: the river's old channels, shallow and winding, and low gravel swells between)
  return (sw + hm) * med * lerp(0.3, 1, vale) * vf * fair * bank * smoothstep(SEA + 0.5, SEA + 5, h) + old * med * bank * fair;
}
YB.startAt = [-56, -129];
function yarnBase(x, z) {
  const hb = yarnBroad(x, z), h = hb + yarnRelief(x, z, hb), cz = 1250 + 150 * fbm(x / 420, 0.5, 2, 4106) + 50 * fbm(x / 120, 3.1, 2, 4108) - 260 * Math.exp(-(((x + 280) / 240) ** 2)); // (headlands, and the river's estuary)
  return lerp(h, SEA - 5, smoothstep(cz - 70, cz + 90, z));
}
// the brooks: one rising at a spring in the coombe north of the fair, where the carrier takes its water at a little weir as it crosses the
// coombe's floor (the rest goes on down the coombe and over the valley floor to the river); and one the carrier's tail falls into where it
// crosses the coombe south of the fair, down that coombe and over the floor to the river
YB.brooks = (() => {
  const mk = (Q, T, wl0, up, w0, w1, sd) => { const c = T.cross, A = Q[c.k - 1], B = Q[c.k], xc = lerp(A[0], B[0], c.t), zc = lerp(A[1], B[1], c.t);
    const U = [[xc, zc]]; let acc = 0; for (let k = c.k; k < Q.length && acc < up; k++) { const p = U[U.length - 1], l = Math.hypot(Q[k][0] - p[0], Q[k][1] - p[1]); if (acc + l > up) { const f = (up - acc) / l; U.push([lerp(p[0], Q[k][0], f), lerp(p[1], Q[k][1], f)]); break; } acc += l; U.push([Q[k][0], Q[k][1]]); }
    const P = [...U.reverse()]; const iw0 = P.length - 1; for (let k = c.k - 1; k >= 0; k--) P.push([Q[k][0], Q[k][1]]); // (from the spring down the coombe's floor line, by the weir, to its mouth)
    const iM0 = P.length - 1; let [x, z] = P[P.length - 1], a0 = Math.atan2(P[P.length - 1][1] - P[P.length - 2][1], P[P.length - 1][0] - P[P.length - 2][0]); if (a0 < 0) a0 += 2 * Math.PI; // (headings about π, west: no curl where it turns)
    for (let s = 6; s < 700; s += 6) { const b = lerp(a0, Math.PI + clamp(0.45 * fbm(s / 90 + sd, sd * 1.7, 2, 5301) + (1.25 * Math.sin(s / 10 + sd) * (0.6 + 0.4 * Math.sin(s / 37 + 2 * sd)) + 0.35 * Math.sin(s / 21 + 3 * sd) + 0.6 * Math.sin(s / 42 + 5 * sd)) * smoothstep(20, 60, s), -1.4, 1.4), smoothstep(0, 50, s)); x += 6 * Math.cos(b); z += 6 * Math.sin(b); P.push([x, z]); if (x < yarnRiverX(z) + 2) break; } // (over the floor to the river, meandering in bends of uneven length and width, in a long sweep of some 250 m)
    // a point every 5 m, eased; the weir kept where it is
    const R = [P[0]]; let iw = 0, iM = 0, d = 0; for (let k = 1; k < P.length; k++) { const l = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); for (let f = 5 - d; f < l; f += 5) R.push([lerp(P[k - 1][0], P[k][0], f / l), lerp(P[k - 1][1], P[k][1], f / l)]); d = (d + l) % 5; if (k === iw0) { R.push(P[k]); iw = R.length - 1; d = 0; } if (k === iM0) iM = R.length - 1; }
    R.push(P[P.length - 1]); const off = R.map((p, i) => { if (i === 0 || i >= iM || i === R.length - 1) return [0, 0]; const a = R[i - 1], b = R[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, A = 2.8 * Math.sin(i * 0.7 + sd) * smoothstep(0, 4, Math.abs(i - iw)) * smoothstep(0, 4, iM - i); return [-(b[1] - a[1]) / l * A, (b[0] - a[0]) / l * A]; });
    R.forEach((p, i) => { R[i] = [p[0] + off[i][0], p[1] + off[i][1]]; }); // (winding from side to side of the coombe's floor)
    let S = R; for (let r = 0; r < 5; r++) S = S.map((p, i) => i === 0 || i === iw || i === S.length - 1 ? p : [(S[i - 1][0] + 2 * p[0] + S[i + 1][0]) / 4, (S[i - 1][1] + 2 * p[1] + S[i + 1][1]) / 4]);
    // its level half a metre under the land, never rising downstream; at the weir the carrier's own; into the river at the river's
    const wl = S.map(([x, z]) => yarnBase(x, z) - 0.5); wl[iw] = wl0; for (let i = iw - 1; i >= 0; i--) wl[i] = Math.max(wl[i], wl[i + 1] + 0.01); for (let i = iw + 1; i < S.length; i++) wl[i] = Math.min(wl[i], wl[i - 1] - 0.005);
    let i0 = 0; while (i0 < iw - 2 && yarnBase(S[i0][0], S[i0][1]) - wl[i0] < 0.3) i0++; if (i0) { S.splice(0, i0); wl.splice(0, i0); iw -= i0; iM -= i0; } // (the spring where the water lies under the land)
    const n = S.length, rl = YB.riverLv(S[n - 1][1]); for (let i = 0; i < n; i++) wl[i] = Math.max(wl[i], rl + 0.02 * (n - 1 - i) * 0.2);
    const ru = S.slice(0, iM + 1), uw = ru.map(([x, z]) => yarnBase(x, z) - 0.15); for (let i = 1; i < uw.length; i++) uw[i] = Math.min(uw[i], uw[i - 1]);
    return [{ P: ru, wl: uw, w: ru.map(() => 1.4), name: 'the brook', hidden: true, cwMin: 0, bridgeOver: 99, mud: 0.7 }, // (down the coombe's steep floor a runnel in reeds and wet ground, its water not shown)
      { P: S.slice(iM), wl: wl.slice(iM), w: S.slice(iM).map((p, i, A) => lerp(w0, w1, i / (A.length - 1))), name: 'the brook', cwMin: 0, bridgeOver: 6, mud: 0 }]; }; // (from the coombe's mouth open water, wide enough that the ground's 4 m grid always holds its bed; forded, not bridged; grassed to the water)
  const N = YB.takeN, S = YB.takeS;
  return [...mk(YB.net.lines[-385], N, N[N.length - 1][2], 40, 3.2, 4.4, 3.1), ...mk(YB.net.lines[240], S, S[S.length - 1][2], 0, 4.0, 4.6, 7.3)];
})();
// how far a point lies from the nearest brook (a table every 8 m, made when first asked)
YB.brookD = (x, z) => { const n = 128, o = -508;
  if (!YB.bdTab) { const t = new Float32Array(n * n).fill(1e9); for (const Bk of [...YB.brooks, ...YB.ponds]) { const P = Bk.P; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const px = o + i * 8, pz = o + j * 8; if (t[j * n + i] < 4) continue; let bd = t[j * n + i]; for (let k = 1; k < P.length; k++) { const ax = P[k][0] - px, az = P[k][1] - pz; if (Math.abs(ax) > 90 || Math.abs(az) > 90) continue; bd = Math.min(bd, segDist(px, pz, P[k - 1][0], P[k - 1][1], P[k][0], P[k][1]).d); } t[j * n + i] = bd; } } YB.bdTab = t; }
  const fx = clamp((x - o) / 8, 0, n - 1.001), fz = clamp((z - o) / 8, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, t = YB.bdTab;
  return lerp(lerp(t[j * n + i], t[j * n + i + 1], u), lerp(t[(j + 1) * n + i], t[(j + 1) * n + i + 1], u), v); };
// the old loop that still holds water along part of it: a still pool, its level about the land's along it, reeds and willow round it
YB.ponds = [[-0.35, 0.0, 10, 0.4], [0.09, 0.28, 6.5, 2.1]].map(([a0, a1, wm, sd]) => { const [cx, cz, r] = YB.oxbows[0], P = []; for (let a = a0; a <= a1 + 1e-6; a += 4 / (Math.PI * r)) P.push([cx + r * Math.cos(a * Math.PI), cz + r * Math.sin(a * Math.PI)]);
  const hs = P.map(([x, z]) => yarnBase(x, z)), wl = hs.reduce((a, b) => a + b, 0) / hs.length - 0.1;
  return { P, wl: P.map(() => wl), w: P.map((p, i) => { const t = (i + 0.5) / P.length; return 1.5 + wm * Math.sin(Math.PI * t) ** 0.9 * (0.8 + 0.2 * Math.sin(t * 9 + sd)); }), name: 'the old loop', cwMin: 0, bridgeOver: 99, mud: 0 }; }); // (two pools left along it, each swelling and narrowing to nothing at its ends; grassed and fringed with rushes)
// the ways: Stanhollow's road from its bridge over the river, over the bank's north hump, where the arc leaves the hillside, and down the
// coombe's side into the fair; Holley's lane up the coombe onto the
// downs; Fernby's lane in over the bank's small south hump and down the hillside; lanes to the two farms
YB.ways = [
  { id: 'fair', kind: WAY.track, seed: 11, P: smoothLine([[-480, -226], [-430, -206], [-385, -212], [-340, -196], [-262, -182], [-200, -163], [-140, -146], [-95, -138], [-50, -128], [-12, -114], [12, -106], [34, -86], [56, -64], [57, -40], [42, -18], [28, -6]], 5) },
  { id: 'holley', kind: WAY.lane, seed: 12, P: smoothLine([[28, -6], [62, -13], [98, -27], [130, -48], [158, -72], [190, -100], [240, -148], [300, -205], [360, -240], [480, -282]], 5) },
  { id: 'fernby', kind: WAY.lane, seed: 13, P: smoothLine([[28, -6], [27, 28], [32, 56], [40, 76], [32, 88], [20, 98], [8, 116], [-2, 150], [-28, 186], [-72, 214], [-118, 238], [-148, 278], [-162, 318], [-166, 350], [-178, 400], [-192, 450], [-205, 500]], 5) },
  { id: 'westfarm', kind: WAY.lane, seed: 15, P: smoothLine([[-200, -163], [-190, -200], [-172, -232], [-154, -248]], 5) },
  { id: 'eastfarm', kind: WAY.lane, seed: 14, P: smoothLine([[215, -124], [245, -60], [268, 20], [282, 98]], 5) },
];
// the buildings' places
YB.alehouse = { x: 72, z: -46, ang: -Math.PI / 2 + 0.2 };
YB.fairhouse = { x: 54, z: 8, ang: Math.PI / 2 - 0.12 };
YB.pens = { x0: -20, z0: -31, x1: 18, z1: 38, bx: [-20, -6.4, 7.2], bz: [-31, -16.6, -2.2, 12.2, 26.6], more: [{ x0: 2, z0: -64, x1: 30, z1: -36 }] }; // (and a second ground of pens on the north of the coombe floor, below the road from the north hump) // (blocks of 3 by 4 hurdle pens with alleys between, wherever they clear the bank's inner foot)
YB.hatch = { x: YB.dX(2) - 3.2, z: 2 }; YB.hatch.wl = YB.wlC(2);
YB.pool = { x: YB.dX(4) - 30, z: 5 };
YB.villages = [
  { id: 'stanhollow', name: 'Stanhollow', x: -350, z: -200, n: 10, church: [-383, -144] },
  { id: 'fernby', name: 'Fernby', x: -165, z: 345, n: 5 },
  { id: 'holley', name: 'Holley', x: 312, z: -214, n: 4 },
];
YB.farms = [{ x: -140, z: -250, ang: 0.2 }, { x: 288, z: 116, ang: -1.3 }];
YB.drowner = { x: -78, z: -46, ang: Math.PI / 2 };
YB.clump = [124, 66]; // (a clump of beech on the coombe's south rim, over the fair)
YB.barrows = [[130, -66, 9], [262, -36, 10], [214, 158, 12], [228, -6, 8], [207, 24, 6], [104, -150, 8], [98, 152, 7]]; // (two on the brow, on the skyline from the valley)
YB.dewpond = [148, -34, 8]; // (round barrows on the downs; a dew pond by Holley's lane)
// the fair: booths in short alleys round the green, the pole at the crossing of the ways, the cookfire by the fair house, carts drawn up
YB.rows = [[[57, -40], [40, -16], 0.08], [[28, -4], [62, -12], 0.1], [[27, 2], [30, 58], 0.08]]; // (along the road down from the north hump, Holley's lane and Fernby's lane, where they meet)
YB.saleRing = [34, -34, 5.5]; YB.pole = [21, -4]; YB.cookfire = [42, 18];
YB.carts = [[64, -24, 2.0, true], [44, 46, 0.4, false], [66, 20, 2.6, true], [38, -30, 1.0, true], [46, 62, 1.8, true], [70, -2, -1.2, true], [10, 44, 1.5, true], [16, 48, 1.5, true], [12, 54, 1.6, false], [26, 61, 0.35, true], [27.5, 65.5, 0.35, true], [29, 70, 0.35, false], [30.5, 74.5, 0.35, true]]; // (carts drawn up in a row along Fernby's lane)
YB.paths = [[[18, -10], [24, -6]], [[18, 22], [25, 22]], [[48, 8], [40, 7], [34, 6]], [[66, -46], [60, -44]], [[-12, -6], [-12, 30]]]; // (trodden paths between the pens, the alleys and the fair house)

// the earthworks laid on the land: the ridges of the meadow beds, the barrows, the dew pond
function yarnEarth(x, z, h) {
  let d = 0;
  for (const [bx, bz, br] of YB.barrows) { const u = Math.hypot(x - bx, z - bz) / br; if (u < 1) d += 1.9 * (1 - u * u) ** 1.5; }
  { const [px, pz, pr] = YB.dewpond, u = Math.hypot(x - px, z - pz) / pr; if (u < 1.35) d += u < 1 ? -1.3 * (1 - u * u) : 0.5 * (1 - Math.abs(u - 1.17) / 0.18) * (u > 1 ? 1 : 0); } // (a shallow dish lined with clay, its spoil in a low ring)
  if (YB.inMead(x, z, 8)) { const M = YB.mead, f = smoothstep(M.z0 - 6, M.z0, z) * (1 - smoothstep(M.z1, M.z1 + 6, z)) * (1 - smoothstep(YB.feederX(z) - 4, YB.feederX(z) + 2, x)) * smoothstep(M.xd - 6, M.xd, x);
    d += f * (0.36 * Math.cos(2 * Math.PI * (z - M.z0) / M.pitch) + 0.1); }
  return d;
}
// the colour of the turf: pasture and hay in the valley, lush green on the watered meads and by the water, short and pale up the scarp and on
// the downs, worn and dusty where the fair treads, dark under the woods
// the far ground's own stuff, as the city's mountains have it (src/04_city.js matOf): above the trees the range breaks up into scree, and its
// sheerest faces are bare rock
// the scree's lower edge: lower on steep ground, down the gullies (cv > 0: the ground hollow across, metres over 24 m) in tongues and up the spurs (cv < 0) in green
YB.screeLine = (x, z, sl, cv) => 215 + 60 * fbm(x / 260, z / 260, 2, 4330) + 30 * fbm(x / 70, z / 70, 2, 4332) - 140 * Math.max(0, sl - 0.3) - 3 * clamp(cv, -25, 25);
function yarnFarMat(x, z, h, sl, cv = 0) {
  const m = YB.rangeM(x, z); if (m < 0.35) return 'tGrass'; // (only on the range itself: lone squares of stone on the hills read as patches)
  if (sl > 0.78 && h > 180) return 'tRock';
  const n2 = fbm(x / 70, z / 70, 2, 4332);
  if (h > 440 + 30 * n2) return 'tScree'; // (the highest tops pale whatever their slope)
  if (h > YB.screeLine(x, z, sl, cv) && sl > 0.16 + 0.14 * (0.5 + 0.5 * n2)) return 'tScree'; // (lower down the steep faces and gullies, in tongues; the gentle ledges and saddles stay green)
  return 'tGrass';
}
// the change from turf to scree feathered over some 50 m: the scree greened near its lower edge, the turf thinning to a yellow-grey towards it
function yarnFarTintAt(key, x, z, h, sl, cv) { if (key === 'tRock' || YB.rangeM(x, z) < 0.3) return null; const e = h - YB.screeLine(x, z, sl, cv);
  if (key === 'tScree') { const f = 1 - smoothstep(0, 50, e); return f > 0 ? [lerp(1, 0.8, f), 1, lerp(1, 0.74, f)] : null; }
  const f = smoothstep(-60, 0, e) * smoothstep(0.1, 0.25, sl); return f > 0 ? [lerp(1, 1.1, f), lerp(1, 1.03, f), lerp(1, 0.9, f)] : null; }
function yarnTint(x, z, h, n, o) {
  const dry = clamp(0.5 + 0.42 * fbm(x / 120, z / 120, 3, 41), 0, 1), patch = 1 + 0.06 * fbm(x / 26, z / 26, 2, 55) + 0.04 * fbm(x / 70, z / 70, 2, 56);
  let r = lerp(1.0, 1.18, dry) * patch, g = lerp(0.97, 0.95, dry) * patch, b = lerp(0.8, 0.72, dry) * patch;
  const vale = 1 - smoothstep(20, 220, Math.abs(x - yarnRiverX(z))); r = lerp(r, 0.78, vale * 0.55); g = lerp(g, 1.06, vale * 0.55); b = lerp(b, 0.6, vale * 0.55);
  const rough = smoothstep(0.05, 0.45, fbm(x / 340 + 7, z / 340, 2, 48)); r = lerp(r, 1.16, rough * 0.35); g = lerp(g, 0.95, rough * 0.35); b = lerp(b, 0.68, rough * 0.35);
  const downs = smoothstep(24, 46, h + 6 * fbm(x / 60, z / 60, 2, 4307)) * (x > yarnRiverX(z) ? 1 : 0); r = lerp(r, 1.3, downs * 0.55); g = lerp(g, 1.1, downs * 0.55); b = lerp(b, 0.68, downs * 0.55); // short turf up the scarp and on the downs, pale and yellow in August
  { const hi = smoothstep(120, 260, h + 25 * fbm(x / 140, z / 140, 2, 4320)), rk = smoothstep(95, 170, h) * smoothstep(0.42, 0.85, o.sl || 0); // the range and Yarnbury's crest: thinner grass high up, grey stone where it is steep
    r = lerp(r, 0.95, hi * 0.35); g = lerp(g, 0.93, hi * 0.35); b = lerp(b, 0.76, hi * 0.35); r = lerp(r, 0.98, rk * 0.6); g = lerp(g, 0.95, rk * 0.6); b = lerp(b, 0.9, rk * 0.6);
    if (o.far && h > 50) { const fw = smoothstep(-0.2, 0.2, fbm(x / 320 + 2, z / 320, 2, 4321)) * lerp(0.45, 1, smoothstep(-0.05, 0.35, fbm(x / 110, z / 110, 2, 4335))) * smoothstep(0.1, 0.3, o.sl || 0) * smoothstep(60, 110, h) * (1 - smoothstep(215, 285, h)); r = lerp(r, 0.36, fw * 0.8); g = lerp(g, 0.5, fw * 0.8); b = lerp(b, 0.4, fw * 0.8); } } // (dark conifer woods in a belt on the range's lower slopes, up to the scree, far off)
  { const wet = smoothstep(0.1, 0.4, fbm(x / 55 + 3, z / 55, 2, 4310)) * (1 - smoothstep(60, 160, Math.abs(x - yarnRiverX(z)))); r = lerp(r, 0.78, wet * 0.35); g = lerp(g, 0.98, wet * 0.35); b = lerp(b, 0.66, wet * 0.35); } // (rushy, cooler ground on the wet flats by the river)
  { const oc = Math.min(1, YB.oldCh(x, z) / 0.6); if (oc > 0.05) { r = lerp(r, 0.66, oc * 0.55); g = lerp(g, 1.0, oc * 0.55); b = lerp(b, 0.55, oc * 0.55); } } // (the old channels' floors damper, a darker green)
  if (o.lush) { r = lerp(r, 0.74, o.lush * 0.6); g = lerp(g, 1.08, o.lush * 0.6); b = lerp(b, 0.56, o.lush * 0.6); }
  if (!o.far && YB.inMead(x, z, 4)) { const ph = Math.cos(2 * Math.PI * (z - YB.mead.z0) / YB.mead.pitch), k = 0.62; // the watered meads, a month ahead of the rest: fresh grass on the beds, wetter and darker down the furrows
    const c = 0.5 + 0.5 * ph; r = lerp(r, lerp(0.5, 0.9, c), k); g = lerp(g, lerp(0.82, 1.14, c), k); b = lerp(b, lerp(0.58, 0.55, c), k); }
  if (o.sl > 0.4) { const f = 0.14 * smoothstep(0.4, 1.6, o.sl); r *= 1 + f; g *= 1 + f; } // (steep turf a shade lighter: the cones' shaded faces don't sink to one dark mass)
  { const cd = yarnCarrierD(x, z); if (cd < 9 && Math.abs(z) > 140) { const f = (h < YB.wlC(z) + 0.6 ? 0.16 : 0.1) * (1 - smoothstep(5, 9, cd)); r *= 1 + f; g *= 1 + f; } } // (the leat's shelf along the hillside lighter than the turf about it, its lip most: from below it reads as a terrace, not a crack)
  { const cd = yarnCarrierD(x, z); if (cd < 16) { const f = 0.55 * (1 - smoothstep(8, 16, cd)) * smoothstep(1.5, 4, YB.wlC(z) - h); r = lerp(r, 1.3, f); g = lerp(g, 1.15, f); b = lerp(b, 0.62, f); } } // (the bank's turf short and dry, yellower than the valley's)
  const w = yarnWood(x, z); if (w > 0) { r = lerp(r, 0.4, w * 0.9); g = lerp(g, 0.55, w * 0.9); b = lerp(b, 0.36, w * 0.9); }
  if (!o.far) { const t = yarnTrodden(x, z); if (t > 0) { r = lerp(r, 1.22, t * 0.5); g = lerp(g, 1.0, t * 0.5); b = lerp(b, 0.7, t * 0.5); } }
  return [r, g, b];
}
// how steep the broad land is (a table every 12 m, made when first asked)
YB.slope = (x, z) => { const n = 90, o = -534, c = 12;
  if (!YB.slTab) { const h = new Float32Array(n * n), t = new Float32Array(n * n), at = (i, j) => h[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)]; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = yarnBroad(o + i * c, o + j * c);
    const sz = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gx = at(i + 1, j) - at(i - 1, j), gz = at(i, j + 1) - at(i, j - 1), g = Math.hypot(gx, gz); t[j * n + i] = g / (2 * c); sz[j * n + i] = -gz / (g + 0.5); } YB.slTab = t; YB.szTab = sz; }
  const fx = clamp((x - o) / c, 0, n - 1.001), fz = clamp((z - o) / c, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, t = YB.slTab;
  return lerp(lerp(t[j * n + i], t[j * n + i + 1], u), lerp(t[(j + 1) * n + i], t[(j + 1) * n + i + 1], u), v); };
// how far the land there faces south (1: falling due south, -1: due north; from the same table)
YB.southing = (x, z) => { YB.slope(x, z); const n = 90, o = -534, c = 12, fx = clamp((x - o) / c, 0, n - 1.001), fz = clamp((z - o) / c, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, t = YB.szTab;
  return lerp(lerp(t[j * n + i], t[j * n + i + 1], u), lerp(t[(j + 1) * n + i], t[(j + 1) * n + i + 1], u), v); };
// the woods: hangers of beech on the steepest sides of the coombes and the scarp, in blocks with open turf between; a copse here and there on
// the downs; alder and willow along the river in clumps. The coombe and the fair's ground stay open sheep-walk
function yarnWood(x, z) {
  if (x > 480 || x < -480 || z > 480 || z < -480) return 0;
  const sl = YB.slope(x, z), n = fbm(x / 100, z / 100, 2, 4301) + 0.35 * fbm(x / 32, z / 32, 1, 4305), u = (x - YB.scarpFoot(z)) / YB.scarpW(z);
  const nb = fbm(x / 230 + 4, z / 230, 2, 4306) + 0.3 * n; // (hangers in long belts along the steep ground, broken here and there)
  let w = smoothstep(0.24, 0.36, sl + 0.08 * n) * smoothstep(-0.3, -0.08, nb) * (1 - smoothstep(0.3, 0.6, YB.southing(x, z) + 0.15 * n)) * (Math.abs(x - yarnRiverX(z)) > 60 ? 1 : 0); // (on the scarp's face, the west side's steep flanks and the coombes' north-facing sides: the sunny sides open turf)
  w = Math.max(w, smoothstep(0.5, 0.58, fbm(x / 90 + 9, z / 90, 2, 4302)) * smoothstep(1.05, 1.3, u) * 0.9); // (a copse on the downs)
  w = Math.max(w, smoothstep(0.47, 0.57, fbm(x / 110 + 3, z / 110, 2, 4312)) * (x < yarnRiverX(z) - 90 ? 1 : 0) * 0.9); // (and on the west side's hills)
  const rd = Math.abs(x - yarnRiverX(z)); w = Math.max(w, (1 - smoothstep(10, 24, rd)) * smoothstep(0.05, 0.3, fbm(x / 50, z / 50, 2, 4303)) * 0.8); // (alder and willow by the river, in clumps)
  w = Math.max(w, (1 - smoothstep(5, 13, YB.brookD(x, z))) * smoothstep(0.0, 0.3, fbm(x / 36 + 5, z / 36, 2, 4311)) * 0.75); // (and along the brooks)
  { const jn = 14 * fbm(x / 40 + 3, z / 40, 2, 4309); if (yarnCourt(x, z, 40 + jn) || Math.abs(z - YB.coombe.axis(x)) < YB.coombe.half(x) * 1.35 + jn && x < 200 + jn) w = 0; } // (the coombe and the fair's ground open, their edges ragged)
  if (YB.inMead(x, z, 12)) w = 0;
  { const s2 = segDist(x, z, 150, -70, 200, -105); w *= smoothstep(25, 50, s2.d); } // (Holley's lane goes up onto the downs through a gap in the hanger)
  for (const V of YB.villages) if (Math.hypot(x - V.x, z - V.z) < 90) w = 0;
  for (const F of YB.farms) w *= smoothstep(40, 70, Math.hypot(x - F.x, z - F.z));
  return clamp(w, 0, 1);
}
// how much the fair has worn the turf: the feet of the two humps, the green, the booths and the alleys between the pens, the trough
function yarnTrodden(x, z) {
  let t = 0;
  for (const [gx, gz, r] of [[54, -54, 14], [34, 70, 12], [26, -4, 16]]) t = Math.max(t, (1 - smoothstep(r * 0.3, r, Math.hypot(x - gx, z - gz))) * (0.7 + 0.25 * fbm(x / 9, z / 9, 2, 4403)));
  { const s = segDist(x, z, 42, -18, 30, 60); t = Math.max(t, (1 - smoothstep(6, 20, s.d)) * (0.55 + 0.25 * fbm(x / 9, z / 9, 2, 4401))); }
  const Pn = YB.pens; if (x > Pn.x0 - 4 && x < Pn.x1 + 4 && z > Pn.z0 - 4 && z < Pn.z1 + 4) t = Math.max(t, 0.45 + 0.2 * fbm(x / 6, z / 6, 1, 4402));
  t = Math.max(t, 1 - smoothstep(3, 9, Math.hypot(x - YB.trough.x, z - YB.trough.z)));
  t = Math.max(t, 1 - smoothstep(3, 10, Math.hypot(x - (YB.alehouse.x - 7), z - YB.alehouse.z)));
  return clamp(t, 0, 1);
}
YB.trough = { x: YB.dX(3) + 16, z: 3 }; // (at the bank's inner foot, fed by a spout let through its face)

LANDS.yarnbury = {
  id: 'yarnbury', name: 'Yarnbury', origin: YB.origin, R: 450, C: 4, RS: 2600, CS: 24, music: 'wild', nearAt: [-40, 10], nearR: 260,
  base: yarnBase, earth: yarnEarth, tint: yarnTint, farMat: yarnFarMat, farTintAt: yarnFarTintAt, farTint: { tScree: [1.1, 1.0, 0.84], tRock: [1.06, 0.97, 0.86] }, open: 3.0, // (a clear day in the hills: the range stands out through a haze that grows with distance alone)
  waters: [YB.river, YB.carrier, ...YB.brooks, ...YB.ponds],
  ways: YB.ways,
  bare: (x, z, h, sl) => { const t = yarnTrodden(x, z); let b = t > 0.5 ? smoothstep(0.5, 0.95, t) * 0.75 : 0;
    const cd = yarnCarrierD(x, z); if (cd > 5 && cd < 22 && h < YB.wlC(z) - 5) b = Math.max(b, 0.55 * smoothstep(0.1, 0.32, sl) * (1 - smoothstep(1.1, 1.7, sl)) * (0.6 + 0.4 * fbm(x / 5, z / 5, 1, 4501))); // (a pale foot of bare earth round each cone, where the sheep rub)
    return b; },
  start: (() => { const [x, z] = YB.startAt, tx = 34, tz = -86; return { x, z, yaw: Math.atan2(-(tx - x), -(tz - z)), pitch: 0.05 }; })(),
  welcome: t => [
    'Yarnbury is a map of its own, not yet joined to the world. Walk it to its edges; nothing beyond them is made yet.',
    `Ahead the road climbs onto the bank and over the bridge into the coombe, where the fair is held. ${t ? 'Walk with your left thumb, look by dragging on the right.' : 'Look with the mouse, walk with WASD.'}`,
  ],
  build: yarnBuild, plants: yarnPlants,
  folk: [
    { at: [48, 12], r: 6, trade: 'Steward of the fair', look: { hat: '#2a2420', shirt: '#4a3a2a', pants: '#3a3028' }, wealth: 1.4, lines: ['"A penny a score for sheep, twopence a beast for cattle. The tolls keep the bridges mended."', '"Three parishes keep the fair here: Stanhollow, Fernby and Holley. None of them owns the coombe, and all of them claim it."', '"Quarrels are settled at the fair house before the day is out. A fair cannot wait for the assizes."'] },
    { at: [2, 2], r: 4, trade: 'Shepherd', look: { shirt: '#6a6050', pants: '#4a4234' }, wealth: 0.6, lines: ['"Ewes off the downs, lambs off the meads. The water brings the grass on a month early."', '"Mind the hurdles. A pen that falls is a morning lost."', '"From up on the bank you can count every pen. The steward does, twice."'] },
    { at: [20, 24], r: 7, trade: 'Pedlar', look: { shirt: '#5a2a2a', pants: '#3a3a30' }, wealth: 0.8, lines: ['"Laces, pins, ballads and almanacs. Everything a shepherd forgets to buy at home."', '"Last year the rain came at noon. This year the old bank keeps the wind off us."'] },
    { at: [40, -28], r: 5, trade: 'Alewife', gender: 'f', look: { apron: '#d8d0b8' }, wealth: 0.9, lines: ['"The fair house sells no drink. That is why I am here."', '"My grandmother said the bank was raised by giants, my grandfather said by monks. Both of them drank."'] },
    { at: [-74, -40], r: 10, trade: 'Drowner of the meads', gender: 'm', look: { shirt: '#4a4a3a', pants: '#3a3428', hat: '#3a2a1a' }, wealth: 0.6, lines: ['"In February I let the water over the meads, a finger deep, and keep it moving. Still water rots the grass."', '"Each bed has its hatch and each furrow its drain. Shut one wrong and you drown a man\'s hay."', '"The carrier keeps its level along the hill for a mile and more, and where the coombe opens they banked it across. Whoever made it knew water better than I do."'] },
    { at: [41, 76], r: 2, trade: 'Drover', look: { shirt: '#5a5040', pants: '#3a3428', hat: '#3a3020' }, wealth: 0.5, lines: ['"Fifty ewes from Fernby, and every one of them thinks she knows a better way."', '"Hold the gap there! Hold it!"'] },
    { at: [40, 104], r: 8, trade: 'Carter', look: { shirt: '#5a4a32', pants: '#3a3028' }, wealth: 0.7, lines: ['"From Fernby the lane climbs to the little bridge like a goat path. The horses hate it."', '"Stanhollow\'s carts come over the river bridge and the big hump. Ours come round by the hill."'] },
    { at: [-74, 356], r: 10, trade: 'Villager of Fernby', gender: 'f', wealth: 0.7, lines: ['"We go up to the fair on the first Tuesday after Lammas."', '"The bank? It was there before Fernby was."'] },
    { at: [-356, -200], r: 12, trade: 'Villager of Stanhollow', wealth: 0.8, lines: ['"Stanhollow has the church and the bridge, so Stanhollow keeps the fair\'s book."', '"Cross the river by our bridge, not the ford. The ford has taken two carts this summer."'] },
    { at: [124, -40], r: 14, trade: 'Shepherd of Holley', look: { shirt: '#6a6252', pants: '#4a4234', hat: '#4a3a28' }, wealth: 0.5, lines: ['"The barrows are the old people\'s. We leave them be and so do the sheep."', '"The dew pond never runs dry, even in August. Nobody fills it."'] },
    { at: [306, -208], r: 10, trade: 'Villager of Holley', wealth: 0.7, lines: ['"We bring the ewes down the coombe. Holley sheep know the way better than Holley men."', '"Up here you can see the bank like a row of teeth across the coombe."'] },
  ],
};

// the people at the fair: buyers and sellers from the four parishes, about the booths and the pens by day
{ const r = new RNG(5501), lines = ['"Fourpence for a fleece! He thinks I was born yesterday."', '"Keep your purse inside your coat. A fair draws more than shepherds."', '"We walked over from Holley before it was light."',
    '"We sit up on the bank to eat. You can see the sea from the top."', '"Prices are down this year. Everyone says so, every year."', '"My father bought his first ewes here, and his father before him."', '"There will be wrestling by the fair house when the selling is done."',
    '"Stanhollow men drive a hard bargain and a soft ewe."', '"The meads have been mown. Next year\'s lambs will be fat on them."'], spots = [[24, -2, 8], [8, -8, 6], [12, 22, 6], [46, -24, 6], [42, -8, 8], [29, 28, 9], [46, 12, 5], [68, -44, 5], [10, 36, 4], [34, -34, 8], [34, -34, 8], [34, -34, 9], [18, -48, 5], [12, -40, 6]];
  for (let k = 0; k < 112; k++) { const [sx, sz, sr] = spots[k % spots.length], a = r.range(0, 6.28), d = sr * Math.sqrt(r.next()); LANDS.yarnbury.folk.push({ at: [sx + Math.cos(a) * d, sz + Math.sin(a) * d], r: 3 + r.range(0, 4), trade: 'At the fair', wealth: r.range(0.5, 1.2), lines: [lines[k % lines.length], lines[(k + 4) % lines.length]] }); } }

// the buildings, waterworks and things of the fair
function yarnBuild(L, gb, near, fl, cols) {
  YB.closes = [];
  const hedge = (ax, az, bx, bz, r) => { const len = Math.hypot(bx - ax, bz - az); if (len < 0.5) return; const n = Math.ceil(len / 2.5);
    for (let q = 0; q < n; q++) { if (r.chance(0.08)) continue; const x0 = lerp(ax, bx, q / n), z0 = lerp(az, bz, q / n), x1 = lerp(ax, bx, (q + 1) / n), z1 = lerp(az, bz, (q + 1) / n), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, l = Math.hypot(x1 - x0, z1 - z0), y = Math.min(L.heightAt(x0, z0), L.heightAt(x1, z1)), hh = 0.8 + 0.65 * r.next() ** 1.5, wd = 0.75 + 0.3 * r.next();
      const tv = r.range(0.92, 1.08); gb.tint = [1.12 * tv, 1.15 * tv * r.range(0.97, 1.03), 1.05 * tv]; gb.setXf(mx, mz, Math.atan2(x1 - x0, z1 - z0) + r.range(-0.08, 0.08), y); gb.box(-wd, -0.4, -l / 2 - 0.2, wd, hh, l / 2 + 0.2, 'hedge', 2, 1.5); if (r.chance(0.9)) { const t0 = r.range(-l / 2, l / 4), t1 = t0 + r.range(0.6, l / 2); gb.box(-wd * 0.7, hh - 0.1, t0, wd * 0.7, hh + r.range(0.2, 0.65), t1, 'hedge', 2, 1.5); } gb.xf = null; // (a ragged top)
      if (r.chance(0.07)) { const kind = r.pick(['oak0', 'oak1', 'oak2', 'thorn']), h2 = L.heightAt(mx, mz); fl[kind].push([mx, h2 - 0.15, mz, r.range(0.75, 1.05)]); if (WILD_KINDS[kind][4]) cols.push({ x0: mx - 0.35, z0: mz - 0.35, x1: mx + 0.35, z1: mz + 0.35, y0: h2 - 1, y1: h2 + 8 }); } }
    gb.tint = null; for (let t = r.range(0, 2); t < len; t += r.range(2.5, 6)) { const f = t / len, x = lerp(ax, bx, f), z = lerp(az, bz, f); fl.bush.push([x, L.heightAt(x, z) + 0.35 + r.range(0, 0.5), z, r.range(0.4, 0.75)]); } }; // (bushy tufts riding on its top)
  YB.hedge = hedge;
  const H = (x, z) => L.heightAt(x, z), rng = new RNG(5501), B = (g, x0, y0, z0, x1, y1, z1, k, tw = 1, th = 1) => g.box(x0, y0, z0, x1, y1, z1, k, tw, th);
  const col = (x, z, ang, hx, hz, y0, y1) => { const e = Math.hypot(hx, hz) + 0.2; cols.push({ x0: x - e, z0: z - e, x1: x + e, z1: z + e, y0, y1, o: { x, z, c: Math.cos(ang), s: Math.sin(ang), hx, hz } }); };
  const minH = (x, z, ang, hx, hz) => { const f = makeXf(x, z, ang); let lo = 1e9, hi = -1e9; for (const [a, b] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) { const [wx, wz] = xfP(f, a, b), h = H(wx, wz); lo = Math.min(lo, h); hi = Math.max(hi, h); } return [lo, hi]; };
  const C = YB.carrier;
  // the spillway: a hatch in the carrier's west bank at its middle lets water down a stone-lined channel on the bank's face to a pool at the foot
  { const top = [YB.hatch.x, YB.hatch.z], wl = YB.hatch.wl, [px, pz] = [YB.pool.x, YB.pool.z], pool = H(px, pz) + 0.2, ang = Math.atan2(px - top[0], pz - top[1]);
    const run = []; for (let t = 0; t <= 1.001; t += 0.04) run.push([lerp(top[0] - 1.4, px - 2.8 * Math.sin(ang), t), lerp(top[1], pz - 2.8 * Math.cos(ang), t)]);
    gb.tint = [0.5, 0.5, 0.52]; for (const o of [-0.9, 0.9]) drapeStrip(gb, 'rFlag', offsetLine(run, o), 0.5, { lift: 0.08 }); gb.tint = [1.25, 1.42, 1.6]; drapeStrip(gb, 'wStream', run, 1.35, { lift: 0.12 }); // (the stone kerbs drawn beside the water, not under it: their material is drawn over whatever lies on it) // (wet stone kerbs, the water racing down between them)
    gb.tint = [2.3, 2.35, 2.45]; for (let q = 2; q < run.length - 1; q += 2) { const [x0, z0] = run[q], [x1, z1] = run[q + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1, nx = -(z1 - z0) / l * 0.65, nz = (x1 - x0) / l * 0.65; drapeStrip(gb, 'sail', [[x0 - nx, z0 - nz], [x0 + nx, z0 + nz]], 0.7, { lift: 0.22 }); } gb.tint = null; // (froth where it tumbles over each step)
    // the hatch at its head: two posts, a beam and the boards that are drawn up to let the water through
    const hx = top[0] - 1.0, hz = top[1]; gb.setXf(hx, hz, ang, 0); for (const sx of [-1, 1]) B(gb, sx * 1.4 - 0.22, wl - 1.4, -0.22, sx * 1.4 + 0.22, wl + 2.2, 0.22, 'woodDark'); B(gb, -1.7, wl + 1.9, -0.25, 1.7, wl + 2.3, 0.25, 'woodDark'); B(gb, -1.2, wl - 0.6, -0.08, 1.2, wl + 0.5, 0.08, 'wood'); B(gb, -0.2, wl + 0.5, -0.05, 0.2, wl + 1.9, 0.05, 'woodDark'); gb.xf = null; // (its rack and the paddle's rod)
    // the pool: a ring of stone, the water in it, froth where the spillway falls in; the feeder runs north and south from it along the bank's foot
    gb.cyl('stone', px, pz, 5.0, pool - 1.2, pool + 0.4, 16, 2, 1); gb.disc('water', px, pool + 0.2, pz, 4.6, 16, 3); gb.tint = [1.9, 1.9, 1.85]; gb.disc('sail', px + 2.4 * Math.sin(ang + Math.PI), pool + 0.24, pz + 2.4 * Math.cos(ang + Math.PI), 1.6, 12, 2); gb.tint = null; // (the splash where it falls in) col(px, pz, 0, 3.6, 3.6, pool - 2, pool + 0.4);
    L.flagsN = 0; }
  // the meads: the feeder along the bank's foot, a carrier along the crown of each bed and a drain in each furrow, the main drain to the river
  { const M = YB.mead, beds = [], fx = z => YB.feederX(z);
    const feeder = []; for (let z = M.z0 - 2; z <= M.z1 + 2; z += 3) feeder.push([fx(z), z]);
    gb.tint = [0.72, 0.84, 0.82]; drapeStrip(gb, 'wStream', feeder, 1.3, { lift: 0.16 }); gb.tint = null; near.tint = [0.6, 0.72, 0.7]; // (the water in the meads is shallow and dark, green-grey over the grass)
    for (let z = M.z0; z <= M.z1 + 0.1; z += M.pitch) beds.push(z);
    for (const zc of beds) { const x0 = fx(zc) - 1, crown = []; crown.push([x0 + 2, zc - 2.2]); for (let x = x0 - 3; x > M.xd + 10; x -= 3) crown.push([x, zc + 1.6 * Math.sin(x / 26 + zc) + 0.4 * Math.sin(x / 7.1 + zc * 0.3)]); drapeStrip(near, 'wStream', crown, 0.5, { lift: 0.13 }); // (it leaves the feeder at a slant) // (near only: from afar these threads of water break up)
      // its hatch: a board across the head of the bed carrier
      const y = H(x0, zc); B(near, x0 - 0.12, y - 0.3, zc - 0.55, x0 + 0.12, y + 0.45, zc + 0.55, 'wood'); B(near, x0 - 0.15, y + 0.35, zc - 0.7, x0 + 0.15, y + 0.55, zc + 0.7, 'woodDark'); }
    for (const zc of beds) { const zd = zc + M.pitch / 2; if (zd > M.z1 + 2) continue; const dr = []; for (let x = fx(zd) - 8; x > M.xd - 1; x -= 3) dr.push([x, zd + 1.5 * Math.sin(x / 23 + zd) + 0.4 * Math.sin(x / 5.3)]); near.tint = [0.86, 1.04, 0.78]; drapeStrip(near, 'tGrass', dr, 0.9, { lift: 0.17 }); near.tint = [0.6, 0.72, 0.7]; drapeStrip(near, 'wStream', dr, 0.55, { lift: 0.2 }); }
    const md = smoothLine([[M.xd + 1, M.z0 - 4], [M.xd - 1.5, M.z0 + 30], [M.xd + 1.2, M.z0 + 60], [M.xd - 1, M.z1 + 4], [M.xd - 10, M.z1 + 18], [yarnRiverX(M.z1 + 30) + 6, M.z1 + 32]], 3); // (bending gently down to the river)
    near.tint = null; gb.tint = [0.72, 0.84, 0.82]; drapeStrip(gb, 'wStream', md, 1.5, { lift: 0.18 }); gb.tint = null;
    for (const zc of [beds[1], beds[2], beds[5], beds[6]]) { const x0 = fx(zc) - 26 - rng.range(0, 20); for (let x = x0, n = rng.int(4, 7); n > 0 && x > M.xd + 14; n--, x -= rng.range(9, 15)) { const zz = zc + rng.range(-1.2, 1.2), y = H(x, zz), r = rng.range(0.85, 1.1);
      const hgt = rng.range(1.3, 1.7), lx = rng.range(-0.12, 0.12), lz = rng.range(-0.12, 0.12), fresh = rng.range(0, 0.12); let pr = r * 0.95, py = y - 0.15;
      for (const [f, rr, lt] of [[0.35, 0.98, 0.86], [0.62, 0.86, 0.96], [0.82, 0.62, 1.05], [0.95, 0.34, 1.12]]) { const ny = y + hgt * f, nr = r * rr; gb.tint = [(0.95 + fresh) * lt, (0.86 + fresh) * lt, 0.58 * lt]; gb.cyl('roofThatch', x + lx * f, zz + lz * f, (pr + nr) / 2, py, ny, 9, 8, 8); pr = nr; py = ny; }
      gb.cone('roofThatch', x + lx, zz + lz, pr, py, hgt * 0.12, 9, 8); gb.tint = null; } } // haycocks in rows, rounded and leaning a little: the meads were mown in July
    for (const zb of [beds[0] + 6, beds[3] + 6, beds[6] + 6]) { const x = M.xd + 0.5, y = H(x, zb); near.setXf(x, zb, Math.PI / 2, y); B(near, -1.6, 0.05, -0.35, 1.6, 0.16, 0.35, 'wood'); near.xf = null; } // plank footbridges over the main drain
    // pollard willows along the main drain, a footbridge of planks over it where the path from the drowner's hut goes
    for (let z = M.z0; z < M.z1; z += rng.range(11, 17)) { const x = M.xd - 3.5 + rng.range(-0.6, 0.6); fl.willow.push([x, H(x, z) - 0.15, z, rng.range(0.55, 0.75)]); cols.push({ x0: x - 0.35, z0: z - 0.35, x1: x + 0.35, z1: z + 0.35, y0: H(x, z) - 1, y1: H(x, z) + 4 }); }
  }
  // the fair: booths in rows along the lanes where they meet, their awnings striped; carts drawn up; sacks and crates
  { for (const [a, b, gp] of YB.rows) { const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, ang = Math.atan2(ux, uz);
    for (const side of [-1, 1]) { let lastTent = true; for (let t = 6; t < len - 2;) { let kind = rng.pick(['booth', 'booth', 'booth', 'trestle', 'tent']); if (kind === 'tent' && lastTent) kind = 'booth'; lastTent = kind === 'tent'; const wdt = kind === 'tent' ? rng.pick([3, 4]) : rng.pick([3, 4, 4, 5]), hw = wdt / 2; t += hw;
      if (rng.chance(gp)) { t += hw + rng.range(2, 6); continue; } // (gaps between the booths)
      const off = (kind === 'tent' ? 5.2 : 4.4) + rng.range(0, 0.5), cx = a[0] + ux * t - uz * side * off, cz = a[1] + uz * t + ux * side * off, fa = ang + (side > 0 ? Math.PI / 2 : -Math.PI / 2), [lo] = minH(cx, cz, ang, hw + 0.3, 1.8); gb.setXf(cx, cz, fa + rng.range(-0.05, 0.05), lo);
      if (kind === 'tent') { const k = rng.chance(0.15) ? 'stallA' : 'sail', tt = rng.range(0.88, 1.02), np = Math.max(2, Math.round(wdt / 1.4));
        for (let q = 0; q < np; q++) { const a0 = -hw + q * wdt / np, a1 = a0 + wdt / np; gb.tint = [tt * (q % 2 ? 1.0 : 1.08), tt * (q % 2 ? 0.93 : 1.0), tt * (q % 2 ? 0.78 : 0.85)]; gb.quad4(k, [a0, 0, -1.8], [a1, 0, -1.8], [a1, 2.55, -0.05], [a0, 2.55, -0.05], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0.6, -1]); gb.quad4(k, [a1, 0, 1.8], [a0, 0, 1.8], [a0, 2.55, 0.05], [a1, 2.55, 0.05], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0.6, 1]); } gb.tint = [tt, tt, tt * 0.94];
        B(gb, -hw - 0.25, 2.55, -0.05, hw + 0.25, 2.65, 0.05, 'woodDark'); // the ridge pole
        for (const [px, pz] of [[-hw - 0.8, -2.6], [hw + 0.8, -2.6], [-hw - 0.8, 2.6], [hw + 0.8, 2.6]]) { const ex = Math.sign(px) * (hw + 0.2); gb.quad4('woodDark', [ex, 2.6, -0.02], [ex, 2.6, 0.02], [px, 0.2, pz + 0.02], [px, 0.2, pz - 0.02], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]); gb.quad4('woodDark', [px, 0.2, pz - 0.02], [px, 0.2, pz + 0.02], [ex, 2.6, 0.02], [ex, 2.6, -0.02], [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]); } // guy ropes
        gb.tri(k, [-hw, 0, -1.8], [-hw, 2.6, 0], [-hw, 0, 1.8], [0, 0], [0.5, 1], [1, 0], [-1, 0, 0]); gb.tri(k, [hw, 0, 1.8], [hw, 2.6, 0], [hw, 0, -1.8], [0, 0], [0.5, 1], [1, 0], [1, 0, 0]); gb.tint = null; for (const px of [-hw + 0.08, hw - 0.08]) B(gb, px - 0.05, -0.2, -0.05, px + 0.05, 2.55, 0.05, 'woodDark');
        near.setXf(gb.xf.x, gb.xf.z, gb.xf.ang, lo); for (const [px, pz] of [[-hw - 0.8, -2.6], [hw + 0.8, -2.6], [-hw - 0.8, 2.6], [hw + 0.8, 2.6]]) B(near, px - 0.05, -0.1, pz - 0.05, px + 0.05, 0.25, pz + 0.05, 'wood'); near.xf = null; } // (its pegs)
      else { B(gb, -hw + 0.1, -0.3, -0.9, hw - 0.1, 0.95, -0.2, { side: 'wood', top: 'wood' }, 2, 2);
        if (kind === 'booth') { for (const px of [-hw, hw - 0.12]) for (const pz of [-1.3, 1.2]) B(gb, px, -0.3, pz, px + 0.12, 2.5, pz + 0.12, 'woodDark'); const k = rng.pick(['stallA', 'stallB', 'stallC']);
          gb.quad4(k, [-hw - 0.3, 2.3, -1.7], [hw + 0.3, 2.3, -1.7], [hw + 0.3, 2.75, 1.6], [-hw - 0.3, 2.75, 1.6], [0, 0], [1, 0], [1, 1], [0, 1], [0, 1, 0]); gb.tint = [0.68, 0.66, 0.64]; gb.quad4(k, [-hw - 0.3, 2.75, 1.6], [hw + 0.3, 2.75, 1.6], [hw + 0.3, 2.3, -1.7], [-hw - 0.3, 2.3, -1.7], [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]); gb.tint = null; } // (the awning's underside, its stripes in shadow)
        // the goods: sacks of wool, cheeses, crocks, bolts of cloth
        for (let gx = -hw + 0.5; gx < hw - 0.5; gx += rng.range(0.45, 0.8)) { const g = rng.int(0, 3), [cx3, cz3] = xfP(gb.xf, gx, -0.55); // wool sacks, cheeses, crocks, bolts of cloth
          if (g === 0) { near.tint = [0.85, 0.72, 0.55]; near.setXf(gb.xf.x, gb.xf.z, gb.xf.ang, lo); B(near, gx - 0.22, 0.95, -0.75, gx + 0.22, 1.35, -0.35, 'cloth'); near.xf = null; }
          else if (g === 1) { near.tint = [1.3, 1.1, 0.55]; near.cyl('fBarley', cx3, cz3, 0.17, lo + 0.95, lo + 1.08, 7, 1, 1); }
          else if (g === 2) { near.tint = [0.95, 0.7, 0.6]; near.cyl('roofRed', cx3, cz3, 0.13, lo + 0.95, lo + 1.25, 6, 1, 1); }
          else { near.tint = null; near.setXf(gb.xf.x, gb.xf.z, gb.xf.ang, lo); B(near, gx - 0.3, 0.95, -0.8, gx + 0.3, 1.1, -0.35, rng.pick(['bannerRed', 'roofBlue', 'stallB'])); near.xf = null; } }
        near.tint = null;
        for (let k = 0; k < rng.int(1, 3); k++) { const sx = rng.range(-hw + 0.3, hw - 0.6); B(near, sx, -0.1, 0.5, sx + 0.55, 0.5, 1.0, { side: 'wood', top: 'woodDark' }); } }
      gb.xf = null; col(cx, cz, ang, hw + 0.2, 1.7, lo - 1, lo + 1.0); t += hw + (kind === 'tent' ? rng.range(2.5, 4) : rng.range(0.4, 1.3)); } } }
    // a cookfire by the fair house: a ring of stones, a tripod and its pot
    { const [x, z] = YB.cookfire, y = H(x, z); for (let k = 0; k < 9; k++) { const a2 = k / 9 * 6.28; B(near, x + Math.cos(a2) * 0.9 - 0.16, y - 0.1, z + Math.sin(a2) * 0.9 - 0.14, x + Math.cos(a2) * 0.9 + 0.16, y + 0.2, z + Math.sin(a2) * 0.9 + 0.14, 'stone'); }
      for (let k = 0; k < 3; k++) { const a2 = k / 3 * 6.28; near.quad4('woodDark', [x + Math.cos(a2) * 1.1, y, z + Math.sin(a2) * 1.1], [x + Math.cos(a2) * 1.1 + 0.08, y, z + Math.sin(a2) * 1.1], [x + 0.04, y + 1.7, z], [x - 0.04, y + 1.7, z], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0, 1]); }
      near.cyl('iron', x, z, 0.3, y + 0.45, y + 0.85, 8, 1, 1); col(x, z, 0, 1, 1, y - 1, y + 0.3); (L.smoke = L.smoke || []).push({ x, y: y + 1.2, z, dark: false }); }
    const cart = (x, z, ang, tipped) => { const [y] = minH(x, z, ang, 1, 1.8); gb.setXf(x, z, ang, y + (tipped ? 0.0 : 0.1));
      B(gb, -0.9, 0.55, -1.7, 0.9, 0.7, 1.7, { side: 'woodDark', top: 'wood' }); for (const sx of [-0.92, 0.92]) B(gb, sx - 0.05, 0.7, -1.7, sx + 0.05, 1.05, 1.7, 'woodDark');
      for (const sx of [-0.25, 0.25]) B(gb, sx - 0.06, tipped ? 0.05 : 0.6, -4.2, sx + 0.06, tipped ? 0.15 : 0.7, -1.7, 'woodDark');
      for (const sx of [-1.05, 1.05]) B(gb, sx - 0.07, 0, -0.6, sx + 0.07, 1.15, 0.6, 'woodDark');
      gb.xf = null; col(x, z, ang, 1.1, 1.9, y - 1, y + 1.2); };
    for (const pth of YB.paths) { const P2 = smoothLine(pth, 2); gb.tint = [1.05, 1.0, 0.92]; drapeStrip(gb, 'rDirt', P2, 1.6, { lift: 0.06 }); drapeFeather(gb, 'rDirtF', P2, 1.6, 0.6, { seed: 71 }); gb.tint = null; } // trodden paths between the pens, the booths and the fair house
    for (const [x, z, a, tp] of YB.carts) cart(x, z, a, tp);
    for (let k = 0; k < 50; k++) { const t = rng.next(), x = lerp(34, 40, t) + rng.range(-1.1, 1.1), z = lerp(60, 74, t) + rng.range(-0.8, 0.8); fl.sheep.push([x, H(x, z) - 0.05, z, rng.range(0.85, 1.0)]); } // a drove of ewes coming in along Fernby's lane
    // the fair's pole by the crossing of the ways, its flag up while the fair is open
    { const [x, z] = YB.pole, y = H(x, z); B(gb, -0.14 + x, y - 0.5, -0.14 + z, 0.14 + x, y + 8.5, 0.14 + z, 'woodDark'); col(x, z, 0, 0.2, 0.2, y - 1, y + 8.5); (L.flags = L.flags || []).push({ x: x + 0.15, y: y + 7.4, z, ang: 0.3, w: 2.2, h: 1.2 }); }
  }
  // the pens: rows of hurdles, back to back with alleys between, most of them full
  { const P = YB.pens, rows = [], hurd = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, y = H(mx, mz);
      near.setXf(mx, mz, ang, y); for (let t = -len / 2; t <= len / 2 + 0.01; t += len / 2) B(near, -0.045, -0.2, t - 0.045, 0.045, 0.98, t + 0.045, 'woodDark'); if (len > 1.2) { const g = rng.chance(0.2) ? 0.35 : 0; B(near, -0.03, 0.12, -len / 2 + 0.05, 0.03, 0.88, len / 2 - 0.05 - g, 'roofThatch'); } near.xf = null; // (a woven hazel hurdle between its stakes, a gap here and there)
      col(mx, mz, ang, 0.08, len / 2, y - 1, y + 1.05); };
    near.tint = [0.5, 0.43, 0.34]; // (hurdles of woven hazel, weathered grey-brown)
    const blocks = []; // (blocks of 2 to 3 pens across and 3 to 4 deep, each its own size and set at a slant, wherever they clear the bank's inner foot and the lanes)
    for (const G of [P, ...(P.more || [])]) for (let bz = G.z0; bz < G.z1; bz += rng.range(9, 13)) for (let bx = G.x0; bx < G.x1 - 6; bx += rng.range(9.5, 12)) { if (rng.chance(0.12)) continue;
      const ni = rng.int(2, 3), nj = rng.int(3, 4), pw = rng.range(3.2, 4.2), pd = rng.range(2.6, 3.4), a = rng.range(-0.16, 0.16), wdt = ni * pw, dep = nj * pd; let ok = bx + wdt <= G.x1 + 1 && bz + dep <= G.z1 + 2;
      for (let z = bz - 2; z <= bz + dep + 2.01 && ok; z += 2) if (bx - 1 < YB.dX(z) + 18) ok = false; if (ok) blocks.push([bx + rng.range(0, 1), bz + rng.range(0, 1), ni, nj, pw, pd, a, G === P ? 0.25 : 0.1]); }
    for (const [bx, bz, ni, nj, pw, pd, a, empty] of blocks) { const ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [bx + u * ca + v * sa, bz - u * sa + v * ca];
      for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const u = i * pw, v = j * pd, h2 = (u0, v0, u1, v1) => { const [x0, z0] = at(u0, v0), [x1, z1] = at(u1, v1); hurd(x0, z0, x1, z1); };
        h2(u, v, u + pw, v); if (j === nj - 1) h2(u, v + pd, u + pw, v + pd); h2(u, v, u, v + pd); if (i === ni - 1) h2(u + pw, v, u + pw, v + pd);
        const r0 = rng.next(); if (r0 < empty) continue; const n = r0 < empty + 0.12 ? rng.int(1, 2) : rng.int(9, 14), cl = rng.int(1, 3), cs = []; for (let q = 0; q < cl; q++) cs.push([rng.range(0.9, pw - 0.9), rng.range(0.8, pd - 0.8)]); // (a quarter empty, some with a sheep or two, the rest packed)
        for (let k = 0; k < n; k++) { const [cu, cv] = cs[k % cl], [sx, sz] = at(u + clamp(cu + rng.range(-0.9, 0.9), 0.35, pw - 0.35), v + clamp(cv + rng.range(-0.7, 0.7), 0.35, pd - 0.35)); fl.sheep.push([sx, H(sx, sz) - 0.05, sz, rng.range(0.85, 1.02)]); } } }
    { const [rx, rz, rr] = YB.saleRing; for (let k = 0; k < 14; k++) { if (k === 3) continue; const a0 = k / 14 * 6.283, a1 = (k + 1) / 14 * 6.283; hurd(rx + Math.cos(a0) * rr, rz + Math.sin(a0) * rr, rx + Math.cos(a1) * rr, rz + Math.sin(a1) * rr); } // a sale ring of hurdles, its gap to the lane
      for (let k = 0; k < 7; k++) { const sx = rx + rng.range(-2, 2), sz = rz + rng.range(-2, 2); fl.sheep.push([sx, H(sx, sz) - 0.05, sz, rng.range(0.9, 1.02)]); } }
    near.tint = null;
    for (let k = 0; k < 5; k++) { const x = YB.trough.x + 1 + k * 0.5, z = YB.trough.z + 12, y = H(x, z); near.tint = [1.05, 1.0, 0.92]; for (const hy of [0.15, 0.45, 0.75]) B(near, x, y + hy, z - 1.3, x + 0.05, y + hy + 0.11, z + 1.3, 'roofThatch'); near.tint = null; } // spare hurdles leant together
    { const hx2 = YB.trough.x + 1, hz2 = YB.trough.z - 12, y = H(hx2, hz2); gb.tint = [0.95, 0.84, 0.58]; gb.cyl('roofThatch', hx2, hz2, 1.6, y - 0.2, y + 0.5, 9, 8, 8); gb.cone('roofThatch', hx2, hz2, 1.6, y + 0.5, 0.7, 9, 8); gb.tint = null; } // a loose heap of hay for the pens
  }
  // the trough at the foot of the bank's inner face, fed by a spout let through the bank from the carrier
  { const x = YB.trough.x, z = YB.trough.z, y = H(x, z); B(gb, x - 0.7, y - 0.3, z - 4.5, x + 0.7, y + 0.75, z + 4.5, { side: 'wood', top: 'wood' }); gb.box(x - 0.55, y + 0.62, z - 4.3, x + 0.55, y + 0.66, z + 4.3, 'water', 2, 2); col(x, z, 0, 0.75, 4.5, y - 1, y + 0.75);
    const sy = y + 2.1; let sx = x - 1; while (sx > x - 5 && H(sx, z) < sy + 0.3) sx -= 0.5; B(gb, sx - 0.4, sy - 0.12, z - 0.12, x - 0.3, sy + 0.12, z + 0.12, 'woodDark'); /* (let out of the bank's face) */ near.quad4('wStream', [x - 0.35, sy - 0.1, z - 0.08], [x - 0.35, sy - 0.1, z + 0.08], [x - 0.25, y + 0.66, z + 0.08], [x - 0.25, y + 0.66, z - 0.08], [0, 0], [0.1, 0], [0.1, 1], [0, 1], [1, 0, 0]); }
  // the fair house: an upper room on posts, where the steward keeps the book and the fair's court sits; open beneath for the corn and the wool
  { const F = YB.fairhouse, hx = 6.5, hz = 3.4, [lo, hi] = minH(F.x, F.z, F.ang, hx, hz), y = lo; gb.setXf(F.x, F.z, F.ang, y);
    B(gb, -hx - 0.2, -0.6, -hz - 0.2, hx + 0.2, Math.max(0.1, hi - lo + 0.1), hz + 0.2, { side: 'stone', top: 'flag' }, 2, 2); const f0 = Math.max(0.1, hi - lo + 0.1);
    for (const px of [-hx, -hx / 3, hx / 3, hx]) for (const pz of [-hz, hz]) B(gb, px - 0.18, f0, pz - 0.18, px + 0.18, f0 + 2.6, pz + 0.18, 'woodDark');
    B(gb, -hx - 0.3, f0 + 2.6, -hz - 0.3, hx + 0.3, f0 + 2.9, hz + 0.3, { side: 'woodDark', top: 'wood', bottom: 'wood' });
    B(gb, -hx - 0.25, f0 + 2.9, -hz - 0.25, hx + 0.25, f0 + 5.4, hz + 0.25, { side: 'timber', top: null }, 3.2, 2.5);
    for (const px of [-4.5, -1.5, 1.5, 4.5]) { gb.quad4('winB', [px - 0.5, f0 + 3.6, hz + 0.27], [px + 0.5, f0 + 3.6, hz + 0.27], [px + 0.5, f0 + 4.6, hz + 0.27], [px - 0.5, f0 + 4.6, hz + 0.27], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0, 1]); gb.quad4('winB', [px + 0.5, f0 + 3.6, -hz - 0.27], [px - 0.5, f0 + 3.6, -hz - 0.27], [px - 0.5, f0 + 4.6, -hz - 0.27], [px + 0.5, f0 + 4.6, -hz - 0.27], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0, -1]); }
    hallRoof(gb, 'roofThatch', -hx - 0.7, -hz - 0.7, hx + 0.7, hz + 0.7, f0 + 5.4, 3.0);
    for (let k = 0; k < 9; k++) B(gb, hx + 0.4 + k * 0.32, -0.3, -0.7, hx + 0.72 + k * 0.32, f0 + 2.9 - k * 0.32, 0.7, 'wood'); // the stair up to the room
    gb.xf = null; const fx = F.x, fz = F.z; for (const px of [-hx, -hx / 3, hx / 3, hx]) for (const pz of [-hz, hz]) { const [wx, wz] = xfP(makeXf(fx, fz, F.ang), px, pz); col(wx, wz, 0, 0.22, 0.22, y - 1, y + f0 + 2.6); }
    col(fx, fz, F.ang, hx + 0.3, hz + 0.3, y + f0 + 2.6, y + f0 + 8); }
  // the alehouse by the north gate, where the road comes down off the bank
  const house = (x, z, ang, spec, r) => { const hx = spec.hx || 4.5, hz = spec.hz || 3.5, [lo, hi] = minH(x, z, ang, hx + 0.1, hz + 0.1); gb.setXf(x, z, ang, lo);
    makeBuilding(L.area, gb, r, { fp: { x0: -hx, z0: -hz, x1: hx, z1: hz }, stories: spec.stories || 1, style: spec.style || r.pick(['timber2', 'timber2', 'stone']), roof: 'gable', roofKey: spec.roof || (r.chance(0.9) ? 'roofThatch' : 'roofSlate'), roofTint: [0.8, 0.72, 0.6], doorT: 0.5, h: spec.h, found: hi - lo + 0.6, chimney: 0.9, wealth: spec.wealth ?? 0.8 });
    gb.xf = null;
    const [gx, gz] = xfP(makeXf(x, z, ang), 0, -hz - 6.5); if (spec.garden !== false && r.chance(0.75)) drapePatch(gb, r.chance(0.5) ? 'fGreens' : 'fPlowed', makeXf(gx, gz, ang), -hx, -3, hx, 3, { cell: 3, lift: 0.05, uvFrame: true }); };
  { const A = YB.alehouse; house(A.x, A.z, A.ang, { hx: 5.5, hz: 3.8, stories: 2, style: 'timber2', roof: 'roofThatch', garden: false }, new RNG(5601));
    const [sx, sz] = xfP(makeXf(A.x, A.z, A.ang), 2.2, 4.4), sy = H(sx, sz); B(gb, sx - 0.06, sy - 0.2, sz - 0.06, sx + 0.06, sy + 3.2, sz + 0.06, 'woodDark'); near.setXf(sx, sz, A.ang, sy); near.quad4('sign_tavern', [-0.5, 2.0, 0.1], [0.5, 2.0, 0.1], [0.5, 3.0, 0.1], [-0.5, 3.0, 0.1], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0, 1]); near.quad4('sign_tavern', [0.5, 2.0, 0.08], [-0.5, 2.0, 0.08], [-0.5, 3.0, 0.08], [0.5, 3.0, 0.08], [0, 0], [1, 0], [1, 1], [0, 1], [0, 0, -1]); near.xf = null;
    for (let k = 0; k < 2; k++) { const [bx, bz] = xfP(makeXf(A.x, A.z, A.ang), -2 + k * 4, 6.2), by = H(bx, bz); B(near, bx - 0.9, by - 0.1, bz - 0.25, bx + 0.9, by + 0.45, bz + 0.25, 'wood'); } }
  // the drowner's cottage by the pool, the two farms, the villages that share the fair
  house(YB.drowner.x, YB.drowner.z, YB.drowner.ang, { hx: 3.4, hz: 2.8, style: 'timber2', roof: 'roofThatch' }, new RNG(5602));
  YB.farms.forEach((F, k) => { const r = new RNG(5610 + k); house(F.x, F.z, F.ang, { hx: 5, hz: 3.6, stories: 2, wealth: 1 }, r); const [bx, bz] = xfP(makeXf(F.x, F.z, F.ang), 13, 4); house(bx, bz, F.ang + Math.PI / 2, { hx: 7, hz: 4, style: 'timber2', roof: 'roofThatch', garden: false, wealth: 0.5, h: 4.8 }, r);
    for (let q = 0; q < 2; q++) { const [hx2, hz2] = xfP(makeXf(F.x, F.z, F.ang), -10 - q * 6, 10), y = H(hx2, hz2); gb.cyl('roofThatch', hx2, hz2, 2.2, y - 0.3, y + 2.4, 9, 3, 2); gb.cone('roofThatch', hx2, hz2, 2.35, y + 2.4, 1.7, 9, 3); cols.push({ x0: hx2 - 2.2, z0: hz2 - 2.2, x1: hx2 + 2.2, z1: hz2 + 2.2, y0: y - 1, y1: y + 4 }); } }); // ricks of hay by the farm
  for (const V of YB.villages) { const r = new RNG(5700 + V.n), road = YB.ways[0].P;
    for (let k = 0; k < V.n; k++) { const a = k / V.n * Math.PI * 2 + r.range(-0.2, 0.2), rr = (V.n > 6 ? 46 : 26) + r.range(-8, 14); let x = V.x + Math.cos(a) * rr, z = V.z + Math.sin(a) * rr * 0.75;
      if (L.rD[L.at(clamp(Math.round((x + L.R) / L.C), 0, L.N - 1), clamp(Math.round((z + L.R) / L.C), 0, L.N - 1))] < 26 || L.best[L.at(clamp(Math.round((x + L.R) / L.C), 0, L.N - 1), clamp(Math.round((z + L.R) / L.C), 0, L.N - 1))] < 5) continue;
      house(x, z, Math.atan2(V.x - x, V.z - z) + Math.PI + r.range(-0.3, 0.3), { stories: r.chance(0.25) ? 2 : 1 }, r); }
    if (V.church) { const [cx, cz] = V.church, ang = 0.1, [lo, hi] = minH(cx, cz, ang, 9, 4); gb.setXf(cx, cz, ang, lo);
      makeBuilding(L.area, gb, r, { fp: { x0: -8, z0: -3.6, x1: 8, z1: 3.6 }, stories: 1, h: 5.4, style: 'stone', roof: 'gable', roofKey: 'roofSlate', doorT: 0.2, found: hi - lo + 0.6, wealth: 1.2 }); gb.xf = null;
      const [tx, tz] = xfP(makeXf(cx, cz, ang), -10.2, 0), [tlo] = minH(tx, tz, ang, 2.8, 2.8); gb.setXf(tx, tz, ang, tlo); gb.tint = [1.02, 0.98, 0.9]; B(gb, -3.4, -0.8, -3.4, 3.4, 2.2, 3.4, { side: 'stone', top: 'stone' }, 2, 2); B(gb, -3.0, 2.2, -3.0, 3.0, 18.0, 3.0, { side: 'stone', top: 'stone' }, 2, 2); B(gb, -3.15, 18.0, -3.15, 3.15, 18.4, 3.15, 'stone');
      for (const [fx2, fz2, nx2] of [[0, 3.02, [0, 0, 1]], [0, -3.02, [0, 0, -1]]]) gb.quad4('doorDark', [-0.7, 15.4, fz2], [0.7, 15.4, fz2], [0.7, 17.3, fz2], [-0.7, 17.3, fz2], [0, 0], [1, 0], [1, 1], [0, 1], nx2); // the belfry's openings
      for (const fx3 of [3.02, -3.02]) gb.quad4('doorDark', [fx3, 15.4, 0.7], [fx3, 15.4, -0.7], [fx3, 17.3, -0.7], [fx3, 17.3, 0.7], [0, 0], [1, 0], [1, 1], [0, 1], [Math.sign(fx3), 0, 0]);
      gb.tint = null; hallRoof(gb, 'roofSlate', -3.2, -3.2, 3.2, 3.2, 18.4, 4.6); gb.xf = null; col(tx, tz, ang, 3.4, 3.4, tlo - 1, tlo + 23); }
    // the closes round the village: small hedged fields for the house cows and the horses, gates where the ways go through; an orchard
    const closes = YB.closes = YB.closes || [];
    for (let k = 0; k < (V.n > 6 ? 7 : 4); k++) { const a = k / (V.n > 6 ? 7 : 4) * 6.28 + r.range(-0.25, 0.25), d = (V.n > 6 ? 112 : 78) + r.range(-10, 14), cx = V.x + Math.cos(a) * d, cz = V.z + Math.sin(a) * d * 0.85, hx = r.range(26, 42), hz = r.range(20, 32), ca = a + r.range(-0.3, 0.3), xf = makeXf(cx, cz, ca);
      const ki = L.at(clamp(Math.round((cx + L.R) / L.C), 0, L.N - 1), clamp(Math.round((cz + L.R) / L.C), 0, L.N - 1)); if (L.rD[ki] < L.rW[ki] + hx || Math.max(Math.abs(cx), Math.abs(cz)) > L.R - 50) continue;
      const cs = [[-hx, -hz], [hx, -hz], [hx, hz], [-hx, hz]].map(([a2, b2]) => xfP(xf, a2, b2)), ch = cs.concat([[cx, cz]]).map(([a2, b2]) => L.heightAt(a2, b2)); if (Math.max(...ch) - Math.min(...ch) > 12) continue; // (no close laid up a hillside: its hedges would ride over the brow)
      closes.push({ xf, hx, hz });
      for (let e = 0; e < 4; e++) { const [ax, az] = cs[e], [bx, bz] = cs[(e + 1) % 4], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 6); for (let q = 0; q < n; q++) { const x0 = lerp(ax, bx, q / n), z0 = lerp(az, bz, q / n), x1 = lerp(ax, bx, (q + 1) / n), z1 = lerp(az, bz, (q + 1) / n), kk = L.at(clamp(Math.round(((x0 + x1) / 2 + L.R) / L.C), 0, L.N - 1), clamp(Math.round(((z0 + z1) / 2 + L.R) / L.C), 0, L.N - 1)); if (L.best[kk] < 4 || L.rD[kk] < L.rW[kk] + 4) continue; hedge(x0, z0, x1, z1, r); if (r.chance(0.07)) fl[r.pick(['oak0', 'oak1', 'thorn'])].push([x0, L.heightAt(x0, z0) - 0.15, z0, r.range(0.8, 1.05)]); } }
      if (r.chance(0.6)) for (let q = 0; q < r.int(2, 6); q++) { const [sx, sz] = xfP(xf, r.range(-hx + 4, hx - 4), r.range(-hz + 4, hz - 4)); fl.sheep.push([sx, L.heightAt(sx, sz) - 0.05, sz, r.range(0.85, 1.05)]); } }
    { const a = r.range(0, 6.28), ox = V.x + Math.cos(a) * (V.n > 6 ? 62 : 40), oz = V.z + Math.sin(a) * (V.n > 6 ? 62 : 40), xf = makeXf(ox, oz, a); for (let i = -2; i <= 2; i++) for (let j = -1; j <= 2; j++) { const [tx, tz] = xfP(xf, i * 6 + r.range(-0.5, 0.5), j * 6 + r.range(-0.5, 0.5)), kk = L.at(clamp(Math.round((tx + L.R) / L.C), 0, L.N - 1), clamp(Math.round((tz + L.R) / L.C), 0, L.N - 1)); if (L.best[kk] < 3 || L.rD[kk] < L.rW[kk] + 3) continue; fl[r.pick(['oak2', 'oak1'])].push([tx, L.heightAt(tx, tz) - 0.15, tz, r.range(0.42, 0.55)]); } } // (an orchard: low, round-headed trees in rows)
    drapeDisc(gb, 'gGrass', V.x, V.z, V.n > 6 ? 16 : 9, { segs: 18, rings: 3, lift: 0.04 }); }
  { const [sx, sz] = YB.clump, path = smoothLine([[sx - 66, sz - 32], [sx - 42, sz - 26], [sx - 50, sz - 16], [sx - 26, sz - 10], [sx - 32, sz - 2], [sx - 10, sz - 1], [sx - 3, sz]], 2); // a path zigzagging up the coombe's south side to the clump, worn to the chalk
    gb.tint = [1.18, 1.15, 1.04]; drapeStrip(gb, 'gSand', path, 1.9, { lift: 0.07 }); drapeFeather(gb, 'rDirtF', path, 1.9, 0.7, { seed: 63 }); gb.tint = null; }
  { const [px, pz, pr] = YB.dewpond, y = H(px, pz) + 0.55; gb.tint = [0.75, 0.86, 0.9]; gb.disc('water', px, y, pz, pr * 0.82, 16, 3); gb.tint = null; } // the dew pond's water
  // the fields: furlongs of strips, each strip its own crop, grass baulks between; the open fields of the villages round about
  yarnFields(L, gb, fl);
  // hedges along the lanes to the farms and Holley, and round the closes by the villages
  { const P = YB.ways[0].P.filter(([x]) => x < -300 && x > -450); for (const side of [-1, 1]) { const E = offsetLine(P, side * 4.6); for (let k = 1; k < E.length; k += 2) { const [ax, az] = E[k - 1], [bx, bz] = E[Math.min(E.length - 1, k + 1)], kk = L.at(clamp(Math.round((ax + L.R) / L.C), 0, L.N - 1), clamp(Math.round((az + L.R) / L.C), 0, L.N - 1)); if (L.rD[kk] < L.rW[kk] + 12) continue; hedge(ax, az, bx, bz, rng); } } } // the last of the road into Stanhollow, between hedges
  for (const id of ['eastfarm', 'westfarm', 'holley', 'fernby', 'fair']) { const P = YB.ways.find(w => w.id === id).P; for (const side of [-1, 1]) { const E = offsetLine(P, side * 4.2); for (let k = 1; k < E.length; k += 2) { const [ax, az] = E[k - 1], [bx, bz] = E[Math.min(E.length - 1, k + 1)]; if (YB.inMead(ax, az, 6) || yarnCourt(ax, az, 20) || L.bridges.some(b => Math.hypot(ax - b.x, az - b.z) < b.half + 50) || (id === 'fair' && ax > -170) || (id === 'fernby' && az < 170) || (id === 'holley' && ax < 190)) continue; if (L.rD[L.at(clamp(Math.round((ax + L.R) / L.C), 0, L.N - 1), clamp(Math.round((az + L.R) / L.C), 0, L.N - 1))] < 14) continue; hedge(ax, az, bx, bz, rng); } } }
}
// the open fields: round each village its furlongs, blocks of strips lying this way and that, a grass headland between them; each strip its
// own crop. The downs stay sheep-walk, the valley floor meadow and pasture, the fort's ground open
function yarnFields(L, gb, fl) {
  YB.furlongs = []; const rng = new RNG(5801), crops = [['fWheat', 0.3], ['fBarley', 0.22], ['fPlowed', 0.16], ['fGreens', 0.06], ['fMeadow', 0.26]], pick = () => { let r = rng.next(); for (const [k, p] of crops) { if (r < p) return k; r -= p; } return 'fWheat'; };
  const free = (x, z) => { const i = clamp(Math.round((x + L.R) / L.C), 0, L.N - 1), j = clamp(Math.round((z + L.R) / L.C), 0, L.N - 1), k = L.at(i, j);
    if (L.rD[k] < L.rW[k] + 18 || L.best[k] < 9 || yarnWood(x, z) > 0.2 || YB.inMead(x, z, 10)) return false;
    if (yarnCourt(x, z, 30)) return false;
    { const sl = Math.hypot(yarnBroad(x + 6, z) - yarnBroad(x - 6, z), yarnBroad(x, z + 6) - yarnBroad(x, z - 6)) / 12; if (sl > 0.11) return false; } // (no plough up the scarp)
    if (Math.abs(x - yarnRiverX(z)) < 70) return false; // (the river's own meadow)
    for (const V of YB.villages) if (Math.hypot(x - V.x, z - V.z) < (V.n > 6 ? 75 : 45)) return false;
    for (const F of YB.farms) if (Math.hypot(x - F.x, z - F.z) < 28) return false;
    for (const Cl of YB.closes || []) { const dx = x - Cl.xf.x, dz = z - Cl.xf.z, lx = dx * Cl.xf.c - dz * Cl.xf.s, lz = dx * Cl.xf.s + dz * Cl.xf.c; if (Math.abs(lx) < Cl.hx + 8 && Math.abs(lz) < Cl.hz + 8) return false; }
    if (x > YB.scarpFoot(z) + YB.scarpW(z) * 0.9 && Math.hypot(x - 312, z + 214) > 230 && Math.hypot(x - 288, z - 116) > 170) return false; // the downs: sheep-walk, except round Holley and the farm
    return Math.max(Math.abs(x), Math.abs(z)) < L.R - 6; };
  const fields = [[-380, -200, 240], [-165, 345, 190], [320, -250, 210], [300, 200, 150]], done = [];
  for (const [vx, vz, vr] of fields) for (let gz = vz - vr; gz <= vz + vr; gz += 125) for (let gx = vx - vr; gx <= vx + vr; gx += 125) {
    const cx = gx + rng.range(-35, 35), cz = gz + rng.range(-35, 35); if (Math.hypot(cx - vx, cz - vz) > vr || !free(cx, cz) || done.some(([x, z]) => Math.hypot(x - cx, z - cz) < 95)) continue; done.push([cx, cz]);
    const w = rng.range(130, 180), d = rng.range(115, 165), ang = rng.range(-0.5, 0.5) + (rng.chance(0.5) ? Math.PI / 2 : 0), xf = makeXf(cx, cz, ang), sw = rng.range(8, 11), long = d / 2; (YB.furlongs = YB.furlongs || []).push({ xf, w, d });
    for (let s0 = -w / 2; s0 < w / 2 - sw * 0.5; s0 += sw) { const key = pick(), a = s0 + 0.6, b = s0 + sw - 0.6, n = Math.ceil(long * 2 / 6), ok = [];
      for (let q = 0; q <= n; q++) { const t = -long + q * long * 2 / n, [x, z] = xfP(xf, (a + b) / 2, t); ok.push(free(x, z)); }
      let run = null; const flush = () => { if (run && run[1] - run[0] > 14) drapePatch(gb, key, xf, a, run[0], b, run[1], { cell: 4, lift: 0.05 }); run = null; };
      for (let q = 0; q <= n; q++) { const t = -long + q * long * 2 / n; if (ok[q]) { if (!run) run = [t, t]; run[1] = t; } else flush(); } flush(); }
  }
}
// the plants: the hanger and the copses, alder and willow by the river, thorns on the old rampart, an oak or two in the fair field; tufts,
// flowers and weeds in the turf, rushes along the water and in the meads' drains
function yarnPlants(L, fl, cols) {
  const rng = new RNG(5901), R = L.R, H = (x, z) => L.heightAt(x, z);
  const tree = (kind, x, z, s) => { const h = H(x, z); fl[kind].push([x, h - 0.15, z, s]); const def = WILD_KINDS[kind]; if (def[4]) cols.push({ x0: x - 0.35, z0: z - 0.35, x1: x + 0.35, z1: z + 0.35, y0: h - 1, y1: h + def[4] * s }); };
  const blocked = (x, z, r) => { const k = L.at(clamp(Math.round((x + R) / L.C), 0, L.N - 1), clamp(Math.round((z + R) / L.C), 0, L.N - 1)); if (L.rD[k] < L.rW[k] + r * 0.5 + 0.6 || L.best[k] < r) return true; for (const c of cols) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true; return false; };
  const colHash = new SHash(16); for (const c of cols) colHash.add(c, [c.x0, c.z0, c.x1, c.z1]);
  // tors: rock breaking through at the brows of the upper hill, the first of the mountains. Those seen from the fair, the start and the way in
  // (over the woods) are chosen first and made biggest, so the hill shows its rock from the valley
  const tors = [], torNear = (x, z) => tors.some(([tx, tz, r]) => Math.hypot(x - tx, z - tz) < r);
  { const ro = new RNG(5931), cand = [], eyes = [[-10, 0], [-56, -129], [-180, -60]].map(([x, z]) => [x, z, H(x, z) + 1.7]);
    const seen = (x, z, h) => eyes.some(([ex, ez, ey]) => { for (let k = 1; k < 60; k++) { const t = k / 60; const px = ex + (x - ex) * t, pz = ez + (z - ez) * t; if (H(px, pz) + (t < 0.93 && yarnWood(px, pz) > 0.3 ? 16 : 0) > ey + (h + 5 - ey) * t) return false; } return true; }); // (over the ground and the woods)
    for (let z = -330; z <= 330; z += 12) for (let x = 220; x <= 436; x += 12) { const h = H(x, z), sl = Math.hypot(H(x + 6, z) - H(x - 6, z), H(x, z + 6) - H(x, z - 6)) / 12, n = fbm(x / 140, z / 140, 2, 4340);
      if (h > 95 && sl > 0.25 && sl < 0.75 && n > -0.1 && YB.shelves.every(S => Math.hypot(x - S[0], z - S[1]) > S[3] + 40) && !(YB.furlongs || []).some(F => { const dx = x - F.xf.x, dz = z - F.xf.z; return Math.abs(dx * F.xf.c - dz * F.xf.s) < F.w / 2 + 30 && Math.abs(dx * F.xf.s + dz * F.xf.c) < F.d / 2 + 30; }) && yarnWood(x, z) < 0.2 && !blocked(x, z, 16)) { const v = seen(x, z, h); cand.push([sl + n + (v ? 2 : 0), x, z, v]); } }
    cand.sort((a, b) => b[0] - a[0]); const got = [];
    for (const [, x, z, v] of cand) { if (got.length >= 8) break; if (got.some(([gx, gz]) => Math.hypot(x - gx, z - gz) < 80)) continue; got.push([x, z]);
      const gx = H(x + 3, z) - H(x - 3, z), gz = H(x, z + 3) - H(x, z - 3), gl = Math.hypot(gx, gz) || 1, dx = -gx / gl, dz = -gz / gl;
      const put = (bx, bz, s, y) => { const h = y ?? H(bx, bz); boulder(L.gb, 'boulder', bx, h, bz, s, ro); const c = { x0: bx - s * 1.1, z0: bz - s * 1.1, x1: bx + s * 1.1, z1: bz + s * 1.1, y0: h - s, y1: h + s * 0.7 }; cols.push(c); colHash.add(c, [c.x0, c.z0, c.x1, c.z1]); };
      const s0 = v ? ro.range(6.5, 8.5) : ro.range(4, 6), y0 = H(x, z); put(x, z, s0); tors.push([x, z, 3.4 * s0]); // (the tor: a big block, a second leaning on it, two slabs stacked on top; no wood closes round it)
      const a1 = ro.range(0, 6.283), s1 = s0 * ro.range(0.6, 0.8); put(x + Math.cos(a1) * s0 * 0.9, z + Math.sin(a1) * s0 * 0.9, s1);
      put(x + ro.range(-0.12, 0.12) * s0, z + ro.range(-0.12, 0.12) * s0, s0 * ro.range(0.7, 0.8), y0 + s0 * 0.45); put(x + ro.range(-0.15, 0.15) * s0, z + ro.range(-0.15, 0.15) * s0, s0 * ro.range(0.45, 0.55), y0 + s0 * 0.85);
      for (let k = 0, n = ro.int(3, 6); k < n; k++) { const a = ro.range(0, 6.283), r = ro.range(1.4, 2.6) * s0; put(x + Math.cos(a) * r, z + Math.sin(a) * r, ro.range(0.25, 0.45) * s0); }
      for (let k = 0, n = ro.int(6, 12); k < n; k++) { const t = s0 + ro.range(2, 15), w = ro.range(-5, 5), sc = ro.range(0.35, 0.9), bx = x + dx * t - dz * w, bz = z + dz * t + dx * w; put(bx, bz, sc, H(bx, bz) - 0.3 * sc); } } } // (and the clitter fallen from it, within some 15 m downhill, half sunk)
  const near = (x, z, r) => { for (const c of colHash.query(x - r, z - r, x + r, z + r)) if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true; return false; };
  const fieldAt = (x, z) => false; // (the strips are drapes: their crops stand in the texture)
  const dryFace = (k, h) => L.rI[k] >= 0 && L.waters[L.rI[k]].raised && h < L.rL[k] - 1.2; // (the faces of the carrier's bank are dry turf: no reeds or rushes up them)
  const SP = 5;
  for (let z = -R + 2; z < R - 2; z += SP) for (let x = -R + 2; x < R - 2; x += SP) {
    const px = x + rng.range(0, SP), pz = z + rng.range(0, SP), k = L.at(clamp(Math.round((px + R) / L.C), 0, L.N - 1), clamp(Math.round((pz + R) / L.C), 0, L.N - 1)), h = L.H[k];
    if (h < SEA + 1.2) continue;
    const wet = dryFace(k, h) ? 99 : L.rD[k] - L.rW[k];
    if (wet < 1.2) continue;
    if (wet < 4 && rng.chance(0.7)) { fl.reeds.push([px, H(px, pz) - 0.1, pz, rng.range(0.8, 1.2)]); continue; }
    if (rng.chance(0.2 * smoothstep(0.35, 0.65, YB.oldCh(px, pz)))) { fl.reeds.push([px, H(px, pz) - 0.1, pz, rng.range(0.6, 0.9)]); continue; } // (rushes in the old channels)
    const w = yarnWood(px, pz);
    if (w > 0.2 && rng.chance(lerp(0.5, 0.95, smoothstep(0.45, 0.85, w)) * w) && L.best[k] > 4 && !near(px, pz, 3) && !torNear(px, pz)) { // (the canopy closed in the woods' hearts, thinning to their edges)
      const s = (px - YB.scarpFoot(pz)) / YB.scarpW(pz); tree(rng.chance(0.85 * smoothstep(68, 105, h + 22 * fbm(px / 120, pz / 120, 2, 4322))) ? 'pine' : s > 0.18 && s < 1 ? rng.pick(['beech', 'beech', 'oak0', 'oak1', 'oak2']) : wet < 26 ? rng.pick(['willow', 'oak2', 'willow']) : rng.pick(['oak0', 'oak1', 'oak2', 'beech']), px, pz, rng.range(0.75, 1.1)); continue; }
    if (w > 0.2 && rng.chance(0.25 * w)) { fl[rng.chance(0.5) ? 'bush' : 'fern'].push([px, H(px, pz) - 0.1, pz, rng.range(0.7, 1.1)]); continue; }
    if (w > 0.03 && w <= 0.2 && rng.chance(0.45 * w) && L.best[k] > 3 && !near(px, pz, 2.5)) { if (rng.chance(0.3)) tree(rng.pick(['beech', 'oak1', 'thorn']), px, pz, rng.range(0.6, 0.95)); else fl[rng.chance(0.5) ? 'thorn' : 'bush'].push([px, H(px, pz) - 0.1, pz, rng.range(0.6, 1.0)]); continue; } // (scrub and an outlying tree or two at a wood's edge)
  }
  // thorns and an ash or two on the old rampart and in the fair's ground; a few field trees in the hedgerows and on the downs
  for (const [x, z, k] of [[98, 34, 'oak0'], [76, -64, 'oak1']]) if (!near(x, z, 4)) tree(k, x, z, rng.range(0.9, 1.15));
  for (let q = 0; q < 320; q++) { const x = rng.range(-R + 20, R - 20), z = rng.range(-R + 20, R - 20), s = H(x, z); if (s < 46 || yarnWood(x, z) > 0.1 || near(x, z, 3) || blocked(x, z, 3)) continue; // juniper and thorn on the downs, in clumps of a few, in drifts
    if (rng.next() > 0.4 * smoothstep(-0.1, 0.4, fbm(x / 70, z / 70, 2, 5921))) continue;
    for (let c = rng.int(2, 6), m = 0; m < c; m++) { const qx = x + rng.range(-5, 5), qz = z + rng.range(-4, 4); if (near(qx, qz, 1.2) || blocked(qx, qz, 1.5)) continue; if (rng.chance(0.4)) tree('cypress', qx, qz, rng.range(0.26, 0.48)); else fl[rng.chance(0.5) ? 'thorn' : 'bushB'].push([qx, H(qx, qz) - 0.1, qz, rng.range(0.6, 1.0)]); } }
  for (let q = 0; q < 14; q++) { const x = 176 + rng.range(-25, 25), z = -88 + rng.range(-30, 30); if (near(x, z, 2) || blocked(x, z, 2)) continue; if (rng.chance(0.6)) tree('cypress', x, z, rng.range(0.32, 0.5)); else fl.thorn.push([x, H(x, z) - 0.1, z, rng.range(0.6, 0.9)]); } // juniper by the green lane at the edge
  for (let q = 0; q < 12; q++) { const x = 166 + rng.range(-7, 7), z = -52 + rng.range(-5, 5); if (near(x, z, 1.5) || blocked(x, z, 1.5)) continue; if (rng.chance(0.35)) tree('thorn', x, z, rng.range(0.6, 0.85)); else fl[rng.chance(0.5) ? 'thorn' : 'bush'].push([x, H(x, z) - 0.1, z, rng.range(0.8, 1.1)]); } // a thorn clump on the top, behind the coombe's head
  { const [cx, cz] = YB.clump; // a clump of beech on the coombe's rim, as on many a down; gorse and thorn in drifts down the coombe's sides
    for (let k = 0; k < 12; k++) { const a = rng.range(0, 6.28), r = 12 * Math.sqrt(rng.next()), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r * 1.4; if (!near(x, z, 2.5)) tree('beech', x, z, rng.range(0.8, 1.1)); }
    for (let q = 0; q < 900; q++) { const x = rng.range(0, 220), z = rng.range(-140, 140), Cb = YB.coombe; if (Math.abs(z - Cb.axis(x)) > Cb.half(x) * 1.4 || yarnCourt(x, z) || near(x, z, 2) || blocked(x, z, 2)) continue; const sl = Math.hypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4; if (sl < 0.18) continue; if (rng.next() > 0.5 * smoothstep(-0.15, 0.3, fbm(x / 38, z / 38, 2, 5931))) continue; if (rng.chance(0.25)) { for (let q2 = 0; q2 < 6; q2++) { const qx = x + rng.range(-2.5, 2.5), qz = z + rng.range(-2.5, 2.5); fl.bush.push([qx, H(qx, qz) - 0.1, qz, rng.range(1.0, 1.5)]); } } else fl[rng.chance(0.6) ? 'thorn' : 'bush'].push([x, H(x, z) - 0.1, z, rng.range(0.6, 0.95)]); } } // (gorse in clumps of a few metres, thorn between)
  for (const [fx, fz, n, fr] of [[330, -60, 34, 18], [250, 260, 26, 16], [-140, -380, 18], [112, 4, 16, 6], [170, -170, 20, 12], [118, -32, 20, 10]]) for (let k = 0; k < n; k++) { const a = rng.range(0, 6.28), r = (fr || 30) * Math.sqrt(rng.next()), x = fx + Math.cos(a) * r * 1.4, z = fz + Math.sin(a) * r; if (blocked(x, z, 1) || near(x, z, 1) || YB.slope(x, z) > 0.36) continue; fl.sheep.push([x, H(x, z) - 0.05, z, rng.range(0.85, 1.05)]); } // flocks on the downs and the river meadow
  // thorn and gorse on the crowns of the swells, so the eye finds them; thorn, elder and the odd willow along the foot of the carrier's bank and in its notches
  const inFurlong = (x, z) => (YB.furlongs || []).some(F => { const dx = x - F.xf.x, dz = z - F.xf.z, lx = dx * F.xf.c - dz * F.xf.s, lz = dx * F.xf.s + dz * F.xf.c; return Math.abs(lx) < F.w / 2 + 4 && Math.abs(lz) < F.d / 2 + 4; });
  const ci = L.waters.findIndex(W => W.raised);
  { const C = YB.carrier.P; for (let q = 1; q < C.length; q++) { const [ax, az] = C[q - 1], [bx, bz] = C[q]; if (Math.abs(az) < 150 || !rng.chance(0.24)) continue; // (thorn here and there along the leat's lip)
    const l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l, nz = (bx - ax) / l, o = rng.range(5.5, 8), sg = H(ax + nx * o, az + nz * o) < H(ax - nx * o, az - nz * o) ? 1 : -1, px = ax + sg * nx * o, pz = az + sg * nz * o;
    if (near(px, pz, 2) || blocked(px, pz, 2)) continue; if (rng.chance(0.35)) tree('thorn', px, pz, rng.range(0.55, 0.8)); else fl[rng.chance(0.5) ? 'thorn' : 'bush'].push([px, H(px, pz) - 0.1, pz, rng.range(0.7, 1.0)]); } }
  for (const [cx, cz] of [[-10, -92], [10, -124], [-28, -104], [24, -132], [0, -80]]) { if (near(cx, cz, 3) || blocked(cx, cz, 3)) continue; tree('thorn', cx, cz, rng.range(0.6, 0.8)); // (a clump of thorn by the lane, as there were by the bank first found)
    for (let q = 0; q < 5; q++) { const qx = cx + rng.range(-3.5, 3.5), qz = cz + rng.range(-3.5, 3.5); if (!blocked(qx, qz, 1)) fl[rng.chance(0.6) ? 'bush' : 'thorn'].push([qx, H(qx, qz) - 0.1, qz, rng.range(0.7, 1.05)]); } }
  for (let z = -R + 10; z < R - 10; z += 6) for (let x = -R + 10; x < R - 10; x += 6) { const px = x + rng.range(0, 6), pz = z + rng.range(0, 6), k = L.at(clamp(Math.round((px + R) / L.C), 0, L.N - 1), clamp(Math.round((pz + R) / L.C), 0, L.N - 1)), h = L.H[k];
    if (L.rI[k] === ci && L.rD[k] < L.rW[k] + 18 && h < L.rL[k] - 4) { const d = L.rD[k] - L.rW[k];
      const sl2 = Math.hypot(H(px + 2, pz) - H(px - 2, pz), H(px, pz + 2) - H(px, pz - 2)) / 4; if (sl2 > 0.5) continue; // (on the level at its foot, not up a cone)
      const foot = (d > 7 && d < 16 ? 0.05 : d > 3 && d < 6 && h < L.rL[k] - 7 ? 0.02 : 0) * (Math.hypot(px - 34, pz + 86) < 120 ? 2.6 : 1); if (!foot || !rng.chance(foot) || YB.inMead(px, pz, 3) || near(px, pz, 2) || blocked(px, pz, 2)) continue;
      const P2 = YB.pens; if (yarnCourt(px, pz)) continue; if (Math.hypot(px - YB.pool.x, pz - YB.pool.z) < 14 || (pz > 6 && pz < 20 && px > -100 && px < -62)) continue; // (clear of the pens, the trough, the pool and the chute)
      const r2 = rng.next(); if (r2 < 0.45) fl.thorn.push([px, H(px, pz) - 0.1, pz, rng.range(0.6, 0.95)]); else if (r2 < 0.96 || yarnCarrierD(px, pz) < 60) fl.bush.push([px, H(px, pz) - 0.1, pz, rng.range(0.7, 1.05)]); else tree('willow', px, pz, rng.range(0.5, 0.7)); continue; }
    if (h < SEA + 2 || L.rD[k] < L.rW[k] + 10 || L.best[k] < 6 || YB.inMead(px, pz, 10) || yarnWood(px, pz) > 0.1 || inFurlong(px, pz)) continue;
    const rv = yarnRelief(px, pz, 10); if (rv < 1.5 || !rng.chance(0.05 * Math.min(1, rv - 1.5))) continue;
    if (YB.villages.some(V => Math.hypot(px - V.x, pz - V.z) < 95) || YB.farms.some(F => Math.hypot(px - F.x, pz - F.z) < 40) || near(px, pz, 2)) continue;
    for (let q = 0, n = rng.int(4, 8); q < n; q++) { const qx = px + rng.range(-3.5, 3.5), qz = pz + rng.range(-3.5, 3.5); fl[rng.chance(0.65) ? 'bush' : 'thorn'].push([qx, H(qx, qz) - 0.1, qz, rng.range(0.6, 1.0)]); } }
  // the turf: tufts in drifts, flowers, weeds by the ways and in the fair's trodden ground, rushes in the meads
  const SF = 2.4;
  for (let z = -R + 1; z < R - 1; z += SF) for (let x = -R + 1; x < R - 1; x += SF) {
    const px = x + rng.range(0, SF), pz = z + rng.range(0, SF), k = L.at(clamp(Math.round((px + R) / L.C), 0, L.N - 1), clamp(Math.round((pz + R) / L.C), 0, L.N - 1));
    if (L.H[k] < SEA + 1) continue; const wet = dryFace(k, L.H[k]) ? 99 : L.rD[k] - L.rW[k]; if (wet < 0.8 || L.best[k] < 0.6) continue;
    const drift = fbm(px / 18, pz / 18, 2, 5911), tr = yarnTrodden(px, pz), md = YB.inMead(px, pz, 0);
    if (near(px, pz, 0.6)) continue;
    let pick = null, s = rng.range(0.7, 1.1);
    if (md) { if (rng.chance(0.18)) pick = rng.chance(0.4) ? 'rush' : 'tgrass'; }
    else if (wet < 6) { if (rng.chance(0.4)) pick = rng.chance(0.5) ? 'rush' : 'reeds'; }
    else if (tr > 0.4) { if (rng.chance(0.05)) pick = 'pebbles'; }
    else if (L.best[k] < 3) { if (rng.chance(0.3)) pick = 'weed' + rng.int(0, 2); }
    else { const p = 0.1 + 0.25 * smoothstep(-0.1, 0.4, drift); if (rng.chance(p)) pick = rng.chance(0.12) ? 'flowers' + rng.int(0, 3) : rng.chance(0.25) ? 'tgrass' : 'tufts'; }
    if (pick) fl[pick].push([px, L.heightAt(px, pz) - 0.04, pz, s]);
  }
  // pines dotted through the range's lower woods out over the coarse ground, where the tint alone read as a stain: the belt shows as trees
  { const { NS, HS, CS, RS } = L, hm = (x, z) => { const fx = (x + RS) / CS, fz = (z + RS) / CS, i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j; if (i < 0 || j < 0 || i >= NS - 1 || j >= NS - 1) return null;
      const a = HS[j * NS + i], b = HS[j * NS + i + 1], c = HS[(j + 1) * NS + i], d = HS[(j + 1) * NS + i + 1]; return u > v ? a + u * (b - a) + v * (d - b) : a + v * (c - a) + u * (d - c); }; // (the coarse ground's own triangles)
    const rp = new RNG(5911);
    for (let z = -RS + 40; z < RS - 40; z += 16) for (let x = -RS + 40; x < RS - 40; x += 16) { if (Math.max(Math.abs(x), Math.abs(z)) < R + 40) continue;
      const px = x + rp.range(-7, 7), pz = z + rp.range(-7, 7), m = YB.rangeM(px, pz); if (m < 0.3) continue; const h = hm(px, pz), h1 = hm(px + 11, pz), h2 = hm(px, pz + 11), hw = hm(px - 18, pz), he = hm(px + 18, pz), hn = hm(px, pz - 18), hs = hm(px, pz + 18);
      if (h == null || h1 == null || h2 == null || hw == null || he == null || hn == null || hs == null || hw + he + hn + hs - 4 * h < -6) continue; // (not along the crests, where they stood as a comb on the skyline)
      const sl = Math.hypot(h1 - h, h2 - h) / 11, cl = smoothstep(-0.05, 0.35, fbm(px / 110, pz / 110, 2, 4335)), fw = smoothstep(-0.2, 0.2, fbm(px / 320 + 2, pz / 320, 2, 4321)) * smoothstep(0.1, 0.3, sl) * smoothstep(60, 110, h) * (1 - smoothstep(215, 285, h)); // (the same belt as the tint)
      if (sl < 0.95 && rp.chance(0.9 * fw * cl * (1 - 0.6 * smoothstep(150, 250, h)))) fl.pine.push([px, h - 0.8, pz, rp.range(0.95, 1.45)]); } } // (in clumps with gaps, thick low down and thinning upwards)
}
