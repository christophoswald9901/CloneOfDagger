"""Photographs of the Ninefold Stones: python3 tools/stoneshots.py OUTDIR [seed ...]  -> OUTDIR/s{seed}_{view}.png and OUTDIR/sheet_s{seed}.jpg
Views on the road coming up, where a journey along it stops (stopR), inside the ring, on the bank, from the air, and from 400 to 1000 m off
on the ground, to see whether the ring stands on the skyline. VIEWS=a,b takes only some; HOUR=h sets the time of day (default 11);
Q=... is added to the game's address (e.g. Q=home=base); EXTRA=json adds views of your own (see VIEWS)."""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tools/out/stones'
SEEDS = [int(a) for a in sys.argv[2:]] or [0]
ONLY = os.environ.get('VIEWS', '').split(',') if os.environ.get('VIEWS') else None
HOUR = float(os.environ.get('HOUR', '11'))
Q = os.environ.get('Q', '')

# each view: [name, where, what is looked at, eye height above the ground (None: standing), target height above the ground there]
# where and what: (x, z) from the site's middle; 'stop' is where a journey up the road stops (stopR); ('road', k) is the k-th point of its road;
# ('roadd', d) the point of the road d from the middle; ('ring', f, a) is f times the ring's radius out at a degrees (0: +x, 90: +z)
VIEWS = [
    ['road_low', ('road', 4), (0, 0), None, 4],        # on the road, some 250 m below, the hilltop ahead
    ['road_up', ('road', 2), (0, 0), None, 4],         # on the road some 120 m out, nearing the brow
    ['d60', ('roadd', 60), (0, 0), None, 3], ['d70', ('roadd', 70), (0, 0), None, 3], ['d85', ('roadd', 85), (0, 0), None, 3], ['d100', ('roadd', 100), (0, 0), None, 3], ['d120', ('roadd', 120), (0, 0), None, 3], ['d140', ('roadd', 140), (0, 0), None, 3], ['d170', ('roadd', 170), (0, 0), None, 3],  # on the road so far from the middle (for the travel stop)
    ['stop', 'stop', (0, 0), None, 3],                 # where a journey up the road stops
    ['entrance', ('ring', 2.3, 128), (0, 0), None, 2],  # at the bank's gap where the road comes in
    ['inside', ('ring', 0.55, 128), ('ring', 1, -45), None, 3],  # inside the ring, looking across it
    ['inside_k', ('ring', 0.5, 300), ('king',), None, 4],  # inside, looking out through the way in to the king stone beyond
    ['bank', ('ring', 1.85, 20), (0, 0), None, 2],     # on the far side, on the bank's crest, looking in
    ['air_sw', (-260, 230), (0, 0), 150, 0],           # from the air, over the road
    ['air_top', (40, 60), (0, 0), 260, 0],             # nearly overhead
    ['far_400', ('far', 400, 135), (0, 0), None, 6],   # on the ground, 400 m off along the road
    ['far_550', ('far', 550, 300), (0, 0), None, 6],   # 550 m off to the other side
    ['far_700', ('far', 700, 180), (0, 0), None, 6],
    ['far_1000', ('far', 1000, 180), (0, 0), None, 6],
]
VIEWS += json.loads(os.environ.get('EXTRA', '[]'))  # EXTRA='[["name", where, what, eye, target height], ...]': more views, as above (lists for tuples)
JS = r"""((V,H)=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),P=g.G.player,R=S.ring||13;
 const at=w=>{ if(w==='stop'){ const r=S.road; let p=r[r.length-1]; for(let k=r.length-1;k>0;k--){const [ax,az]=r[k],[bx,bz]=r[k-1]; for(let t=0;t<=1;t+=0.01){const x=ax+(bx-ax)*t,z=az+(bz-az)*t; if(g.siteStopD(S,x,z)<S.stopR) return [x,z];}} return p; }
   if(w[0]==='road') return S.road[w[1]];
   if(w[0]==='roadd'){ const r=S.road; for(let k=1;k<r.length;k++){const [ax,az]=r[k-1],[bx,bz]=r[k]; for(let t=0;t<=1;t+=0.005){const x=ax+(bx-ax)*t,z=az+(bz-az)*t; if(Math.hypot(x-S.x,z-S.z)>=w[1]) return [x,z];}} return r[r.length-1]; } if(w[0]==='king') return S.king||[S.x+30,S.z+22];
   if(w[0]==='ring'){ const d=w[1]*R, a=w[2]*Math.PI/180; return [S.x+Math.cos(a)*d,S.z+Math.sin(a)*d]; }
   if(w[0]==='far') return window._farAt||[S.x+Math.cos(w[2]*Math.PI/180)*w[1],S.z+Math.sin(w[2]*Math.PI/180)*w[1]];
   return [S.x+w[0],S.z+w[1]]; };
 const [name,w,t,fly,th]=V, [x,z]=at(w), [tx,tz]=at(t);
 g.G.time=H*60+g.G.time-(g.G.time%1440); g.G.weather='clear'; g.Wild.prime(x,z); const gy=g.terrainH(x,z);
 const ey=fly==null?gy+1.6:gy+fly, ty=g.terrainH(tx,tz)+th; P.pos.set(x,fly==null?gy:gy+fly,z); P.yaw=Math.atan2(-(tx-x),-(tz-z)); P.pitch=Math.atan2(ty-ey,Math.hypot(tx-x,tz-z));
 if(fly!=null){g.settings.dbgFly=true; g.setFlying(true);} else {g.settings.dbgFly=false; g.setFlying(false);} return JSON.stringify({x:Math.round(x-S.x),z:Math.round(z-S.z),gy:+gy.toFixed(1),d:Math.round(Math.hypot(x-S.x,z-S.z))});})"""

