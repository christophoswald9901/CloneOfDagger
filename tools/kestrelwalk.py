"""Walk Kestrel Tower's pass: python3 tools/kestrelwalk.py [seed]
Up the road from the south, through the gate and down the far side, with the touch stick on an iPad-sized screen (HOW=touch) and with the
keyboard, running (HOW=keys); then whether the wall closes the pass (HOW=closed): from the road on one side, how far out along the ridge one must
climb to get round to the other when the gate is taken as shut, by the game's own footing and solids. Nothing is drawn meanwhile, so the walker
goes at the game's own pace. HOW=touch|keys|closed runs one of them (the default: all; the keyboard is read only in a run without touch). Exits non-zero when a walk stalls or the wall can be strolled round."""
import asyncio, sys, os, json, math, time
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
SEED = int(sys.argv[1]) if len(sys.argv) > 1 else 0
HOWS = os.environ.get('HOW', 'touch,keys,closed').split(',')
SETUP = r"""((zs,zn)=>{const g=__game,S=g.SITES.find(s=>s.id==='kestrel'),P=g.G.player,T=g.Wild.tracks,a=T[S.track].filter(p=>p[1]-S.z<zs&&Math.hypot(p[0]-S.x,p[1]-S.z)<zs+60),b=T[S.overTrack].filter(p=>p[1]-S.z>zn);
 const W=window._way=a.reverse().concat(b.slice(1)); g.settings.dbgStamina=true; g.G.weather='clear'; g.Wild.prime(...W[0]); P.pos.set(W[0][0],g.terrainH(...W[0]),W[0][1]); P.pitch=0; window._q=0; window._min=[];
 window._steer=setInterval(()=>{ const p=P.pos; while(window._q<W.length-1&&Math.hypot(W[window._q][0]-p.x,W[window._q][1]-p.z)<4) window._q++; const t=W[window._q]; P.yaw=Math.atan2(-(t[0]-p.x),-(t[1]-p.z)); },40); // (steered along the road as one would)
 return W.length;})"""
STATE = "(()=>{const g=__game,S=g.SITES.find(s=>s.id==='kestrel'),p=g.G.player.pos;return JSON.stringify([p.x-S.x,p.z-S.z,p.y,g.terrainH(p.x,p.z),window._q,window._way.length,g.G.player.hp])})()"
CLOSED = r"""(()=>{const g=__game,S=g.SITES.find(s=>s.id==='kestrel'),A=g.G.city,H=g.terrainH,[gx,gz]=S.gate,N=300,Z=70,out=[];
 const free=(x,z,y)=>{const p={x,z,y}; g.collide(A,p,0.38,y,1.75); return Math.hypot(p.x-x,p.z-z)<0.25;}, sl=new Map(), slope=(x,z)=>{const k=x*4096+z;let v=sl.get(k);if(v===undefined)sl.set(k,v=g.terrainSlope(S.x+x,S.z+z));return v;};
 const run=(lim,way,open)=>{ const st=way>0?[14,45]:[-9,-50], seen=new Set(), Q=[[st[0],st[1]]]; seen.add(st[0]*4096+st[1]);
   while(Q.length){ const [x,z]=Q.pop(); if(way>0?z<=-45:z>=45) return [x,z]; const h0=H(S.x+x,S.z+z);
     for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){ const u=x+a,v=z+b,k=u*4096+v; if(Math.abs(u)>lim||Math.abs(v)>Z||seen.has(k)) continue; if(!open&&Math.hypot(u+S.x-gx,v+S.z-gz)<4) continue; // (the gate taken as shut)
       const h=H(S.x+u,S.z+v); if(h>h0+0.01&&slope(u,v)>1.2) continue; if(!free(S.x+u,S.z+v,h)) continue; seen.add(k); Q.push([u,v]); } }
   return null; };
 for(const way of [1,-1]){ let l=null; for(const lim of [30,45,60,80,100,130,160,200,250,300]) if(run(lim,way)){ l=lim; break; } out.push(l); } out.push(!!run(30,1,true)&&!!run(30,-1,true)); return JSON.stringify(out);})()"""

