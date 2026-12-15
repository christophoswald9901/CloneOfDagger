"""The old home country (?home=base) and the halved one (?home=half, the default since 2026-12-14) side by side, from the same places: python3 tools/homepair.py OUTDIR [seed]
Each view is taken in both worlds and put side by side (left: the old, right: halved) in OUTDIR/pair_{view}.jpg, with all of them
in OUTDIR/pairs.jpg. A view either stands at a fixed place (Pilgrim's Rise, by Halewood House, Greywatch, the Ninefold Stones, all of
which stay where they are) or the same distance along the same way (out of Aldhaven by the North Gate road, on the road to Corrinvale),
which runs elsewhere in the halved land. VIEWS=a,b takes only some. The plans of the two from above: tools/landmap.py with QUERY=home=base and QUERY=home=half."""
import asyncio, sys, os, json, re
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tools/out/homepair'
SEED = int(sys.argv[2]) if len(sys.argv) > 2 else 0
ONLY = os.environ.get('VIEWS', '').split(',') if os.environ.get('VIEWS') else None
# the placing of a view (stepping off trunks and walls, priming the ground) is wild.py's
PLACE = re.search(r'PLACE = r"""(.*?)"""', open(os.path.join(os.path.dirname(__file__), 'wild.py')).read(), re.S).group(1)
# where each view stands, worked out in each world: {name: [x, z, yaw, pitch, fly or null, label]}
SPOTS = r"""(()=>{const g=__game,P=g.G.player,T=g.Wild.tracks.filter(t=>!t.lane),look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),V={};
 V.rise=[P.pos.x,P.pos.z,P.yaw,P.pitch,null,"Pilgrim's Rise, where a new game starts"];
 V.rise_inland=[P.pos.x,P.pos.z,0.1,-0.04,null,"Pilgrim's Rise, looking inland"];
 const along=(t,m)=>{let a=0,q=0;while(q<t.length-13&&a<m){a+=Math.hypot(t[q+1][0]-t[q][0],t[q+1][1]-t[q][1]);q++;}const p=t[q],n=t[Math.min(t.length-1,q+12)];return [p[0],p[1],look(p[0],p[1],n[0],n[1])];};
 { const N=T.filter(t=>Math.hypot(t[0][0],t[0][1])<700&&t[0][1]<-150).sort((a,b)=>Math.abs(a[0][0])-Math.abs(b[0][0]))[0]; if(N){const [x,z,y]=along(N,1500);V.road_out=[x,z,y,-0.03,null,'the North Gate road, 1.5 km out of Aldhaven'];const [x2,z2,y2]=along(N,3000);V.road_out3=[x2,z2,y2,-0.03,null,'the same road, 3 km out'];} }
 { const C=g.TOWNS[0]; let best=null; for(const t of T){const e=t[t.length-1],s=t[0];if(Math.min(Math.hypot(e[0]-C.x,e[1]-C.z),Math.hypot(s[0]-C.x,s[1]-C.z))>2600)continue;for(let q=0;q<t.length;q+=5){const d=Math.abs(t[q][1]+7000)+Math.abs(t[q][0]-C.x*0.5)*0.3;if(!best||d<best[0])best=[d,t,q];}}
   if(best){const [,t,q]=best,p=t[q],n=t[Math.min(t.length-1,q+12)];V.road_mid=[p[0],p[1],look(p[0],p[1],n[0],n[1]),-0.03,null,'on the way to Corrinvale, 7 km inland'];} }
 { const S=g.SITES.find(s=>s.id==='halewood'); if(S){const x=S.x+650,z=S.z+380;V.halewood=[x,z,look(x,z,S.x,S.z),-0.02,null,'by Halewood House, from the land east of its park'];} }
 { const S=g.SITES.find(s=>s.id==='greywatch'); const x=S.x+420,z=S.z-140;V.greywatch=[x,z,look(x,z,S.x,S.z),-0.04,25,'Greywatch from the land east of it, 25 m up']; }
 { const S=g.SITES.find(s=>s.id==='stones'); V.stones=[S.x-60,S.z+40,look(S.x,S.z,S.x-3000,S.z-2500),-0.05,null,'from the Ninefold Stones, looking out to the north-west']; }
 V.air_west=[-2600,-1800,look(-2600,-1800,-4000,-6000),-0.28,320,'from the air over the west country'];
 V.air_north=[400,-6200,look(400,-6200,-1200,-11500),-0.25,340,'from the air, looking north to Corrinvale'];
 return JSON.stringify(V);})()"""

async def capture(query, tag):
    c = CDP()
    if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={SEED}{query}', timeout=300): print(tag, 'boot failed', c.errors()[:2]); c.stop(); return {}
    await c.new_game()
    for _ in range(40):
        if await c.ev("!!(__game.G.player && __game.G.state === 'play')"): break
        await asyncio.sleep(0.5)
    await asyncio.sleep(2)
    await c.ev("document.getElementById('msgs').style.display='none'; document.getElementById('hint').style.display='none'; document.getElementById('status').style.display='none'")
    spots = json.loads(await c.ev(SPOTS)); out = {}
    for name, (x, z, yaw, pitch, fly, label) in spots.items():
        if ONLY and name not in ONLY: continue
        # (stepping only a little off the way: a spot 1.5 m clear of trunks and walls; at the Rise an open heading within 0.6 rad of the one asked)
        where = await c.ev(PLACE.replace('ARGS', json.dumps([x, z, yaw, pitch, fly, 0.6 if name == 'rise_inland' else 0, 3 if name.startswith('rise') else 1.5, name])))
        if not where or str(where).startswith('ERR'): print(tag, name, 'placement failed', str(where)[:200]); continue
        await asyncio.sleep(float(os.environ.get('WAIT', '6')))
        f = f'{OUT}/{tag}_{name}.png'; await c.shot(f); out[name] = (f, label); print(tag, name, where)
    print(tag, 'errors:', [e[:200] for e in c.errors() if 'render failed once' not in e][:3]); c.stop(); return out

def pair(a, b, label, path):
    A, B = Image.open(a).convert('RGB'), Image.open(b).convert('RGB'); w = 960; A = A.resize((w, int(A.height * w / A.width))); B = B.resize((w, int(B.height * w / B.width)))
    S = Image.new('RGB', (2 * w + 8, A.height + 26), (20, 20, 20)); S.paste(A, (0, 26)); S.paste(B, (w + 8, 26)); d = ImageDraw.Draw(S)
    d.text((6, 6), f"The old home country: {label}", fill=(255, 255, 255)); d.text((w + 14, 6), f'Halved: {label}', fill=(255, 230, 140)); S.save(path, quality=88); return S

async def main():
    os.makedirs(OUT, exist_ok=True)
    base = await capture('&home=base', 'base'); half = await capture('&home=half', 'half'); rows = []
    for name in base:
        if name in half: rows.append(pair(base[name][0], half[name][0], base[name][1], f'{OUT}/pair_{name}.jpg')); print('pair', name)
    if rows:
        S = Image.new('RGB', (rows[0].width, sum(r.height for r in rows))); y = 0
        for r in rows: S.paste(r, (0, y)); y += r.height
        S.save(f'{OUT}/pairs.jpg', quality=82)
asyncio.run(main())