# far views: open ground so far off, as near the given bearing as can be, from which the crown is in sight over the land with no wood
# between (CANDS), and then no tree of the chunks round it either (BLOCKED: trees whose tops rise into the line of sight, once loaded)
CANDS = r"""((D,a0)=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),raw=g.terrainRaw,fm=(x,z)=>g.Wild.env.forestMask(x,z,raw(x,z)),out=[];
 for(let da=0;da<=180;da+=5) for(const sg of (da?[1,-1]:[1])){ const a=(a0+sg*da)*Math.PI/180, x=S.x+Math.cos(a)*D, z=S.z+Math.sin(a)*D, y=raw(x,z)+1.6; if(y<g.SEA+3||g.riverNear(x,z,20)) continue;
   const d=Math.hypot(S.x-x,S.z-z), gx=S.x+(x-S.x)/d*(S.ring||13), gz=S.z+(z-S.z)/d*(S.ring||13), gt=raw(gx,gz)+8; // (the head of the nearer stones)
   let ok=true; for(let k=0;k<40&&ok;k++){ const t=k/40, px=x+(gx-x)*t, pz=z+(gz-z)*t; if(raw(px,pz)>y+(gt-y)*t-0.5) ok=false; else if(t<0.9&&fm(px,pz)>0.12) ok=false; }
   for(const [u,v] of [[25,0],[-25,0],[0,25],[0,-25],[0,0]]) if(fm(x+u,z+v)>0.05) ok=false;
   if(ok) out.push([x,z]); }
 return JSON.stringify(out.slice(0,12));})"""
BLOCKED = r"""((x,z)=>{const g=__game,S=g.SITES.find(s=>s.id==='stones'),raw=g.terrainRaw,y=raw(x,z)+1.6,top=raw(S.x,S.z)+9,dx=S.x-x,dz=S.z-z,L=Math.hypot(dx,dz),K={oak0:[6,10],oak1:[6,10],oak2:[6,10],pine:[5,12],dead:[5.4,9],beech:[7.2,11],willow:[6.4,6.4],birch:[4.4,9.5],thorn:[4.2,3.4],cypress:[2.1,7],grove:[9.5,7]};let n=0;
 for(const c of g.Wild.chunks.values()){ if(!c.done) continue; for(const k in K){ for(const [tx,ty,tz,s] of c.fl[k]||[]){ const t=((tx-x)*dx+(tz-z)*dz)/(L*L); if(t<0.002||t>0.9) continue; const lat=Math.abs((tx-x)*dz-(tz-z)*dx)/L; if(lat>K[k][0]*s*0.5+0.5) continue; if(ty+K[k][1]*s>y+(top-y)*t) n++; } } }
 return n;})"""

async def far_spot(c, D, a0):
    cands = json.loads(await c.ev(CANDS + f'({D},{a0})'))
    best = None
    for x, z in cands:
        await c.ev(f"__game.Wild.prime({x},{z}); __game.G.player.pos.set({x},__game.terrainH({x},{z}),{z})"); await asyncio.sleep(3)
        n = await c.ev(BLOCKED + f'({x},{z})')
        if best is None or n < best[0]: best = (n, x, z)
        if n == 0: break
    if best: await c.ev(f"window._farAt=[{best[1]},{best[2]}]")
    return best

async def main():
    from PIL import Image, ImageDraw
    os.makedirs(OUT, exist_ok=True)
    for seed in SEEDS:
        c = CDP()
        if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={seed}' + ('&' + Q if Q else ''), timeout=240): print('boot failed'); c.stop(); return
        await c.new_game(); await asyncio.sleep(1)
        await c.ev("document.getElementById('msgs').style.display='none'; document.getElementById('hint').style.display='none'; const f=__game.G.flags.found||(__game.G.flags.found={}); f.stones=1")
        shots = []
        for V in VIEWS:
            if ONLY and V[0] not in ONLY: continue
            if V[1][0] == 'far': print('  far spot (trees in the way, x, z):', await far_spot(c, V[1][1], V[1][2]))
            r = await c.ev(JS + '(' + json.dumps(V) + ',' + str(HOUR) + ')')
            await asyncio.sleep(float(os.environ.get('WAIT', '7')))
            f = f'{OUT}/s{seed}_{V[0]}.png'; await c.shot(f); shots.append((V[0], f)); print(seed, V[0], r)
        errs = [e for e in c.errors() if 'render failed once' not in e]
        for e in errs[:5]: print('ERR', e[:300])
        c.stop()
        if shots:  # a labelled contact sheet
            ims = [Image.open(f).convert('RGB') for _, f in shots]; w, h = 784, 400; cols = 2; rows = (len(ims) + 1) // 2
            sheet = Image.new('RGB', (w * cols, h * rows), (20, 20, 20)); d = ImageDraw.Draw(sheet)
            for k, ((nm, _), im) in enumerate(zip(shots, ims)):
                im = im.resize((w, h)); sheet.paste(im, ((k % cols) * w, (k // cols) * h)); d.rectangle([(k % cols) * w, (k // cols) * h, (k % cols) * w + 150, (k // cols) * h + 18], fill=(0, 0, 0)); d.text(((k % cols) * w + 4, (k // cols) * h + 3), f's{seed} {nm}', fill=(255, 255, 255))
            sheet.save(f'{OUT}/sheet_s{seed}.jpg', quality=88)
asyncio.run(main())
