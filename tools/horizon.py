"""What can be made out ahead: the far villages, farms and landmarks (src/03_wild_far.js) on and off, from the same spots.
python3 tools/horizon.py OUTDIR [seed ...]
For each view it draws the same frame three times: without the far forms (as it was before them), with them, and with the near buildings
left out too. It writes before/after pairs (OUTDIR/s{seed}_{view}.png, and contact sheets) and counts the pixels each adds that stand out
from what lies behind them (CONTRAST levels of 255 or more), as the game draws them (PX wide pixels at the tablet's size).
A stop has something ahead when buildings make at least MIN such pixels in the view along the walk.
SET=walk (default): the walks of tools/wild.py, WALK=home or beyond (both when not given), a view every STEP metres
SET=spots: Pilgrim's Rise, high ground, low ground by the coast, villages from 500 to 1500 m, the air
COND=noon (default), dusk, night, dawn, rain, overcast"""
import asyncio, sys, os, json, base64, io
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
import wild
from PIL import Image, ImageDraw
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tools/out/horizon'
SEEDS = [int(a) for a in sys.argv[2:]] or [0]
COND = os.environ.get('COND', 'noon'); SET = os.environ.get('SET', 'walk'); MIN = int(os.environ.get('MIN', '10')); CONTRAST = int(os.environ.get('CONTRAST', '12'))
WALKS = [os.environ['WALK']] if os.environ.get('WALK') else ['home', 'beyond']
TIMES = {'noon': (12, 'clear'), 'dusk': (19, 'clear'), 'night': (22.5, 'clear'), 'dawn': (6.2, 'clear'), 'rain': (14, 'rain'), 'overcast': (14, 'overcast')}
SPOTS = r"""(()=>{const g=__game,W=g.World,S=g.Settle,raw=g.terrainRaw,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),V={};
 const los=(x,z,y,px,pz,top)=>{const d=Math.hypot(px-x,pz-z),n=Math.ceil(d/25);for(let k=1;k<n;k++){const t=k/n;if(raw(x+(px-x)*t,z+(pz-z)*t)>y+(top-y)*t)return false;}return true;};
 const wood=(x,z,px,pz)=>{let n=0;for(let k=1;k<12;k++){const t=k/12,a=x+(px-x)*t,b=z+(pz-z)*t;if(g.Wild.env.forestMask(a,b,raw(a,b))>0.3)n++;}return n;};
 const P=g.G.player; V.rise=[P.pos.x,P.pos.z,P.yaw,-0.06,null]; V.rise_back=[P.pos.x,P.pos.z,P.yaw+Math.PI,0.0,null];
 // a village in plain sight from so far off, on the open ground
 const vs=S.list.filter(v=>v.kind==='village'&&Math.hypot(v.x,v.z)>2500); for(const D of [500,700,1000,1400]){let best=null; for(const v of vs)for(let a=0;a<16;a++){const x=v.x+Math.cos(a*.3927)*D,z=v.z+Math.sin(a*.3927)*D,h=raw(x,z);if(h<3||h>140)continue;if(g.riverNear(x,z,12))continue;if(!los(x,z,h+1.7,v.x,v.z,raw(v.x,v.z)+4))continue;const w=wood(x,z,v.x,v.z);if(w)continue;const sc=Math.abs(h-60)+Math.hypot(v.x,v.z+4000)/400;if(!best||sc<best[0])best=[sc,x,z,v];}
   if(best)V['village_'+D]=[best[1],best[2],look(best[1],best[2],best[3].x,best[3].z),-0.02,null];}
 // the same over low ground, where the haze is thickest
 for(const D of [600,900]){let best=null; for(const v of S.list.concat())for(let a=0;a<16;a++){const x=v.x+Math.cos(a*.3927)*D,z=v.z+Math.sin(a*.3927)*D,h=raw(x,z);if(h<2||h>22)continue;if(g.riverNear(x,z,12))continue;if(!los(x,z,h+1.7,v.x,v.z,raw(v.x,v.z)+4)||wood(x,z,v.x,v.z))continue;const sc=h+Math.hypot(v.x,v.z)/2000;if(!best||sc<best[0])best=[sc,x,z,v];}
   if(best)V['low_'+D]=[best[1],best[2],look(best[1],best[2],best[3].x,best[3].z),-0.01,null];}
 const ml=g.POI.list.filter(p=>p.kind==='mill'); for(const D of [600,1000]){let best=null; for(const v of ml)for(let a=0;a<16;a++){const x=v.x+Math.cos(a*.3927)*D,z=v.z+Math.sin(a*.3927)*D,h=raw(x,z);if(h<3)continue;if(!los(x,z,h+1.7,v.x,v.z,raw(v.x,v.z)+7)||wood(x,z,v.x,v.z))continue;const sc=Math.hypot(v.x,v.z);if(!best||sc<best[0])best=[sc,x,z,v];}
   if(best)V['mill_'+D]=[best[1],best[2],look(best[1],best[2],best[3].x,best[3].z),0,null]; if(best)V['mill_air_'+D]=[best[1],best[2],look(best[1],best[2],best[3].x,best[3].z),-0.03,18];}
 { const v=vs.sort((a,b)=>Math.hypot(a.x,a.z+4500)-Math.hypot(b.x,b.z+4500))[0]; V.air_low=[v.x+700,v.z+500,look(v.x+700,v.z+500,v.x,v.z),-0.16,60]; V.air_mid=[v.x+1100,v.z+800,look(v.x+1100,v.z+800,v.x,v.z),-0.2,160]; V.air_high=[-2500,-6500,Math.atan2(-0.3,1),-0.22,360]; }
 return JSON.stringify(V);})()"""
