/* =====================================================================
   The places seen from afar: past the chunks, where nothing real is
   built, every village, hamlet and farm of the settlement plan still
   stands on the far ground as plain blocks: walls and roofs where the
   real ones are, of the same size, heading and colour. So do the small
   places that show from far off (windmills, ruined gables, tall stones,
   great oaks). Each far ring carries its own, set on the ground as that
   ring draws it, and one gives way in the frame its chunk has the real
   thing (the mask). At night their windows show as points of light.
   ===================================================================== */

/* ---------- what stands at a place, drawn from its own seed: the same whether a chunk builds it or it is shown from afar ---------- */
function cottageSpec(h) {
  const rng = new RNG(h.seed), kind = regionPick(h.x, h.z, _h2(h.seed, 3, 593)), B = RG_BUILD[kind]; // each house built as its country builds
  return { rng, kind, spec: { fp: { x0: -4.5, z0: -3.5, x1: 4.5, z1: 3.5 }, stories: rng.chance(0.25) && kind !== RG.moor ? 2 : 1, style: rng.pick(B.walls), roof: 'gable', roofKey: kind ? (rng.next(), B.roofs[Math.floor(_h2(h.seed, 4, 594) * B.roofs.length)]) : rng.chance(0.7) ? 'roofThatch' : 'roofSlate', roofTint: B.tint, doorT: 0.5, chimney: 0.9, wealth: 0.8 } };
}
// its garden and its two trees (drawn on from where the building of the house left the seed)
function cottageYard(h, C) {
  const r = C.rng, garden = r.chance(0.7) ? (r.chance(0.5) ? 'fGreens' : 'fPlowed') : null, tk = [null, 'beech', 'willow', 'birch', null][C.kind], trees = [];
  for (let k = 0; k < 2; k++) { const [x, z] = xfP(makeXf(h.x, h.z, h.ang), r.range(-9, 9) + (k ? 7 : -7), r.range(-14, -8)); trees.push([tk ? (r.next(), tk) : r.pick(['oak0', 'oak1', 'oak2']), x, z, r.range(0.8, 1.1)]); }
  return { garden, trees };
}
function farmParts(f) {
  const rng = new RNG(Math.floor(_h2(Wild.ci(f.x), Wild.ci(f.z), 78 + WSEED) * 2147483647)), rx = Math.round(f.x), rz = Math.round(f.z), kind = regionPick(f.x, f.z, _h2(rx, rz, 591)), B = RG_BUILD[kind];
  return { rng, kind, parts: [
    { at: [-4, 3, 0], spec: { fp: { x0: -5, z0: -3.5, x1: 5, z1: 3.5 }, stories: 1, style: kind ? rng.pick(B.walls) : rng.pick(['timber2', 'timber2', 'stone', 'plaster']), roof: 'gable', roofKey: kind ? B.roofs[Math.floor(_h2(rx, rz, 592) * B.roofs.length)] : 'roofThatch', roofTint: kind ? B.tint : [1, 0.95, 0.85], doorT: 0.5, chimney: 1 } },
    { at: [6, -5, Math.PI / 2], spec: { fp: { x0: -6, z0: -4.5, x1: 6, z1: 4.5 }, h: 5.2, style: B.barn, roof: 'gable', roofKey: B.barnRoof, roofTint: kind ? B.tint.map(v => v * 0.88) : [0.85, 0.8, 0.75], doorT: 0.5, doorW: 2.6, doorH: 3.2, doorKey: 'doorDark', winRate: 0.2, chimney: 0 } },
  ] };
}
function farmYard(f, F) {
  const r = F.rng, X = makeXf(f.x, f.z, f.ang), hay = [], trees = [], tk = [null, 'beech', 'willow', 'thorn', null][F.kind];
  for (let k = 0; k < 5; k++) hay.push([...xfP(X, r.range(-10, 10), r.range(6, 11)), r.range(0.8, 1.2)]);
  for (const [lx, lz] of [[-14, -9], [14, 10], [-13, 12]]) trees.push([tk ? (r.next(), tk) : r.pick(['oak0', 'oak1', 'pine']), ...xfP(X, lx, lz), r.range(0.9, 1.15)]);
  return { hay, trees };
}
// a village's chapel: stone and slate, a bell-cote on its west gable
function chapelSpec(b) { const k = regionKind(b.x, b.z); return { fp: { x0: -7.5, z0: -4.6, x1: 7.5, z1: 4.6 }, h: 5.6, style: ['stone', 'stoneLight', 'brick', 'stone', 'stone'][k], roof: 'gable', roofKey: ['roofSlate', 'roofSlate', 'roofRed', 'roofSlate', 'roofBrown'][k], roofTint: [0.95, 0.95, 1], doorT: 0.5, chimney: 0, winRate: 0.5, wealth: 0.7 }; }
function bellCote(gb) { gb.box(-8.1, 5.0, -0.7, -6.7, 9.6, 0.7, { side: 'stone', top: 'roofSlate' }, 2, 2); gb.box(-8.25, 9.6, -0.85, -6.55, 9.9, 0.85, 'roofSlate', 1, 1); }

