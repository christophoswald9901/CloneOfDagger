"""Photographs of Kestrel Tower and its pass: python3 tools/kestrelshots.py OUTDIR [seed ...]  -> OUTDIR/s{seed}_{view}.png and OUTDIR/sheet_s{seed}.jpg
Views on the road coming up from either side, where a journey stops (stopR), at the gate and through it, down the far side, and from the air.
VIEWS=a,b takes only some; HOUR=h sets the time of day (default 11); WAIT=s the most each view is given to load (default 12);
SHEET=name names the contact sheet; EXTRA=json adds views of your own (as below, lists for tuples)."""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tools/out/kestrel'
SEEDS = [int(a) for a in sys.argv[2:]] or [0]
ONLY = os.environ.get('VIEWS', '').split(',') if os.environ.get('VIEWS') else None
HOUR = float(os.environ.get('HOUR', '11'))

# each view: [name, where, what is looked at, eye height above the ground (None: standing), target height above the ground there]
# where and what: (x, z) from the site's middle (z grows to the south); ('s', z) and ('n', z): on the road there, south or north of the gate;
# 'stop' and 'stop_n': where a journey along the road stops, coming from the south or the north; 'gate': the gate; 'tower': the tower
VIEWS = [
    ['s800', ('s', 800), 'gate', None, 8], ['s520', ('s', 520), 'gate', None, 8], ['s280', ('s', 280), 'gate', None, 8], ['s130', ('s', 130), 'gate', None, 7],
    ['stop', 'stop', 'gate', None, 6], ['s35', ('s', 35), 'gate', None, 4], ['gate_n', ('s', 12), ('n', -200), None, 4], ['down_n', ('n', -22), ('n', -500), None, 2],
    ['n30', ('n', -40), 'gate', None, 5], ['stop_n', 'stop_n', 'gate', None, 6], ['n150', ('n', -150), 'gate', None, 7], ['n400', ('n', -400), 'gate', None, 8], ['n800', ('n', -800), 'gate', None, 8],
    ['down_s', ('s', 24), ('s', 500), None, 2], ['air_s', (-120, 200), 'gate', 90, 0], ['air_n', (130, -190), 'gate', 90, 0], ['air_top', (30, 60), 'gate', 130, 0], ['air_far', (-500, 900), 'gate', 260, 0],
]
VIEWS += json.loads(os.environ.get('EXTRA', '[]'))
JS = r"""((V,H)=>{const g=__game,S=g.SITES.find(s=>s.id==='kestrel'),P=g.G.player,L=S.road.concat([]),N=S.over||[[S.x+14,S.z+20],[S.x+14,S.z-900]];
 const along=(r,z)=>{ for(let k=1;k<r.length;k++){const [ax,az]=r[k-1],[bx,bz]=r[k]; if((az-z)*(bz-z)<=0&&az!==bz){const t=(z-az)/(bz-az);return [ax+(bx-ax)*t,z];}} return r[r.length-1]; };
 const stop=r=>{ for(let k=r.length-1;k>0;k--){const [ax,az]=r[k],[bx,bz]=r[k-1]; for(let t=0;t<=1;t+=0.01){const x=ax+(bx-ax)*t,z=az+(bz-az)*t; if(g.siteStopD(S,x,z)<S.stopR) return [x,z];}} return r[0]; };
 const at=w=>w==='stop'?stop(L):w==='stop_n'?stop(N):w==='gate'?(S.gate||S.stopAt):w==='tower'?[S.x-24,S.z+6]:w[0]==='s'?along(L[0][1]>S.z+w[1]?N:L,S.z+w[1]):w[0]==='n'?along(N,S.z+w[1]):[S.x+w[0],S.z+w[1]];
 const [name,w,t,fly,th]=V, [x,z]=at(w), [tx,tz]=at(t);
 g.G.time=H*60+g.G.time-(g.G.time%1440); g.G.weather='clear'; g.Wild.prime(x,z); const gy=g.terrainH(x,z);
 const ey=fly==null?gy+1.6:gy+fly, ty=g.terrainH(tx,tz)+th; P.pos.set(x,fly==null?gy:gy+fly,z); P.yaw=Math.atan2(-(tx-x),-(tz-z)); P.pitch=Math.atan2(ty-ey,Math.hypot(tx-x,tz-z));
 g.settings.dbgFly=fly!=null; g.setFlying(fly!=null); return JSON.stringify({x:Math.round(x-S.x),z:Math.round(z-S.z),gy:+gy.toFixed(1)});})"""

async def main():
    from PIL import Image, ImageDraw
    os.makedirs(OUT, exist_ok=True)
    for seed in SEEDS:
        c = CDP()
        if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={seed}', timeout=240): print('boot failed', c.errors()[:3]); c.stop(); return
        await c.ev("(()=>{const R=__game.renderer(), r=R.render; window._draw=0; R.render=function(...a){ if(window._draw>0){ r.apply(this,a); if(a[0]===__game.G.city.scene) window._draw--; } };})()")  # (nothing is drawn but what is photographed: headless drawing is slow)
        await c.new_game(); await asyncio.sleep(1)
        await c.ev("document.getElementById('msgs').style.display='none'; document.getElementById('hint').style.display='none'; const f=__game.G.flags.found||(__game.G.flags.found={}); f.kestrel=1")
        shots = []
        for V in [V for V in VIEWS if not ONLY or V[0] in ONLY]:
            r = await c.ev(JS + '(' + json.dumps(V) + ',' + str(HOUR) + ')')
            for _ in range(int(float(os.environ.get('WAIT', '12')) / 0.2)):  # (until the ground round about is built, at most WAIT seconds)
                await asyncio.sleep(0.2)
                if await c.ev("(()=>{const W=__game.Wild; if(W.job){window._vn=0;return false;} return (window._vn=(window._vn||0)+1)>=4;})()"): break
            await c.ev("window._vn=0; window._draw=3")  # three frames are drawn, then the picture is taken
            for _ in range(60):
                await asyncio.sleep(0.1)
                if await c.ev('window._draw<=0'): break
            f = f'{OUT}/s{seed}_{V[0]}.png'; await c.shot(f); shots.append((V[0], f)); print(seed, V[0], r)
        for e in [e for e in c.errors() if 'render failed once' not in e][:5]: print('ERR', e[:300])
        c.stop()
        if shots:  # a labelled contact sheet
            w, h = 784, 400; sheet = Image.new('RGB', (w * 2, h * ((len(shots) + 1) // 2)), (20, 20, 20)); d = ImageDraw.Draw(sheet)
            for k, (nm, f) in enumerate(shots):
                x, y = (k % 2) * w, (k // 2) * h; sheet.paste(Image.open(f).convert('RGB').resize((w, h)), (x, y)); d.rectangle([x, y, x + 150, y + 18], fill=(0, 0, 0)); d.text((x + 4, y + 3), f's{seed} {nm}', fill=(255, 255, 255))
            sheet.save(f'{OUT}/{os.environ.get("SHEET", "sheet")}_s{seed}.jpg', quality=88)
asyncio.run(main())
