"""Fast travel past the landmarks (item 15): a landmark is found from afar (discR) and goes on the map, but the journey goes on until it
comes within plain sight (stopR) and stops there once. For each landmark, with every other one already known:
  close   walk straight on (the 'ahead' walk) from out along its road, aimed at it: found at about discR, stopped at about stopR;
          then Go on (Travel.resume) carries on the same walk with no second stop for it
  wide    a straight journey whose way comes within discR but never within stopR: found, not stopped, arrives
  to      by road to the landmark itself (its road's end, as the travel panel and the map give it): found, no stop short of it, arrives
and for some, journeys by road that pass it (through Corrinvale, along the Giant's Ridge, past Greywatch to a place beyond), a journey
stopped by a key between the find and the stop then taken up again (the stop is carried over), and "Follow this road" to its end.
Then the view from each place travel stopped, looking at the landmark: tools/out/travelstop/ and its contact sheet _sheet.jpg.
python3 tools/travelstop.py [--no-views]   (small places are left out of these runs, so a wayside find does not stop the journey first)"""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
OUT = os.path.join(os.path.dirname(__file__), 'out', 'travelstop')
VIEWS = '--no-views' not in sys.argv
ONLY_VIEWS = '--views-only' in sys.argv  # (the views again, from the stops of the last run)

