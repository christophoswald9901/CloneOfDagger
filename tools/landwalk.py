"""Walk a land of its own (src/08_land.js) on foot, as a player would, and check its ways and its refusals: python3 tools/landwalk.py [LAND]
For Yarnbury: from the start up the north hump and over its bridge, down the coombe's side into the fair, through it and out over the south
hump and on down the lane to Fernby; then try to climb the carrier's bank from inside the fair, walk up Holley's lane onto the downs, and walk off the edge of the map.
Prints each leg (reached or where it stopped, the highest and lowest ground on it) and exits non-zero on a failure."""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
LAND = sys.argv[1] if len(sys.argv) > 1 else 'yarnbury'
# legs: [name, start (None: go on from where you are), target, what must happen ('reach' or 'stop'), extra check]
LEGS = {'yarnbury': [
    ['up the north hump', [-56, -129], [14.7, -105.5], 'reach', 'top>24'],
    ['over the north bridge', None, [40.2, -79.6], 'reach', 'top>33'],
    ['down the coombe side into the fair', None, [42, -18], 'reach', ''],
    ['to the crossing of the ways', None, [28, -4], 'reach', ''],
    ['down Fernby\'s lane through the fair', None, [30, 40], 'reach', ''],
    ['up to the south bridge', None, [44.4, 76.9], 'reach', ''],
    ['over the south bridge', None, [17.3, 101.2], 'reach', 'top>33'],
    ['down the hillside towards Fernby', None, [8, 116], 'reach', ''],
    ['on down Fernby\'s lane to the valley floor', None, [-28, 186], 'reach', ''],
    ['along the hills\' foot to the brook', None, [-118, 238], 'reach', ''],
    ['over the ford and on to Fernby', None, [-166, 345], 'reach', ''],
    ['up the bank from inside the fair', [16, 45], [-40, 45], 'stop', 'top<26 and x>-8'],
    ['up the lane to Holley onto the downs', [60, -14], [190, -100], 'reach', 'top>50'],
    ['off the east edge of the map', [400, 0], [520, 0], 'stop', 'x<440'],
]}[LAND]
GO = r"""(()=>{const g=__game,A=g.G.area,P=g.G.player,[tx,tz]=A.toWorld(TX,TZ);window.__lw=[tx,tz];
  if(SX!==null){const [sx,sz]=A.toWorld(SX,SZ);g.settings.dbgFly=false;g.setFlying(false);P.pos.set(sx,A.heightAt(sx,sz)+0.3,sz);P.vy=0;}return 1;})()"""
STEP = r"""(()=>{const g=__game,A=g.G.area,P=g.G.player,[tx,tz]=window.__lw,[ox,oz]=A.toWorld(0,0);P.yaw=Math.atan2(-(tx-P.pos.x),-(tz-P.pos.z));P.pitch=0;
  return JSON.stringify({d:+Math.hypot(tx-P.pos.x,tz-P.pos.z).toFixed(1),x:+(P.pos.x-ox).toFixed(1),z:+(P.pos.z-oz).toFixed(1),y:+P.pos.y.toFixed(2)});})()"""
async def leg(c, start, target, limit=480):
    await c.ev(GO.replace('TX', str(target[0])).replace('TZ', str(target[1])).replace('SX!==null', 'true' if start else 'false').replace('SX', str(start[0] if start else 0)).replace('SZ', str(start[1] if start else 0)))
    best, stuck, top, lo, r = 1e9, 0, -1e9, 1e9, None
    for _ in range(limit):
        await asyncio.sleep(0.25); r = json.loads(await c.ev(STEP)); top = max(top, r['y']); lo = min(lo, r['y'])
        if r['d'] < 1.8: break
        stuck = stuck + 1 if r['d'] > best - 0.05 else 0; best = min(best, r['d'])
        if stuck > 24: break
    r['top'] = top; r['lo'] = lo; return r
async def main():
    c = CDP(int(os.environ.get('CDP_PORT', '9421')))
    if not await c.boot('http://127.0.0.1:8765/index.html', w=360, h=220, timeout=240): print('boot failed', c.errors()[:2]); sys.exit(1)
    await c.ev(f"""(()=>{{const g=__game;g.Survey.pending={json.dumps(LAND)};g.beginNewGame({{name:'T',race:'Townborn',cls:'Warrior',attr:{{STR:50,INT:50,WIL:50,AGI:50,END:50,PER:50,SPD:50,LUC:50}}}});g.UI.close(true);g.Input.fallback=true;
      g.settings.dbgStamina=true;g.settings.music=0;g.settings.sfx=0;g.G.time=Math.floor(g.G.time/1440)*1440+11*60;const r=g.renderer();r.render=function(){{}};return 1;}})()""")  # (nothing is drawn while walking)
    await asyncio.sleep(2); ok = True
    await c.key('KeyW', True)
    for name, start, target, want, extra in LEGS:
        if start: await c.key('KeyW', False); await asyncio.sleep(0.3)
        if start: await c.ev(GO.replace('TX', str(target[0])).replace('TZ', str(target[1])).replace('SX!==null', 'true').replace('SX', str(start[0])).replace('SZ', str(start[1]))); await asyncio.sleep(1.5); await c.key('KeyW', True)
        r = await leg(c, start if not start else None, target)
        reached = r['d'] < 1.8; good = reached if want == 'reach' else not reached
        if extra: good = good and eval(extra, {}, {'top': r['top'], 'lo': r['lo'], 'x': r['x'], 'z': r['z']})
        ok = ok and good
        print(f"{'ok  ' if good else 'FAIL'} {name}: {'reached' if reached else 'stopped'} at ({r['x']}, {r['z']}), ground {r['lo']}–{r['top']} m, {r['d']} m short")
    await c.key('KeyW', False)
    errs = [e for e in c.errors() if 'render failed once' not in e]
    for e in errs[:5]: print('ERR', e[:300])
    c.stop(); sys.exit(0 if ok and not errs else 1)
asyncio.run(main())