# all the ground a view needs, built at once (the software renderer here draws few frames a second, and the game builds a little each frame)
BUILD = r"""(()=>{const W=__game.Wild,p=__game.G.player.pos,x=p.x,z=p.z; W.prime(x,z);
 for(const L of W.FAR){if(L.job){while(!L.job.next().done);L.job=null;}if(!L.at||L.stale||Math.hypot(L.at[0]-x,L.at[1]-z)>L.move)W.buildFarNow(L,x,z);}
 for(let n=0;n<80;n++){const w=W.wanted(x,z);if(!w.length)break;W.finish(w[0].i,w[0].j,W.genChunk(w[0].i,w[0].j));} W.refreshPools(x,z); return true;})()"""
FRAME = r"""(()=>{const g=__game,r=g.renderer(),A=g.G.area,cam=g.camera(),F=g.FarPlaces,c=r.domElement,gl=r.getContext(),w=c.width,h=c.height;
 const snap=()=>{r.render(A.scene,cam);const b=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,b);return [b,c.toDataURL('image/png').split(',')[1],r.info.render.calls,r.info.render.triangles];};
 const diff=(a,b)=>{let n=0,top=0;for(let i=0;i<a.length;i+=4)if(Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]))>=CONTRAST)n++;return n;};
 const near=on=>{for(const k of g.Wild.chunks.values())if(k.group)for(const o of k.group.children)if(o.userData.built)o.visible=on;};
 F.show(true);F.update();const on=snap();F.show(false);F.update();const off=snap();near(false);const none=snap();near(true);F.show(true);F.update();
 return JSON.stringify({w,h,far:diff(on[0],off[0]),near:diff(off[0],none[0]),calls:[off[2],on[2]],tri:[off[3],on[3]],fog:Math.round(A.scene.fog.far),y:Math.round(cam.position.y),a:off[1],b:on[1]});})()""".replace('CONTRAST', str(CONTRAST))

