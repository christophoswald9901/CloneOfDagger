"""Walk the Ninefold Stones with the touch stick on an iPad-sized screen, and with the keyboard: python3 tools/stoneswalk.py [seed]
Out from the ring over the ditch and the bank, in again from the other side, in along the road over the causeway, and into a standing
stone, the king stone and a fallen stone (they must stop the walker). Each walk prints how far it got, the steepest step and any stall;
it exits non-zero when a walk over the bank or ditch stalls or a stone lets the walker through. Headless Chrome runs the game at a few frames a
second and the game's step is capped (0.05 s), so the walker moves in slow motion: the walks are given minutes, not seconds. A stall counts only while the game goes on drawing (a frame counter): when the page itself
freezes for a while (it builds the ground round about), the walk waits for it. WALKS=out,in,road,stones and HOW=touch,keys run only some."""
import asyncio, sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 0
WALKS = os.environ.get('WALKS', 'out,in,road,stones').split(','); HOWS = os.environ.get('HOW', 'touch,keys').split(',')

async def touch(c, typ, pts):
    await c.send('Input.dispatchTouchEvent', type=typ, touchPoints=[{'x': x, 'y': y, 'id': i} for i, x, y in pts])

# put the walker at (x, z) from the site's middle, facing (tx, tz); return the walker's state
PLACE = r"""((x,z,tx,tz)=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),P=g.G.player;x+=S.x;z+=S.z;tx+=S.x;tz+=S.z;
 if(!window._fr){window._fr=1;(function f(){window._fr++;requestAnimationFrame(f);})();} // (frames drawn: a stall is told from a freeze)
 g.Wild.prime(x,z); P.pos.set(x,g.terrainH(x,z),z); P.vel&&P.vel.set(0,0,0); P.yaw=Math.atan2(-(tx-x),-(tz-z)); P.pitch=0; return 1;})"""
STATE = r"""(()=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),P=g.G.player;return JSON.stringify([P.pos.x-S.x,P.pos.z-S.z,P.pos.y,g.terrainH(P.pos.x,P.pos.z),window._fr||0]);})()"""
# the stones' own colliders (oriented boxes) round the site: where each is, its half-extents and its height (the landmarks' colliders are kept
# apart from the area's own list, in its grid: Sites.build in src/03_sites.js)
COLS = r"""(()=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),seen=new Set();for(const l of g.G.area.grid.values())for(const c of l)if(c.o&&Math.hypot(c.o.x-S.x,c.o.z-S.z)<130)seen.add(c);
 return JSON.stringify([...seen].map(c=>({x:c.o.x-S.x,z:c.o.z-S.z,c:c.o.c,s:c.o.s,hx:c.o.hx,hz:c.o.hz,h:c.y1-c.y0})));})()"""
def inside(col, x, z, m=0.0):  # is (x, z) within the collider's box (shrunk by m)? (oLocal in src/03_geometry.js)
    dx, dz = x - col['x'], z - col['z']; lx, lz = dx * col['c'] - dz * col['s'], dx * col['s'] + dz * col['c']
    return abs(lx) < col['hx'] - m and abs(lz) < col['hz'] - m, max(abs(lx) - col['hx'], abs(lz) - col['hz'])
STONES = r"""(()=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),ST=g.STONES,o=[];for(let k=0;k<9;k++){const a=ST.gate+(k+0.5)/9*2*Math.PI;o.push([Math.cos(a)*ST.R,Math.sin(a)*ST.R]);}
 return JSON.stringify({ring:o,king:[S.king[0]-S.x,S.king[1]-S.z],gate:ST.gate,road:S.road.map(([x,z])=>[x-S.x,z-S.z])});})()"""

async def walk(c, how, frm, to, secs):
    await c.ev(PLACE + '(%f,%f,%f,%f)' % (*frm, *to)); await asyncio.sleep(6)  # (the ground round about is built first: the game stands still meanwhile)
    if how == 'touch':
        await touch(c, 'touchStart', [(0, 200, 640)]); await touch(c, 'touchMove', [(0, 200, 600)]); await touch(c, 'touchMove', [(0, 200, 560)])
    else: await c.key('KeyW', True)
    path = []; L = math.hypot(to[0] - frm[0], to[1] - frm[1])
    for _ in range(int(secs / 0.25)):   # (until it gets there, or the time is up)
        await asyncio.sleep(0.25); p = json.loads(await c.ev(STATE)); path.append(p)
        pr = lambda q: ((q[0] - frm[0]) * (to[0] - frm[0]) + (q[1] - frm[1]) * (to[1] - frm[1])) / L
        if pr(p) >= L - 1 or (pr(p) > 0.5 and len(path) > 12 and pr(p) - pr(path[-13]) < 0.05 and p[4] - path[-13][4] >= 6): break  # (there, or stopped for three seconds once under way, the game drawing all the while)
    if how == 'touch': await touch(c, 'touchEnd', [])
    else: await c.key('KeyW', False)
    await asyncio.sleep(0.3)
    return path