// the side of a mill's sails the sun is on (1 its front, -1 its back)
function sunSide(ang) { return Math.sin(ang) * TERRAIN_LIGHT[0] + Math.cos(ang) * TERRAIN_LIGHT[2] >= 0 ? 1 : -1; }

// the small places that can be made out from afar (the rest are too low or too thin: crosses, shrines, wells, cairns, folds, carts and camps)
const FAR_POI = { mill: 1, ruin: 1, stone: 1 };

// what is built stands a little clearer of the haze than the ground it is on, as the high ground does: by wKeep.x at most, from halfway into the
// haze to where it closes (fogFar). In mist and rain (wKeep.y) wall and roof go together, as one dim shape, as dark as the trees in that mist and no
// darker. No white wall shines brighter than the haze round it. The haze over everything else stays as it is. Near and far forms share this, so a
// village does not change as its chunk arrives; its trees (tree) fade a little before it, or a farm would end as two bushes
const builtFog = tree => `#ifdef USE_FOG
        float fd = vFogDepth < 450.0 ? vFogDepth : 450.0 + (vFogDepth - 450.0) * 0.7, ft = fd / fogFar;
        float fogFactor = smoothstep(fogNear, fogFar, fd), out4 = smoothstep(150.0, 400.0, vFogDepth);
        fogFactor *= 1.0 - ${tree ? '0.5 * ' : ''}wKeep.x * smoothstep(0.2, 0.65, ft) * (1.0 - smoothstep(0.85, 1.4, ft)) * out4 * (1.0 - smoothstep(1500.0, 2600.0, vFogDepth));
        float lu = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)); gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(lu), 0.4 * smoothstep(0.3, 1.0, ft) * out4); // (its colours go first, its light and dark last)
        float mist = max(smoothstep(0.9, 1.5, ft), wKeep.y), tone = mix(clamp(0.66 + 0.6 * lu, ${tree ? '0.83' : '0.76'}, 0.97), ${tree ? '0.83' : 'mix(0.79, 0.84, smoothstep(0.1, 0.45, lu))'}, mist); tone = mix(tone, 0.9, 0.7 * smoothstep(1400.0, 2600.0, vFogDepth));
        vec3 fc = fogColor * mix(1.0, tone, smoothstep(250.0, 450.0, vFogDepth));
        float farK = smoothstep(700.0, 3000.0, vFogDepth);
        fogFactor = min(fogFactor, 1.0 - 0.15 * farK); fc = mix(fc, fc * vec3(0.88, 0.93, 1.02), farK);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, fc, fogFactor);
      #endif`;