SETUP = r"""(()=>{const g=__game; window.TS={ev:[], g,
  S:id=>g.SITES.find(s=>s.id===id),
  // what the view looks at: what one comes to see; for the ridge the nearest point of its crest, or, standing on it, the crest 250 m on towards its middle
  tgt(S){ if(S.id==='ridge'){ const c=S.roads[0], P=g.G.player.pos; let k=0,bd=1e9; c.forEach((p,i)=>{const d=Math.hypot(p[0]-P.x,p[1]-P.z); if(d<bd){bd=d;k=i;}});
      if(bd>30) return c[k]; const a=c[Math.min(c.length-1,k+80)], b=c[Math.max(0,k-80)]; return Math.hypot(a[0]-S.x,a[1]-S.z)<Math.hypot(b[0]-S.x,b[1]-S.z)?a:b; } return S.stopAt||[S.x,S.z]; },
  d(S,x,z){ return {near:Math.round(g.siteNearD(S,x,z)), stop:Math.round(g.siteStopD(S,x,z))}; },
  wet(x,z){ const M=TS.S('mirrormere'); for(const [u,v] of [[0,0],[14,0],[-14,0],[0,14],[0,-14]]){ const X=x+u, Z=z+v, h=g.terrainH(X,Z); if(h<g.SEA+1.5 || g.hallWet(X,Z) || (Math.hypot(X-M.x,Z-M.z)<300 && h<g.MERE.wl+0.5)) return true; } return false; }, // (with a margin: a walk is pushed about by what it meets)
  // a way for the 'wide' journey: it comes within discR of S (as finding measures it) but stays outside stopR (as stopping measures it), on dry land
  wide(id){ const S=TS.S(id), T=S.id==='ridge'?(()=>{const p=g.ridgeAt(1000);return[p.x,p.z];})():(S.stopAt||[S.x,S.z]), best=[];
    for(let a=0;a<360;a+=10){ const d=[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)], n=[-d[1],d[0]];
      for(let o=-S.discR;o<=S.discR;o+=20){ const W=[T[0]+n[0]*o,T[1]+n[1]*o], sd=g.siteStopD(S,W[0],W[1]);
        if(g.siteNearD(S,W[0],W[1])>S.discR-30 || sd<S.stopR+20 || sd>S.stopR+200) continue;
        let L=0; while(L<1600 && g.siteNearD(S,W[0]-d[0]*L,W[1]-d[1]*L)<S.discR+30) L+=10; if(L>=1600) continue;
        const A=[W[0]-d[0]*L,W[1]-d[1]*L], B=[W[0]+d[0]*120,W[1]+d[1]*120]; let ok=true, mn=1e9, mnN=1e9;
        for(let t=0;t<=1;t+=4/(L+120)){ const x=A[0]+(B[0]-A[0])*t, z=A[1]+(B[1]-A[1])*t; if(TS.wet(x,z)){ok=false;break;} mn=Math.min(mn,g.siteStopD(S,x,z)); mnN=Math.min(mnN,g.siteNearD(S,x,z)); }
        if(ok && mn>S.stopR+15 && mnN<S.discR-25) best.push({A,B,L,o,mn,mnN}); } }
    best.sort((p,q)=>p.L-q.L); return best[0]||null; },
  // a start out along the landmark's road (beyond discR), and the line from it to what one comes to see, checked for water up to the stop
  close(id){ const S=TS.S(id); let A=S.road[S.road.length-1]; const T=S.stopAt||[S.x,S.z];
    if(S.id==='ridge'){ const p=g.ridgeAt(1000); return {A:[p.x+p.tz*450,p.z-p.tx*450], T:[p.x,p.z]}; }
    if(S.id==='corrinvale'){ return {A, T}; }
    let dx=T[0]-A[0], dz=T[1]-A[1]; const l=Math.hypot(dx,dz); dx/=l; dz/=l; while(g.siteNearD(S,A[0],A[1])<S.discR+60){A=[A[0]-dx*20,A[1]-dz*20];}
    return {A,T}; },
  place(x,z,tx,tz){ g.Travel.clearPaused(); if(g.Travel.cur) g.Travel.stop(null,undefined,false); g.setArea(g.G.city,x,z,Math.atan2(-(tx-x),-(tz-z))); g.Wild.prime(x,z); },
  go(id,x,z,tx,tz){ TS.place(x,z,tx,tz); TS.only(id); }, // (moved first, then made unknown: else it would be found where the last journey ended)
  only(id){ const f=g.G.flags.found||(g.G.flags.found={}); for(const s of g.SITES) f[s.id]=1; delete f[id]; TS.ev=[]; TS.id=id; },
  state(){ const P=g.G.player, c=g.Travel.cur, S=TS.S(TS.id); return JSON.stringify({cur:!!c, paused:!!g.Travel.paused, moved:c?Math.round(c.moved):0, pos:[P.pos.x|0,P.pos.z|0], d:TS.d(S,P.pos.x,P.pos.z), ev:TS.ev}); },
};
g.renderer().__render=g.renderer().render; g.renderer().render=function(){}; // (nothing is drawn while travelling: headless drawing is too slow)
g.settings.travelSpeed=40; g.POI.update=()=>null;
const st=g.Travel.stop.bind(g.Travel); g.Travel.stop=function(t,cls,res){ const P=g.G.player; if(this.cur&&TS.id){ const S=TS.S(TS.id), c=this.cur; TS.ev.push({k:'stop',t,...TS.d(S,P.pos.x,P.pos.z),moved:Math.round(c.moved),x:+P.pos.x.toFixed(1),z:+P.pos.z.toFixed(1),left:Math.round(c.cum[c.cum.length-1]-c.s),mode:c.mode,head:+c.head.toFixed(3)}); } return st(t,cls,res); };
const su=g.Sites.update.bind(g.Sites); g.Sites.update=function(x,z){ const h=su(x,z); for(const S of h) if(TS.id) TS.ev.push({k:'found',id:S.id,...TS.d(S,x,z)}); return h; };
return 'ok'; })()"""

async def run(c, start_js, timeout=150, resume=False, cut=None):
    """Start a journey, wait for it to end (or for `cut` metres, when the walk is stopped by a key); return the events."""
    r = await c.ev(start_js)
    if r is not True and r != 'true': return {'err': r}
    last = None
    for _ in range(int(timeout / 0.25)):
        await asyncio.sleep(0.25); last = json.loads(await c.ev('TS.state()'))
        if not last['cur']: break
        if cut and last['moved'] > cut: await c.ev("__game.Travel.stop('You stop.')"); last = json.loads(await c.ev('TS.state()')); break
    return last

def stops(ev): return [e for e in ev if e['k'] == 'stop']
def founds(ev, id): return [e for e in ev if e['k'] == 'found' and e['id'] == id]