def sheet(items, path, cols):
    w, h = items[0][1].size; rows = (len(items) + cols - 1) // cols; out = Image.new('RGB', (w * cols, (h + 20) * rows)); d = ImageDraw.Draw(out)
    for k, (n, i) in enumerate(items): x, y = k % cols * w, k // cols * (h + 20); out.paste(i, (x, y + 20)); d.text((x + 6, y + 4), n, fill=(255, 255, 255))
    out.save(path, quality=90)

async def main():
    os.makedirs(OUT, exist_ok=True); total = {}
    for seed in SEEDS:
        c = CDP()
        if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={seed}', w=1180, h=820 + 87, timeout=240): print('boot failed', c.errors()[:2]); c.stop(); return  # (87: the window's own frame)
        await c.new_game()
        for _ in range(60):
            if await c.ev("!!(__game.G.player && __game.G.state === 'play')"): break
            await asyncio.sleep(0.5)
        await asyncio.sleep(1)
        for st in (WALKS if SET == 'walk' else ['spots']):
            js = SPOTS if SET == 'spots' else wild.WALK_V.replace('STEP', os.environ.get('STEP', '350')).replace('WHERE', repr(st))
            r = await c.ev(js)
            if str(r).startswith('ERR'): print(r); continue
            views = json.loads(r); items = []
            for name, (x, z, yaw, pitch, fly) in views.items():
                if os.environ.get('VIEWS') and name not in os.environ['VIEWS'].split(','): continue
                where = await c.ev(wild.PLACE.replace('ARGS', json.dumps([x, z, yaw, pitch, fly, 0, 1.5 if 'way_' in name else 8, name])))
                if not where or str(where).startswith('ERR'): print(seed, name, 'placement failed', str(where)[:300]); continue
                t, wx = TIMES[COND]; await c.ev(f"(()=>{{const G=__game.G;G.time={t}*60+G.time-(G.time%1440);G.weather='{wx}';G.weatherDay=Math.floor(G.time/1440);}})()")
                r = await c.ev(BUILD)
                if r is not True: print('  ', name, 'build failed', str(r)[:300])
                await asyncio.sleep(0.8)  # (a frame or two, for the sky, the sprites' turn and the loaded textures)
                for _ in range(4):
                    r = await c.ev(FRAME)
                    if str(r).startswith('{'): break
                    await asyncio.sleep(1)  # (a frame drawn while the game swaps something in its scene can fail, as in play, where the next one draws)
                if not str(r).startswith('{'): print(seed, name, 'no frame:', str(r)[:600]); continue
                d = json.loads(r); a, b = (Image.open(io.BytesIO(base64.b64decode(d.pop(k)))).convert('RGB') for k in 'ab')
                if max(a.resize((1, 1)).getpixel((0, 0))) < 3: print(seed, name, 'black: the graphics context was lost; run it again'); continue
                d['before'] = d['near'] >= MIN; d['after'] = d['near'] + d['far'] >= MIN
                if 'air' not in name: g = total.setdefault(f'{st} {"way" if "way" in name else "across" if "across" in name else "spots"}', [0, 0, 0]); g[0] += 1; g[1] += d['before']; g[2] += d['after']
                print(seed, name, where, json.dumps(d), flush=True)
                a.save(f'{OUT}/s{seed}_{name}_a.png'); b.save(f'{OUT}/s{seed}_{name}_b.png')
                items += [(f'{name}  before', a), (f'{name}  after', b)]
            if items: sheet(items, f'{OUT}/pairs_s{seed}_{st}.jpg', 4 if len(items) > 8 else 2); sheet([i for i in items if i[0].endswith('after')], f'{OUT}/after_s{seed}_{st}.jpg', 3)
        print(seed, 'errors:', [e[:300] for e in c.errors() if 'render failed once' not in e][:4]); c.stop()
    for k, (n, a, b) in total.items(): print(f'{k}: something ahead at {a} of {n} stops before, {b} of {n} after')
if __name__ == '__main__': asyncio.run(main())