async def touch(c, typ, pts): await c.send('Input.dispatchTouchEvent', type=typ, touchPoints=[{'x': x, 'y': y, 'id': 0} for x, y in pts])

async def main(HOWS):
    c = CDP(); W, H = 1180, 820; ok = True
    if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={SEED}', w=W, h=H, timeout=240): print('boot failed'); c.stop(); sys.exit(2)
    await c.ev("(()=>{const R=__game.renderer(); R.render=()=>{};})()")
    if 'touch' in HOWS:
        await c.send('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=1, mobile=True); await c.send('Emulation.setTouchEmulationEnabled', enabled=True, maxTouchPoints=5)
        await touch(c, 'touchStart', [(600, 400)]); await touch(c, 'touchEnd', [])
    await c.new_game(); await c.ev(f"__game.Input.fallback={'false' if 'touch' in HOWS else 'true'}"); await asyncio.sleep(1)
    for how in [h for h in HOWS if h != 'closed']:
        span = 140 if how == 'touch' else 240; await c.ev(SETUP + f'({span},{-span})'); await asyncio.sleep(2)
        if how == 'touch': await touch(c, 'touchStart', [(200, 640)]); await touch(c, 'touchMove', [(200, 600)]); await touch(c, 'touchMove', [(200, 560)])
        else: await c.key('ShiftLeft', True); await c.key('KeyW', True)
        t0 = time.time(); path = []
        while time.time() - t0 < 150:
            await asyncio.sleep(0.25); p = json.loads(await c.ev(STATE)); path.append(p)
            if p[4] >= p[5] - 1 or (len(path) > 24 and math.hypot(p[0] - path[-20][0], p[1] - path[-20][1]) < 0.5): break
        if how == 'touch': await touch(c, 'touchEnd', [])
        else: await c.key('KeyW', False); await c.key('ShiftLeft', False)
        await c.ev('clearInterval(window._steer)')
        a, b = path[0], path[-1]; done = b[4] >= b[5] - 1; ok &= done; top = max(p[2] for p in path); d = sum(math.hypot(path[k][0] - path[k - 1][0], path[k][1] - path[k - 1][1]) for k in range(1, len(path)))
        print(f"{how}: {'through' if done else 'STALLED'}, from ({a[0]:.0f}, {a[1]:.0f}) at {a[2]:.0f} m over the crest at {top:.0f} m to ({b[0]:.0f}, {b[1]:.0f}) at {b[2]:.0f} m; {d:.0f} m in {time.time() - t0:.0f} s; feet off the ground by up to {max(abs(p[2] - p[3]) for p in path):.2f} m; touch controls {await c.ev('__game.Input.touch')}; health {b[6]}")
    if 'closed' in HOWS:
        await c.ev("(()=>{const g=__game,S=g.SITES.find(s=>s.id==='kestrel');g.Wild.prime(S.x,S.z);g.G.player.pos.set(S.x+12,g.terrainH(S.x+12,S.z+30),S.z+30);})()")
        for _ in range(60):
            await asyncio.sleep(0.25)
            if await c.ev("(()=>{const W=__game.Wild; if(W.job){window._vn=0;return false;} return (window._vn=(window._vn||0)+1)>=4;})()"): break
        *r, through = json.loads(await c.ev(CLOSED)); shut = through and all(v is None or v >= 100 for v in r); ok &= shut
        print(f"the wall {'closes the pass' if shut else 'CAN BE STROLLED ROUND'}: with the gate shut, the way round needs a climb out to (m from the road) {['more than 300' if v is None else v for v in r]} going north, going south; through the open gate: {'yes' if through else 'NO'}")
    for e in [e for e in c.errors() if 'render failed once' not in e][:5]: print('ERR', e[:300])
    c.stop(); return ok
r = [asyncio.run(main([h])) for h in HOWS]
sys.exit(0 if all(r) else 1)