async def main():
    os.makedirs(OUT, exist_ok=True)
    c = CDP(); ok = await c.boot(w=1180, h=820, timeout=200)
    if not ok: print('boot failed', c.errors()[:3]); c.stop(); return
    await c.new_game(); await asyncio.sleep(2)
    await c.ev("document.getElementById('msgs').style.display='none'; document.getElementById('hint').style.display='none'")
    print(await c.ev(SETUP))
    info = json.loads(await c.ev("JSON.stringify(__game.SITES.map(S=>({id:S.id,name:S.name,discR:S.discR,stopR:S.stopR,road0:TS.d(S,...S.road[0])})))"))
    fails, views = [], []
    if ONLY_VIEWS: views = json.load(open(f'{OUT}/stops.json')); await shoot(c, views); c.stop(); return
    def check(cond, what):
        if not cond: fails.append(what); print('   FAIL:', what)
    async def settle(): await asyncio.sleep(2.5)

    for s in info:
        id, name = s['id'], s['name']
        if os.environ.get('ONLY') and id not in os.environ['ONLY'].split(','): continue
        print(f"\n== {name}: found within {s['discR']} m, stops within {s['stopR']} m; its road ends {s['road0']['stop']} m from it (stop measure), {s['road0']['near']} m (find measure)")
        # close: walk straight on from out along its road, aimed at it
        w = json.loads(await c.ev(f"JSON.stringify(TS.close('{id}'))"))
        await c.ev(f"TS.go('{id}',{w['A'][0]},{w['A'][1]},{w['T'][0]},{w['T'][1]})"); await settle()
        r = await run(c, "__game.Travel.ahead(false)")
        f, st = founds(r['ev'], id), stops(r['ev'])
        print(f"  close (walk straight on): found at {f[0]['near'] if f else '-'} m; stopped: {[(e['t'], e['stop']) for e in st]}")
        check(f and abs(f[0]['near'] - s['discR']) < 6, f'{name} close: found at discR')
        check(st and st[0]['t'].startswith('You come upon') and abs(st[0]['stop'] - s['stopR']) < 6, f'{name} close: stopped at stopR')
        if st and st[0]['t'].startswith('You come upon'):
            views.append({'id': id, 'name': name, 'how': 'walking straight on', 'x': st[0]['x'], 'z': st[0]['z'], 'stop': st[0]['stop'], 'found': f[0]['near'] if f else None, 'head': st[0]['head']})
            await c.ev("TS.ev=[]"); r2 = await run(c, "__game.Travel.resume()", cut=150)
            st2 = stops(r2['ev']); print(f"    Go on: {[(e['t'], e['stop'], str(e['moved']) + ' m on') for e in st2]}")
            check(not any(e['t'].startswith('You come upon') for e in st2), f'{name} close: no second stop after Go on')
            check(any(e['t'] == 'You stop.' for e in st2) or (st2 and st2[0]['stop'] < s['stopR'] - 20), f'{name} close: Go on carried on')
        # wide: comes within discR, never within stopR
        w = json.loads(await c.ev(f"JSON.stringify(TS.wide('{id}'))") or 'null')
        if not w: print('  wide: no dry way found'); fails.append(f'{name} wide: no way')
        else:
            await c.ev(f"TS.go('{id}',{w['A'][0]},{w['A'][1]},{w['B'][0]},{w['B'][1]})"); await settle()
            r = await run(c, f"__game.Travel.toward({w['B'][0]},{w['B'][1]},'the test point',false)")
            f, st = founds(r['ev'], id), stops(r['ev'])
            print(f"  wide (straight, nearest {round(w['mn'])} m by the stop measure, {round(w['mnN'])} m by the find measure): found at {f[0]['near'] if f else '-'} m; ended: {[(e['t'], e['stop']) for e in st]}")
            check(f, f'{name} wide: found'); check(st and not st[0]['t'].startswith('You come upon'), f'{name} wide: not stopped for it')
        # to: by road to the landmark itself, from the far end of its road
        A = json.loads(await c.ev(f"(()=>{{const S=TS.S('{id}'); let A=S.id==='ridge'?S.roads[1][S.roads[1].length-1]:S.road[S.road.length-1]; if(S.id==='ridge'){{const e=S.roads[1]; const d=[e[2][0]-e[0][0],e[2][1]-e[0][1]], l=Math.hypot(...d); A=[e[0][0]+d[0]/l*400,e[0][1]+d[1]/l*400];}} return JSON.stringify(A);}})()"))
        await c.ev(f"TS.go('{id}',{A[0]},{A[1]},TS.S('{id}').road[0][0],TS.S('{id}').road[0][1])"); await settle()
        r = await run(c, f"(()=>{{const S=TS.S('{id}'); return __game.Travel.toward(S.road[0][0],S.road[0][1],S.name,true);}})()")
        f, st = founds(r['ev'], id), stops(r['ev'])
        print(f"  to it by road: found at {f[0]['near'] if f else '-'} m; ended: {[(e['t'], e['stop'], e['near']) for e in st]}")
        check(f, f'{name} to: found'); check(len(st) == 1 and st[0]['t'].startswith('You arrive at'), f'{name} to: arrives, no stop short of it')

    async def road_pass(label, id, A_js, B_js, goal='the test point', key_at=None):
        A = json.loads(await c.ev(f"JSON.stringify({A_js})")); B = json.loads(await c.ev(f"JSON.stringify({B_js})"))
        await c.ev(f"TS.go('{id}',{A[0]},{A[1]},{B[0]},{B[1]})"); await settle()
        r = await run(c, f"__game.Travel.toward({B[0]},{B[1]},'{goal}',true)", cut=key_at)
        f, st = founds(r['ev'], id), stops(r['ev']); name = next(s['name'] for s in info if s['id'] == id)
        print(f"  {label}: found at {f[0]['near'] if f else '-'} m; stopped: {[(e['t'], e['stop'], e['left']) for e in st]}")
        if key_at:  # stopped by a key on the way in; taken up again, it must still stop in sight of the landmark
            await c.ev("TS.ev=[]"); r = await run(c, "__game.Travel.resume()"); st = stops(r['ev']); print(f"    Go on: {[(e['t'], e['stop'], e['left']) for e in st]}")
        check(st and st[0]['t'].startswith('You come upon') and abs(st[0]['stop'] - next(s['stopR'] for s in info if s['id'] == id)) < 6, f'{label}: stopped at stopR')
        if st and st[0]['t'].startswith('You come upon'):
            views.append({'id': id, 'name': name, 'how': 'by road', 'x': st[0]['x'], 'z': st[0]['z'], 'stop': st[0]['stop'], 'found': f[0]['near'] if f else None, 'head': st[0]['head']})
            await c.ev("TS.ev=[]"); r = await run(c, "__game.Travel.resume()"); st = stops(r['ev'])
            print(f"    Go on: {[(e['t'], e['stop'], e['left']) for e in st]}")
            check(len(st) == 1 and st[0]['t'] == f'You arrive at {goal}.', f'{label}: Go on arrives at the goal')

    print('\n== journeys by road that pass a landmark')
    T = "TS.S('corrinvale').roads"
    await road_pass('Corrinvale, by road from the east road to the west one, through the town', 'corrinvale', f"{T}[0][{T}[0].length-1]", f"{T}[2][{T}[2].length-1]")
    await road_pass('Corrinvale, by road from the north road to the south one', 'corrinvale', f"{T}[3][{T}[3].length-1]", f"{T}[1][{T}[1].length-1]")
    R = "TS.S('ridge').roads"
    await road_pass("the Giant's Ridge, by road along its crest from beyond its south-east end", 'ridge',
                    f"(()=>{{const e={R}[1]; const d=[e[2][0]-e[0][0],e[2][1]-e[0][1]], l=Math.hypot(...d); return [e[0][0]+d[0]/l*400,e[0][1]+d[1]/l*400];}})()", f"{R}[0][{R}[0].length-1]")
    await road_pass('Greywatch, by road to a place beyond it', 'greywatch', "TS.S('greywatch').road[9]", "[TS.S('greywatch').x+120,TS.S('greywatch').z-120]")
    await road_pass('the Ninefold Stones, by road past them, stopped by a key between the find and the stop', 'stones',
                    "TS.S('stones').road[8]", "[TS.S('stones').x+120,TS.S('stones').z-100]", key_at=480)

    print('\n== "Follow this road" to Greywatch, its road ending by the keep')
    await c.ev("(()=>{const S=TS.S('greywatch'),p=S.road[9],q=S.road[8]; TS.go('greywatch',p[0],p[1],q[0],q[1]);})()"); await settle()
    r = await run(c, "__game.Travel.ahead(true)"); f, st = founds(r['ev'], 'greywatch'), stops(r['ev'])
    print(f"  found at {f[0]['near'] if f else '-'} m; ended: {[(e['t'], e['stop'], e['left']) for e in st]}")
    check(len(st) == 1 and st[0]['t'] == 'You come upon Greywatch.' and st[0]['left'] < 4, 'Follow this road: arrives at the road\'s end by the keep')

    for e in c.errors()[:5]: print('ERR', e[:300])
    json.dump(views, open(f'{OUT}/stops.json', 'w'), indent=1)
    print('\nRESULT:', 'all passed' if not fails else f'{len(fails)} FAILED: ' + '; '.join(fails))

    if VIEWS and views: await shoot(c, views)
    c.stop()
    sys.exit(1 if fails else 0)