def report(name, path, frm, to, want=None, stop_at=None):
    # progress along the line from frm to to; the steepest climb between samples; a stall: two samples with no headway short of the goal
    dx, dz = to[0] - frm[0], to[1] - frm[1]; L = math.hypot(dx, dz)
    prog = [((p[0] - frm[0]) * dx + (p[1] - frm[1]) * dz) / L for p in path]
    steep = max((abs(path[k][2] - path[k - 1][2]) / max(0.05, math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1])) for k in range(1, len(path))), default=0)
    stall = next((k for k in range(12, len(prog)) if prog[k] > 0.5 and prog[k] - prog[k - 12] < 0.05 and prog[k] < L - 1 and path[k][4] - path[k - 12][4] >= 6), None)  # (no headway for three seconds once under way, while the game drew frames)
    run = best = 0
    for k in range(1, len(path)): run = run + 0.25 if path[k][4] == path[k - 1][4] else 0; best = max(best, run)
    r = [math.hypot(p[0], p[1]) for p in path]
    off = max(abs(p[2] - p[3]) for p in path)
    ok = True; note = ''
    if want == 'through': ok = stall is None and prog[-1] >= L - 1; note = 'crossed' if ok else f'STALLED at {prog[stall] if stall is not None else prog[-1]:.1f} m (r {r[stall] if stall is not None else r[-1]:.1f})'
    if want == 'stop': gap = max(prog); ok = gap < stop_at and stall is not None; note = (f'stopped {L - gap:.1f} m short of its middle' if ok else f'WENT THROUGH (got {gap:.1f} of {L:.1f} m)')
    secs = len(path) * 0.25; spd = (prog[-1] - prog[0]) / secs if secs else 0
    print(f'{name:38s} {note:40s} {spd:4.1f} m/s from r {r[0]:5.1f} to r {r[-1]:5.1f}  steepest step {steep:.2f}  feet off the ground by up to {off:.2f} m' + (f'  (the page froze for up to {best:.1f} s)' if best >= 1 else ''))
    return ok

async def main():
    c = CDP(); W, H = 1180, 820
    if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={SEED}', w=W, h=H, timeout=240): print('boot failed'); c.stop(); sys.exit(2)
    await c.send('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=1, mobile=True)
    await c.send('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)
    await touch(c, 'touchStart', [(0, 600, 400)]); await touch(c, 'touchEnd', [])
    await c.new_game(); await c.ev("__game.Input.fallback=false"); await asyncio.sleep(2)
    print('touch controls on:', await c.ev("__game.Input.touch"))
    st = json.loads(await c.ev(STONES)); g = st['gate']; P = lambda r, a: (math.cos(a) * r, math.sin(a) * r)
    ok = True
    for how in HOWS:
        a1, a2 = g + math.pi / 2, g + math.pi * 1.25   # (away from both causeways)
        if 'out' in WALKS: ok &= report(f'{how}: out over ditch and bank', await walk(c, how, P(46, a1), P(104, a1), 240), P(46, a1), P(104, a1), 'through')
        if 'in' in WALKS: ok &= report(f'{how}: in over bank and ditch', await walk(c, how, P(104, a2), P(46, a2), 240), P(104, a2), P(46, a2), 'through')
        rd = st['road'][1]; ra = math.atan2(rd[1], rd[0])
        if 'road' in WALKS: ok &= report(f'{how}: in along the road', await walk(c, how, P(110, ra), P(52, ra), 240), P(110, ra), P(52, ra), 'through')
    # into the stones: a walker must stop at a stone's face and never stand within it
    cols = json.loads(await c.ev(COLS)); rr = lambda q: math.hypot(q['x'], q['z'])
    ring = sorted([q for q in cols if 35 < rr(q) < 44 and q['h'] > 8], key=lambda q: math.atan2(q['z'], q['x']))
    king = max(cols, key=lambda q: q['h']); lying = [q for q in cols if 30 < rr(q) < 50 and q['h'] < 5]
    print(f'colliders: {len(cols)}, standing in the ring {len(ring)}, lying {len(lying)}, king stone {king["h"]:.1f} m')
    targets = [('a standing stone', ring[0], 1), ('another standing stone', ring[len(ring) // 2], 1), ('the king stone', king, 1)] + ([('a fallen stone (may be climbed)', lying[0], 0)] if lying else [])  # (1: must stop it)
    for nm, q, must in (targets if 'stones' in WALKS else []):
        a = math.atan2(q['z'], q['x']); frm = (q['x'] - math.cos(a) * 9, q['z'] - math.sin(a) * 9)  # (from 9 m nearer the middle, straight at it)
        path = await walk(c, 'touch', frm, (q['x'], q['z']), 90)
        within = [p for p in path if inside(q, p[0], p[1], 0.02)[0]]; gap = inside(q, path[-1][0], path[-1][1])[1]
        ok &= not within or not must
        print(f'touch: into {nm:32s} {"stopped at its face" if not within else "STOOD WITHIN IT"}, {gap:.2f} m from its box at the end (walker 0.38 m round)')
    errs = [e for e in c.errors() if 'render failed once' not in e]
    for e in errs[:5]: print('ERR', e[:300])
    c.stop(); print('all walks as they should be' if ok else 'SOME WALKS FAILED'); sys.exit(0 if ok else 1)
asyncio.run(main())