// a builder that builds nothing: run through makeBuilding it only moves the seed on, tells how high the roof came out, and notes the middles of
// the windows that are lit at night
const GHOST = { xf: null, tint: null, win: [], g: { get: () => null, *[Symbol.iterator]() {} }, box() {}, quad(k, o, U, V, w, h) { if (k === 'winA') this.win.push([o[0] + U[0] * w / 2, o[1] + h / 2, o[2] + U[2] * w / 2, U[0], U[2]]); }, quad4() {}, tri() {}, cyl() {}, disc() {} };

// the further off, the larger they are drawn, up to 1 + g times their size (at the edge of sight a house would be a pixel or two, too small to
// tell from a field), yet never so much that a place would seem to shrink as you walk up to it. Less so through the spyglass, which shows it
// large anyway (wGrow)
const FAR_GROW = '#define FAR_GROW(d, g) (1.0 + wGrow * (min(pow(max(d, 430.0) / 430.0, 0.6), 1.0 + (g)) - 1.0))\n';

const FarPlaces = {
  KEEP: 0.35, keepU: { value: new THREE.Vector2(0.35, 0) }, pxU: { value: 300 }, growU: { value: 1 }, lightU: { value: new THREE.Vector4(0, 400, 0, 0) }, // (lightU: how bright the lit windows are, and how far the haze lets them carry)
  mats: {}, near: null, special: [], _mean: {}, n: 0,
  init(area, env) {
    this.area = area; this.env = env;
    // the near buildings' materials: the city's, in this haze (made as they are asked for)
    const made = {}; this.near = new Proxy(made, { get: (o, k) => o[k] || (o[k] = this.nearMat(k)) });
    const far = outer => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }); area.tintMats.push(m);
      m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { wMask: Wild.maskU, wMaskO: Wild.maskO, wInner: Wild.innerU, wKeep: this.keepU, wGrow: this.growU, wLight: this.lightU });
        sh.vertexShader = FAR_GROW + 'attribute vec2 ctr; attribute vec4 flo; uniform sampler2D wMask; uniform vec2 wMaskO; uniform vec4 wInner, wLight; uniform float wGrow;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position;
          { bool gone = false; vec2 cw = ctr + modelMatrix[3].xz, mc = floor((cw + 352.0) / 176.0) - wMaskO; // not where its chunk has the real one${outer ? ', nor where the fine ring has it' : ''}
            if (mc.x >= 0.0 && mc.y >= 0.0 && mc.x < 128.0 && mc.y < 128.0 && texture2D(wMask, (mc + 0.5) / 128.0).r > 0.5) gone = true;
            ${outer ? 'if (cw.x > wInner.x && cw.y > wInner.y && cw.x < wInner.z && cw.y < wInner.w) gone = true;' : ''}
            float ds = distance(cw, cameraPosition.xz), k = wGrow * smoothstep(430.0, 1300.0, ds), gr = FAR_GROW(ds, flo.y); vec2 off = transformed.xz - ctr;
            if (flo.w > 0.0) { // a windmill seen from the side is a post: from afar its sails are never turned edge-on
              vec2 nr = vec2(sin(flo.w), cos(flo.w)), to = normalize(cameraPosition.xz - cw); float t = atan(nr.y * to.x - nr.x * to.y, dot(nr, to)), at = abs(t), dt = at < 1.5708 ? max(at - 0.55, 0.0) : -max(2.59 - at, 0.0);
              dt *= sign(t) * smoothstep(440.0, 620.0, ds) * wGrow; float c = cos(dt), q = sin(dt), w = 0.6 * wGrow * smoothstep(430.0, 800.0, ds), f = dot(off, nr); vec2 sd = vec2(nr.y, -nr.x); off += nr * f * w;
              if (flo.z > 0.15) { off += sd * dot(off, sd) * w; transformed.y += max(transformed.y - flo.x - 3.1, 0.0) * 0.4 * w; } // and its body is drawn stouter, or it is lost behind them
              off = vec2(c * off.x + q * off.y, c * off.y - q * off.x); }
            transformed.xz = ctr + off * (1.0 + (gr - 1.0) * 0.7); transformed.y += (transformed.y - flo.x) * (gr - 1.0) * 1.2; // (more in height than in length, or a row of houses flattens to a bar)
            if (gone) transformed = vec3(0.0);
            vColor.rgb *= 1.0 - (flo.z < 0.0 ? mix(flo.z, 0.16, min(1.0, 2.5 * wLight.x)) : flo.z) * wGrow * smoothstep(430.0, 950.0, ds); // (roofs the darker and walls the paler, or a village looks like a few more strips of ripe corn; at dusk the walls go dull and leave the light to the windows)
            float cap = mix(1.0, 0.22, smoothstep(800.0, 2400.0, ds)), lu = dot(vColor.rgb, vec3(0.3, 0.59, 0.11)); if (lu > cap) vColor.rgb *= cap / lu; } // and no white walls at the end of sight`)
          .replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0); mvPosition.xyz *= 0.95; gl_Position = projectionMatrix * mvPosition;'); // (drawn as much nearer as the fields and ways painted on the far ground are, or those behind a house would cover it)
        sh.fragmentShader = 'uniform vec2 wKeep;\n' + sh.fragmentShader.replace('#include <fog_fragment>', builtFog()); };
      m.customProgramCacheKey = () => 'farPlaces' + outer; return m; };
    const light = outer => new THREE.ShaderMaterial({ uniforms: { wLight: this.lightU, wPx: this.pxU, wInner: Wild.innerU, wMask: Wild.maskU, wMaskO: Wild.maskO }, transparent: true, depthWrite: false, fog: false,
      vertexShader: `attribute float amp; uniform sampler2D wMask; uniform vec2 wMaskO; uniform vec4 wLight; uniform float wPx; uniform vec4 wInner; varying float vA, vFar;
        void main() { vec4 wp = modelMatrix * vec4(position, 1.0), mv = viewMatrix * wp; float d = -mv.z, fd = d < 450.0 ? d : 450.0 + (d - 450.0) * 0.7, px = 1.3 * floor(amp) * wPx / max(d, 1.0);
          vA = wLight.x * (1.0 - smoothstep(1.0, 3.0, fd / wLight.y)) * clamp(px, 0.55, 1.0) * (1.0 - 0.6 * smoothstep(900.0, 2200.0, d)) * mix(0.55, 1.0, fract(amp * 7.0)); // (a light carries further through the haze than the wall it is in)
          if (fract(amp) < 0.55 * smoothstep(700.0, 2200.0, d)) vA = 0.0; vFar = smoothstep(500.0, 2200.0, d); // further off fewer of them (the lone farms' first, so a village stays a cluster), and redder
          vec2 mc = floor((wp.xz + 352.0) / 176.0) - wMaskO; if (mc.x >= 0.0 && mc.y >= 0.0 && mc.x < 128.0 && mc.y < 128.0 && texture2D(wMask, (mc + 0.5) / 128.0).r > 0.5) vA = 0.0; // where the real house stands, its own windows are lit
          ${outer ? 'if (wp.x > wInner.x && wp.z > wInner.y && wp.x < wInner.z && wp.z < wInner.w) vA = 0.0;' : ''}
          gl_PointSize = clamp(px, 1.0, 3.0); mv.xyz *= 0.945; gl_Position = vA > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: 'varying float vA, vFar; void main() { gl_FragColor = vec4(mix(vec3(1.0, 0.66, 0.26), vec3(0.95, 0.5, 0.17), vFar), vA); }' });
    // the real houses' own windows, less than a pixel wide from 150 m on: a point for every other one, at its corner, on the same points as the panes themselves
    const own = new THREE.ShaderMaterial({ uniforms: { wLight: this.lightU, wPx: this.pxU }, transparent: true, depthWrite: false, fog: false,
      vertexShader: `uniform vec4 wLight; uniform float wPx; varying float vA; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = -mv.z; vA = gl_VertexID % 8 == 0 ? wLight.x * smoothstep(110.0, 190.0, d) : 0.0;
        gl_PointSize = clamp(1.3 * wPx / max(d, 1.0), 1.0, 2.0); mv.xyz *= 0.995; gl_Position = vA > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0); }`,
      fragmentShader: 'varying float vA; void main() { gl_FragColor = vec4(1.0, 0.66, 0.26, vA); }' });
    this.mats = { own, f0: far(0), f1: far(1), l0: light(0), l1: light(1) };
    this.trees = [false, true].map(outer => new FarTrees(area, treeSprite('oak', 10).tex[0], 6, 10, { outer, grow: 0.85, built: true })); // the trees about the houses, for the fine ring and the coarse one
  },
  nearMat(k) {
    const b = this.env.mats[k]; if (!b) return undefined; const m = b.clone(); m.userData = {}; const ud = b.userData.base; if (ud) m.userData.base = ud.clone();
    const lit = k === 'winA'; // (a lit window is less than a pixel from 200 m on, frame and all: there it shows as its light alone, as bright as the far houses' lights)
    m.onBeforeCompile = sh => { sh.uniforms.wKeep = this.keepU; sh.uniforms.wLight = this.lightU; sh.fragmentShader = 'uniform vec2 wKeep; uniform vec4 wLight;\n' + sh.fragmentShader.replace('#include <fog_fragment>', builtFog() + (lit ? '\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.66, 0.26), wLight.x * smoothstep(90.0, 260.0, vFogDepth));' : '')); }; m.customProgramCacheKey = () => 'nearPlaces' + lit;
    if (this.area.tintMats.includes(b)) this.area.tintMats.push(m); else this.special.push([m, b]); // (the windows are lit by the sky's own rule: they follow the city's)
    return m;
  },
  // a chunk's buildings, with the lights of their windows
  real(bb, x0, z0) { const g = bb.build(this.near, x0, z0), w = g.children.find(m => m.material === this.near.winA); g.userData.built = true; if (w) { const P = new THREE.Points(w.geometry, this.mats.own); P.renderOrder = 5; w.add(P); } return g; },
  // each frame: the near windows as the city's, and how bright the far ones are
  update() {
    for (const [m, b] of this.special) { m.map = b.map; m.color.copy(b.color); }
    const f = this.area.scene.fog, g = this.area.special.glowMat, dark = g ? g.opacity : 0, wet = G.weather === 'rain'; if (!this.hidden) this.keepU.value.set(this.KEEP * (1 - dark) * (wet ? 0.75 : 1), wet ? 1 : 0); this.lightU.value.x = Math.min(1, dark * 1.7); // (after dark only the lights stand out, not the walls; in rain, less)
    this.lightU.value.y = f ? f.far : 400; this.mats.own.visible = this.mats.l0.visible = this.mats.l1.visible = this.lightU.value.x > 0.01 && !this.hidden;
    this.growU.value = 1 / Survey.fogK(); this.pxU.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  },
  // without the far forms and their haze, as it was before them (the tools' comparisons)
  show(on) { this.hidden = !on; this.keepU.value.set(on ? this.KEEP : 0, 0); this.mats.f0.visible = this.mats.f1.visible = on; for (const T of this.trees) if (T.mesh) T.mesh.visible = on; },

  /* ---------- the plain form of one place, kept with it once made: points from its middle and its floor ---------- */
  mean(k) { return this._mean[k] || (this._mean[k] = texMeanLin(CITY_MATS[k].tex)); },
  // boxes and roofs in the mean colour of what the real ones are made of, shaded by the same light
  maker(grow) {
    const gb = new GB(), self = this, D = [], R = []; let dull = 0; // (D, R: per point, how much darker and how much larger it is drawn at the edge of sight)
    const mark = () => { const g = gb.g.get('f'), n = g ? g.p.length / 3 : 0; while (D.length < n) { D.push(dull); R.push(M.grow); } };
    const paint = (k, tint, dim = 1, dl = 0) => { mark(); dull = dl; const c = self.mean(k); gb.tint = c.map((v, q) => v * (tint ? tint[q] : 1) * dim); };
    const M = { gb, paint, win: [], grow,
      // a building of makeBuilding's, its roof as high as that one came out
      house(spec, rng, X = null) { const { fp } = spec, h = spec.h ?? spec.stories * 3.2 + 0.3; GHOST.win = []; const top = makeBuilding(null, GHOST, rng, { ...spec, roofTint: null, noCollider: true }).roofTop;
        if (X) for (const f of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const w = GHOST.win.find(w => Math.abs(w[3] - f[0]) + Math.abs(w[4] - f[1]) < 0.1); if (w) this.win.push([...xfP(X, w[0], w[2]), w[1]]); } // one lit window a side
        paint(spec.style, null, 0.94, -0.25); gb.box(fp.x0, -1.4, fp.z0, fp.x1, h, fp.z1, { side: 'f', top: null }, 1, 1); // (a little darker for its windows and doors)
        const wall = gb.tint; paint(spec.roofKey, spec.roofTint, 1, 0.5); const roof = gb.tint, tri = gb.tri; gb.tri = function (k, ...a) { mark(); dull = k === 'w' ? -0.25 : 0.5; this.tint = k === 'w' ? wall : roof; tri.call(this, 'f', ...a); mark(); dull = 0.5; }; gableRoof(gb, 'r', 'w', fp.x0, fp.z0, fp.x1, fp.z1, h, top - h, 0.5, true); delete gb.tri; gb.tint = null; },
      done(x, z, extra) { mark(); const g = gb.g.get('f') || { p: [], c: [], i: [] }, p = new Float32Array(g.p); for (let k = 0; k < p.length; k += 3) { p[k] -= x; p[k + 2] -= z; } return { p, c: new Float32Array(g.c), i: new Uint16Array(g.i), d: new Float32Array(D), r: new Float32Array(R), lights: this.win, ...extra }; } }; return M;
  },
  cottage(h) {
    if (h.far) return h.far; const M = this.maker(0.95), C = cottageSpec(h); M.gb.setXf(h.x, h.z, h.ang, 0); M.house(C.spec, C.rng, makeXf(0, 0, h.ang));
    // its own trees, and one or two at its ends for the many that stand about a village: without them the houses lie on the fields like more strips
    const X = makeXf(h.x, h.z, h.ang), more = [-1, 1].filter(s => _h2(h.seed, s, 598) < 0.7).map(s => ['oak0', ...xfP(X, s * (9 + 3 * _h2(h.seed, s, 599)), -7 + 5 * _h2(h.seed, s, 600)), 0.9 + 0.35 * _h2(h.seed, s, 601)]);
    return h.far = M.done(h.x, h.z, { hx: 4.5, hz: 3.5, trees: [...cottageYard(h, C).trees, ...more], amp: _h2(h.seed, 5, 596) < 0.2 ? 2 : 1 });
  },
  farm(f) {
    if (f.far) return f.far; const M = this.maker(0.6), F = farmParts(f), X = makeXf(f.x, f.z, f.ang);
    for (const { at, spec } of F.parts) { M.gb.setXf(...xfP(X, at[0], at[1]), f.ang + at[2], 0); M.house(spec, F.rng, makeXf(...xfP(makeXf(0, 0, f.ang), at[0], at[1]), f.ang + at[2])); M.paint('wood'); M.grow = 0.15; } // (the house grows, the great barn hardly)
    return f.far = M.done(f.x, f.z, { hx: 10, hz: 10, lone: true, trees: farmYard(f, F).trees, amp: _h2(Math.round(f.x), Math.round(f.z), 596) < 0.35 ? 2 : 1 });
  },
  chapel(b) {
    if (b.far) return b.far; const M = this.maker(0.5), gb = M.gb; gb.setXf(b.x, b.z, b.ang, 0); M.house(chapelSpec(b), new RNG(b.seed), makeXf(0, 0, b.ang));
    M.paint('stone'); gb.box(-8.1, 5.0, -0.7, -6.7, 9.9, 0.7, 'f', 1, 1);
    return b.far = M.done(b.x, b.z, { hx: 7.5, hz: 4.6, trees: [], amp: 1 });
  },
  small(p) {
    if (p.far) return p.far; const M = this.maker(p.kind === 'mill' ? 1.2 : 0.5), gb = M.gb, at = (lx, lz) => xfP(makeXf(p.x, p.z, p.ang), lx, lz); gb.setXf(p.x, p.z, p.ang, 0);
    if (p.kind === 'mill') { const tl = _h2(Math.round(p.x), Math.round(p.z), 6120) * 1.5; let lit; // the post mill of POI.build: its post and cross-trees, its body and roof, its sails
      M.paint('woodDark', null, 1, 0.2); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.cos(a), q = Math.sin(a), P = (x, y, z) => [x * c - z * q, y, x * q + z * c]; gb.quad4('f', P(-2.1, -1, 2.1), P(2.1, -1, 2.1), P(0.9, 3.1, 0.9), P(-0.9, 3.1, 0.9), [0, 0], [0, 0], [0, 0], [0, 0], [-q, 0.4, c]); } // (its post and struts drawn as one solid foot: from afar the sky would show through under it)
      M.paint('wood', null, 1, 0.45); gb.box(-1.9, 3.1, -2.1, 1.9, 7.6, 2.1, { side: 'f', top: null, bottom: 'f' }, 1, 1); for (const s of [-1, 1]) gb.tri('f', [-1.7, 7.6, s * 2], [1.7, 7.6, s * 2], [0, 8.8, s * 2], [0, 0], [0, 0], [0, 0], [0, 0, s]);
      M.paint('woodDark', null, 1, 0.2); for (const s of [-1, 1]) gb.quad4('f', [s * 1.9, 7.5, -2.2], [s * 1.9, 7.5, 2.2], [0, 8.9, 2.2], [0, 8.9, -2.2], [0, 0], [0, 0], [0, 0], [0, 0], [s, 1, 0]);
      for (let k = 0; k < 4; k++) { const a = tl + k * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), P = (r, s) => [ca * r - sa * s, 6.6 + sa * r + ca * s, 2.35];
        const sun = sunSide(p.ang); for (const n of [sun, -sun]) { M.paint('woodDark'); gb.quad4('f', P(0, -0.15), P(8.8, -0.15), P(8.8, 0.15), P(0, 0.15), [0, 0], [0, 0], [0, 0], [0, 0], [0, 0, n]); M.paint('cloth', null, 1, 0.05); gb.quad4('f', P(1.4, -0.35), P(8.6, -0.35), P(8.6, 2.05), P(1.4, 2.05), [0, 0], [0, 0], [0, 0], [0, 0], [0, 0, n]); if (n === sun) lit = gb.g.get('f').c.slice(-18); else gb.g.get('f').c.splice(-18, 18, ...lit); } }
    } else if (p.kind === 'ruin') { M.paint('stone'); gb.setXf(...at(4, 0), p.ang, 0); gb.box(-0.35, -1, -3.1, 0.35, 4.3, 3.1, 'f', 1, 1); // its gable end
      for (const s of [-1, 1]) gb.tri('f', [s * 0.35, 4.3, -3.1], [s * 0.35, 4.3, 3.1], [s * 0.35, 7.0, 0], [0, 0], [0, 0], [0, 0], [s, 0, 0]);
      gb.setXf(p.x, p.z, p.ang, 0); for (const s of [-1, 1]) gb.box(-4, -1, s * 3 - 0.3, 4, 1.9, s * 3 + 0.3, 'f', 1, 1); // and what is left of the long walls
    } else if (p.kind === 'stone') { M.paint('rock'); const w = p.tall ? 1.25 : 1, sh = p.tall ? 5.1 : 3.4; gb.box(-0.6 * w, -1, -0.35 * w, 0.6 * w, sh, 0.35 * w, 'f', 1, 1); }
    return p.far = M.done(p.x, p.z, { hx: 3, hz: 3, trees: p.kind === 'oak' ? [['oak0', p.x, p.z, 2.1]] : [], amp: 1, turn: p.kind === 'mill' ? ((p.ang % 6.2832) + 6.2832) % 6.2832 + 0.0001 : 0 });
  },

  spot(x, z) { return Math.round(x / 9) * 65536 + Math.round(z / 9); }, // (the squares about a place, where none of the trees that stand for the woods may grow: none does in its chunk)
  // the places of one far ring, on the ground it draws (hAt): one mesh of them all, one of their lights, and the trees about them
  *build(ox, oz, x1, z1, hAt, inner) {
    const P = [], C = [], O = [], Y = [], I = [], L = [], A = [], trees = [], spots = new Set(), mx = (ox + x1) / 2, mz = (oz + z1) / 2; let n = 0;
    // (a light's amp: its size, and in the fraction which of them go first with distance)
    const put = (f, x, z, ang) => {
      const o = mkObb(x, z, ang, f.hx, f.hz); let y = 1e9; for (const [a, b] of obbCorners(o)) y = Math.min(y, hAt(a, b)); if (y < SEA - 1) return; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) spots.add(this.spot(x + a * 9, z + b * 9)); // its floor at the lowest corner, as the real one's
      const base = P.length / 3, p = f.p, c = f.c; for (let k = 0; k < p.length; k += 3) { P.push(p[k] + x - mx, p[k + 1] + y, p[k + 2] + z - mz); C.push(c[k], c[k + 1], c[k + 2]); O.push(x - mx, z - mz); Y.push(y, f.r[k / 3], f.d[k / 3], f.turn || 0); } for (let k = 0; k < f.i.length; k++) I.push(base + f.i[k]);
      for (const [a, b, h] of f.lights) { L.push(x + a - mx, y + h, z + b - mz); A.push(f.amp + (f.lone ? 0 : 0.3) + _h2(Math.round((x + a) * 4), Math.round((z + b) * 4), 597) * 0.6); } for (const [, tx, tz, s] of f.trees) trees.push([tx, hAt(tx, tz) - 0.3, tz, s]); n++; };
    const inBox = q => q.x >= ox && q.x < x1 && q.z >= oz && q.z < z1; let k = 0;
    for (const h of Settle.housesIn(ox, oz, x1, z1)) if (inBox(h)) { put(this.cottage(h), h.x, h.z, h.ang); if (++k % 12 === 0) yield; }
    for (const b of Settle.builds) if (inBox(b)) { put(this.chapel(b), b.x, b.z, b.ang); if (++k % 12 === 0) yield; }
    const seen = new Set(); for (const f of Settle.farmsIn(ox, oz, x1, z1)) { const c = Wild.key(Wild.ci(f.x), Wild.ci(f.z)); if (seen.has(c)) continue; seen.add(c); put(this.farm(f), f.x, f.z, f.ang); if (++k % 8 === 0) yield; } // (a chunk builds one farm)
    for (const p of POI.list) if ((FAR_POI[p.kind] || p.kind === 'oak') && inBox(p)) { put(this.small(p), p.x, p.z, p.ang); if (++k % 12 === 0) yield; }
    const meshes = []; if (inner) this.n = n; else this.nOut = n;
    const geo = (arr) => { const g = new THREE.BufferGeometry(); for (const [k, a, s] of arr) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); return g; }, add = (m) => { m.position.set(mx, 0, mz); m.updateMatrix(); m.matrixAutoUpdate = false; m.frustumCulled = false; meshes.push(m); };
    if (P.length) { const g = geo([['position', P, 3], ['color', C, 3], ['ctr', O, 2], ['flo', Y, 4]]); g.setIndex(I); add(new THREE.Mesh(g, inner ? this.mats.f0 : this.mats.f1)); }
    if (L.length) { const m = new THREE.Points(geo([['position', L, 3], ['amp', A, 1]]), inner ? this.mats.l0 : this.mats.l1); m.renderOrder = 5; add(m); }
    return { meshes, trees, spots };
  },
};