async def shoot(c, views):
        from PIL import Image, ImageDraw
        await c.ev("(()=>{const r=__game.renderer(); r.render=r.__render; const g=__game; g.G.weather='clear'; g.Travel.clearPaused();})()")
        shots = []
        for k, v in enumerate(views):
            # the view where travel stopped, turned to look at the landmark (its middle, or what one comes to see), a few metres above the ground there
            r = await c.ev(f"""(()=>{{const g=__game,P=g.G.player; TS.id='{v['id']}'; const S=TS.S('{v['id']}'), X={v['x']}, Z={v['z']}; g.G.time=11*60+g.G.time-(g.G.time%1440); g.setArea(g.G.city,X,Z,0);
              const T=TS.tgt(S), ty=g.terrainH(T[0],T[1])+({{stones:2,ridge:4,greywatch:8,kestrel:12,gullscar:16,mirrormere:4,halewood:10,fort:6,corrinvale:8}}['{v['id']}']||5), ey=P.pos.y+1.6;
              P.yaw=Math.atan2(-(T[0]-X),-(T[1]-Z)); P.pitch=Math.atan2(ty-ey,Math.hypot(T[0]-X,T[1]-Z)); return JSON.stringify({{pos:[P.pos.x|0,P.pos.z|0],T:T.map(Math.round)}});}})()""")
            await asyncio.sleep(10)
            fn = f"{OUT}/{k:02d}_{v['id']}.png"; await c.shot(fn); shots.append((v, fn))
            print('view', fn, r, await c.ev("(()=>{const P=__game.G.player;return JSON.stringify({pos:[P.pos.x|0,P.pos.z|0],state:__game.G.state,ui:!!__game.G.uiOpen,fading:!!__game.G.fading,hour:+(__game.G.time%1440/60).toFixed(2)})})()"))
        w, h, cols = 784, 545, 2; rows = (len(shots) + 1) // 2
        sheet = Image.new('RGB', (w * cols, h * rows), (20, 20, 20)); d = ImageDraw.Draw(sheet)
        for k, (v, fn) in enumerate(shots):
            x0, y0 = (k % cols) * w, (k // cols) * h; sheet.paste(Image.open(fn).convert('RGB').resize((w, h)), (x0, y0))
            lab = f"{v['name']} ({v['how']}): found at {v['found']} m, stopped at {v['stop']} m"
            d.rectangle([x0, y0, x0 + 8 + 6 * len(lab), y0 + 18], fill=(0, 0, 0)); d.text((x0 + 4, y0 + 3), lab, fill=(255, 255, 255))
        sheet.save(f'{OUT}/_sheet.jpg', quality=86); print('sheet', f'{OUT}/_sheet.jpg')
asyncio.run(main())
