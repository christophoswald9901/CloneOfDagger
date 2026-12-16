"""Views of the generated country beyond the surveyed land, for one or more world seeds, on the ground and from the air.
python3 tools/wild.py OUTDIR [seed ...]          -> OUTDIR/s{seed}_{view}.png and OUTDIR/sheet_s{seed}.jpg (labelled contact sheet)
SET=transition python3 tools/wild.py OUTDIR 0    -> views across the edge of the hand-made country instead
SET=hall python3 tools/wild.py OUTDIR 0 1 2     -> eighteen views of Halewood House (SET=sites: all landmarks, SET=town: Corrinvale)
SET=beyond python3 tools/wild.py OUTDIR 0 1 2   -> the world beyond the home country: the west pass from inside, on top and beyond, a great
                                                    river at the gap it leaves a country by, a village, a meeting place and a border range in
                                                    the countries round home, and the home mountains from inside and from outside
SET=regions python3 tools/wild.py OUTDIR 0 1 2  -> each kind of country beyond home (downs, fen, moor, weald): a way, a village and open
                                                    ground in it, from the ground and from the air; a region's edge crossing a border
SET=walk python3 tools/wild.py OUTDIR 0 1 2     -> walking sequences: views every STEP metres (default 350) along a way and straight across country,
                                                    eight a walk, in three countries beyond home (WALK=home: in the home country, from Aldhaven's
                                                    North Gate road and across the country west of it), with a view from the air over each walk
VIEWS=a,b                                         -> capture only some views"""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
OUT = sys.argv[1] if len(sys.argv) > 1 else 'tools/out/wild'
SEEDS = [int(a) for a in sys.argv[2:]] or [0]
ONLY = os.environ.get('VIEWS', '').split(',') if os.environ.get('VIEWS') else None
SET = os.environ.get('SET', 'wild')

# where each view stands: JS returning {name: [x, z, yaw, pitch, fly-height-above-ground or null]}  (yaw: 0 looks north, -pi/2 east)
FIND = r"""(()=>{const g=__game,W=g.Wild,h=g.terrainH,R=g.LAND.rivers,T=W.tracks,fm=g.G.city.forestMask; const V={};
 const at=(t,k)=>{const p=t[Math.min(t.length-1,k)],q=t[Math.min(t.length-1,k+3)];return [p[0],p[1],Math.atan2(-(q[0]-p[0]),-(q[1]-p[1]))];};
 const look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z));
 // on the longest track, about 4 km out, looking along it
 { let best=null; for(const t of T){const k=t.findIndex(p=>Math.hypot(p[0],p[1])>4000); if(k>0&&(!best||t.length>best[0].length))best=[t,k];} const [x,z,y]=best?at(best[0],best[1]):[0,-4000,0]; V.track=[x,z,y,-0.04,null]; }
 // on the bank of a big river 2-7 km out, looking downstream
 { const Rs=R.filter(r=>!r.hand&&Math.max(...r.w)>8); let best=null; for(const r of Rs) for(let q=0;q<r.P.length;q+=25){const p=r.P[q],d=Math.hypot(p[0],p[1]); if(d<2000||d>7000||r.w[q]<7)continue; const sc=Math.abs(d-3500); if(!best||sc<best[0])best=[sc,r,q];}
   if(best){const [,r,q]=best,p=r.P[q],n=r.P[Math.min(r.P.length-1,q+12)],dx=n[0]-p[0],dz=n[1]-p[1],l=Math.hypot(dx,dz)||1,off=r.w[q]/2+6; V.river=[p[0]-dz/l*off,p[1]+dx/l*off,Math.atan2(-dx,-dz)+0.35,-0.06,null];} }
 // the edge of a wood 2-4 km out, looking in
 { let best=null; for(let a=0;a<48;a++)for(const r of [2200,2800,3400,4000]){const x=Math.cos(a/48*6.283)*r,z=-Math.abs(Math.sin(a/48*6.283))*r-300; const hh=h(x,z); if(hh<8)continue; const m=fm(x,z,hh); if(!best||m>best[0])best=[m,x,z];}
   let ex=best[1],ez=best[2],ux=-ex,uz=-ez,ul=Math.hypot(ux,uz); ux/=ul; uz/=ul; for(let k=0;k<80;k++){ if(fm(ex,ez,h(ex,ez))<0.3)break; ex+=ux*10; ez+=uz*10; }
   V.forest=[ex+ux*30,ez+uz*30,look(ex,ez,best[1],best[2]),-0.03,null]; }
 // the highest ground 3-8 km out, looking out over the country
 { let best=null; for(let a=0;a<64;a++)for(const r of [3000,4500,6000,7500]){const x=Math.cos(a/64*6.283)*r,z=-Math.abs(Math.sin(a/64*6.283))*r*1.4-500; if(g.rimDist&&0)continue; const hh=h(x,z); if(hh>300)continue; if(!best||hh>best[0])best=[hh,x,z];}
   let [hh,x,z]=best; for(const st of [30,12]) for(let it=0;it<100;it++){let mv=false; for(let a=0;a<12;a++){const nx=x+Math.cos(a/12*6.283)*st,nz=z+Math.sin(a/12*6.283)*st,nh=h(nx,nz); if(nh>hh+0.05&&nh<320){hh=nh;x=nx;z=nz;mv=true;}} if(!mv)break;}
   // on the top itself, looking out (the outlook search below turns to the open side)
   V.upland=[x,z,look(x,z,0,-6000),-0.1,null]; }
 // on the coast 4 km west of the city, looking along the shore
 { let best=null; for(let x=-5200;x<=-3200;x+=100){ const cz=g.coastZ(x); let z=cz-200; while(h(x,z)>1.5&&z<cz+300) z+=4; if(Math.abs(z-cz)>120) continue; let zz=z; for(let k=0;k<40&&h(x,zz)<3.5;k++) zz-=3; const sl=Math.hypot(h(x+3,zz)-h(x-3,zz),h(x,zz+3)-h(x,zz-3))/6; if(sl<0.3&&(!best||Math.abs(x+4200)<Math.abs(best[0]+4200))) best=[x,zz]; } const [x,z]=best||[-4200,0]; V.coast=[x,z,Math.atan2(1,-0.25),-0.08,null]; } // at the shore, a few metres above the water
 // in the foothills of the mountains that close the world to the north, looking at them
 { let x=1500,z=-12000; while(h(x,z)<260&&z>-19000) z-=40; z+=700; for(let k=0;k<40&&fm(x,z,h(x,z))>0.15;k++){ x+=(k%2?1:-1)*k*60; } V.rim=[x,z,0,0.08,null]; }
 // from the air: over a river valley, high over the interior, and over the edge of the city's own country looking out
 { const r=R.filter(r=>!r.hand).sort((a,b)=>b.P.length-a.P.length)[0], q=Math.floor(r.P.length*0.45), p=r.P[q], n=r.P[Math.min(r.P.length-1,q+60)]; V.air_valley=[p[0]-(n[1]-p[1])*1.2,p[1]+(n[0]-p[0])*1.2,look(p[0],p[1],n[0],n[1])+0.5,-0.3,150]; }
 // a village: walking in along its way, and from the air; a farm lane (the settlement plan)
 { const S=g.Settle, vs=S.list.filter(v=>v.kind==='village').sort((a,b)=>Math.abs(Math.hypot(a.x,a.z)-3500)-Math.abs(Math.hypot(b.x,b.z)-3500)), v=vs[0];
   if(v){ const t=T[v.ti]; if(t){ const q0=Math.max(0,v.q-45), p=t[q0], n=t[Math.min(t.length-1,q0+4)]; V.village=[p[0],p[1],look(p[0],p[1],v.x,v.z),-0.03,null]; }
     V.air_village=[v.x+260,v.z+180,look(v.x+260,v.z+180,v.x,v.z),-0.32,140]; }
   const f=S.farms.find(f=>f.lane&&!f.lane.spur&&f.lane.length>40&&Math.hypot(f.x,f.z)>2500); if(f){ const L=f.lane, p=L[Math.min(L.length-1,30)], q=L[Math.min(L.length-1,22)]; V.lane=[p[0],p[1],look(p[0],p[1],q[0],q[1]),-0.03,null]; } }
 // each kind of way, from the ground, looking along it (the first good stretch 2-8 km out): a high road, a hollow way, a green lane
 { const find=(ok)=>{ for(const t of T){ if(!t.cls)continue; for(let q=20;q<t.length-20;q+=7){ const d=Math.hypot(t[q][0],t[q][1]); if(d<2000||d>8000)continue; if(ok(t,q)){ const n=t[q+6]; return [t[q][0],t[q][1],look(t[q][0],t[q][1],n[0],n[1]),-0.03,null]; } } } return null; };
   const run=(t,q,k)=>{ for(let m=-12;m<=12;m++) if(t.cls[q+m]!==k) return false; return true; };
   const r1=find((t,q)=>run(t,q,1)); if(r1)V.highroad=r1;
   const r2=find((t,q)=>t.sink&&t.sink[q]>1.2&&t.sink[q+6]>1.0); if(r2)V.hollow=r2;
   const r3=find((t,q)=>run(t,q,3)&&!t.sink); if(r3)V.greenlane=r3; }
 V.air_high=[-2500,-6500,Math.atan2(-0.3,1),-0.22,360];
 V.air_city=[650,-500,look(650,-500,2500,-3000),-0.25,140];
 return JSON.stringify(V);})()"""

# views across the edge of the hand-made country round the city (fixed places; the hand-made side never changes)
TRANS = r"""(()=>{const look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)); const V={};
 V.t_east=[470,-120,look(470,-120,900,-120),-0.05,null];
 V.t_north=[40,-560,look(40,-560,40,-1000),-0.04,null];
 V.t_west=[-330,-60,look(-330,-60,-800,-60),-0.04,null];
 V.t_back=[600,-90,look(600,-90,250,-60),-0.03,null];
 V.t_nw=[-420,-420,look(-420,-420,-800,-800),-0.04,null];
 V.t_air_e=[260,-60,look(260,-60,900,-250),-0.3,95];
 V.t_air_n=[0,-200,look(0,-200,0,-900),-0.33,120];
 V.t_air_w=[-200,40,look(-200,40,-900,-200),-0.3,110];
 V.t_air_out=[1300,-900,look(1300,-900,0,-100),-0.28,150];
 return JSON.stringify(V);})()"""

# views of the landmarks whose ground is fixed: from their own road, from where the generated land blends into them, and from the air
SITES_V = r"""(()=>{const g=__game,h=g.terrainH,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)); const V={};
 for(const S of g.SITES){ const T=g.Wild.tracks[S.track]; let k=0; while(k<T.length-1&&Math.hypot(T[k][0]-S.x,T[k][1]-S.z)<170)k++; const [x,z]=T[k];
   V[S.id+'_road']=[x,z,look(x,z,S.x,S.z),-0.02,null];
   let a=Math.atan2(z-S.z,x-S.x)+1.9, bx=S.x+Math.cos(a)*S.rb*0.75, bz=S.z+Math.sin(a)*S.rb*0.75; V[S.id+'_edge']=[bx,bz,look(bx,bz,S.x,S.z),-0.01,null];
   const ax=S.x+Math.cos(a-0.9)*520, az=S.z+Math.sin(a-0.9)*520; V[S.id+'_air']=[ax,az,look(ax,az,S.x,S.z),-0.24,150];
   const fx=S.x+Math.cos(a+0.6)*(S.rb+250), fz=S.z+Math.sin(a+0.6)*(S.rb+250); V[S.id+'_far']=[fx,fz,look(fx,fz,S.x,S.z),-0.2,260]; }
 return JSON.stringify(V);})()"""

# views of a town: approach, gate, square, streets, canal, cathedral, walls, from the air (TOWNSEED=N lays out another town from the same generator)
TOWN_V = r"""(()=>{const g=__game,T=g.TOWNS[0],C=T.cfg,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)),W=(u,v)=>T.w(u,v); const V={};
 const at=(name,u,v,tu,tv,pitch,fly)=>{const [x,z]=W(u,v),[tx,tz]=W(tu,tv); V[name]=[x,z,look(x,z,tx,tz),pitch,fly];};
 const gs=T.gates.find(g=>g.id==='south')||T.gates[0], mo=C.moat.off+C.moat.w;
 at('town_far',gs.u+gs.nu*430,gs.v+gs.nv*430,0,0,0.04,null);
 at('town_gate',gs.u+gs.nu*(mo+45)+3,gs.v+gs.nv*(mo+45),gs.u,gs.v,0.06,null);
 const sq=T.square; if(sq) at('town_square',sq.u1-6,sq.v1-6,sq.uc,sq.v0-30,0.12,null);
 const mid=s=>[(s.u0+s.u1)/2,(s.v0+s.v1)/2], len=s=>Math.hypot(s.u1-s.u0,s.v1-s.v0);
 const old=T.streets.filter(s=>s.core&&!s.main&&len(s)>25&&g.terrainH(...W(s.u0,s.v0))>T.H0-0.5&&g.terrainH(...W(s.u1,s.v1))>T.H0-0.5).sort((a,b)=>Math.hypot(...mid(a))-Math.hypot(...mid(b)))[3]; if(old) at('town_street',old.u0,old.v0,old.u1,old.v1,0.03,null);
 for (const [nm,kind] of [['town_lane','tanners'],['town_lane2','weavers'],['town_commons','commons']]) { const ls=T.streets.filter(s=>s.lane&&T.kindAt(...mid(s))===kind&&len(s)>22).sort((a,b)=>len(b)-len(a)); const s=ls[Math.min(ls.length-1,2)]; if(s) at(nm,s.u0,s.v0,s.u1,s.v1,0.03,null); }
 { const p=T.canal[2],q=T.canal[3],L=Math.hypot(q[0]-p[0],q[1]-p[1]),du=(q[0]-p[0])/L,dv=(q[1]-p[1])/L,o=C.canal.w/2+2,t=L*0.18; at('town_canal',p[0]+du*t+dv*o,p[1]+dv*t-du*o,p[0]+du*(t+60),p[1]+dv*(t+60),0.02,null); }
 const cb=T.cathedral; if(cb){const d=T.cathDims(cb),pv=T.parvis; at('town_cathedral',pv?pv.u1-4:cb.u1+4,pv?pv.vc+(pv.v1-pv.v0)*0.32:cb.vc+8,d.cu,cb.vc,0.17,null); at('town_nave',cb.u1+2,cb.v1+6,d.cu,cb.vc,0.18,null);}
 const mk=T.market; if(mk) at('town_market',mk.u0+4,mk.v0+4,mk.uc,mk.vc,0.05,null);
 { const B=T.bridges.find(b=>T.coreOut(b.u,b.v)>20)||T.bridges[0]; if(B){ let best=null; for(let k=0;k<T.canal.length-1;k++){const p=T.canal[k],q=T.canal[k+1],L=Math.hypot(q[0]-p[0],q[1]-p[1]),cu=(q[0]-p[0])/L,cv=(q[1]-p[1])/L,t=(B.u-p[0])*cu+(B.v-p[1])*cv,d=Math.abs((B.u-p[0])*cv-(B.v-p[1])*cu); if(t>0&&t<L&&(!best||d<best.d)) best={d,cu,cv}; } const c=best||{cu:B.dv,cv:-B.du}, o=T.cfg.canal.w/2+1.2; at('town_bridge',B.u+c.cu*34-c.cv*o,B.v+c.cv*34+c.cu*o,B.u,B.v,0.06,null);} }
 if(T.citadel){const c=T.citadel; at('town_citadel',c.uc+c.u1-c.uc+10,c.vc+c.v1-c.vc+10,c.uc,c.vc,0.15,null);}
 at('town_air',C.A+500,C.B+450,0,0,-0.3,260);
 at('town_air_low',-C.A*0.55,T.CB+160,T.CA*0.2,-T.CB*0.5,-0.25,80);
 return JSON.stringify(V);})()"""

# views of the great house (Halewood): along its axis from the gate to the obelisk, its courts, and from the air
HALL_V = r"""(()=>{const g=__game,W=g.hallW,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)); const V={};
 const at=(name,lx,lz,tx,tz,pitch,fly)=>{const [x,z]=W(lx,lz),[a,b]=W(tx,tz); V[name]=[x,z,look(x,z,a,b),pitch,fly];};
 at('h_far',0,705,0,0,0.02,null);
 at('h_gate',0,486,0,0,0.03,null);
 at('h_avenue',0,260,0,0,0.03,null);
 at('h_screen',0,98,0,0,0.09,null);
 at('h_forecourt',0,69,0,0,0.16,null);
 at('h_front',-33,63,8,0,0.15,null);
 at('h_stables',55,24,92,18,0.08,null);
 at('h_kitchen',-54,33,-90,16,0.0,null);
 at('h_terrace',0,-17,0,-520,-0.12,null);
 at('h_parterre',0,-122,0,0,0.09,null);
 at('h_quarter',26,-36,-10,-80,-0.08,null);
 at('h_basin',15,-343,0,0,0.04,null);
 at('h_rides',0,-349,0,-520,0.04,null);
 at('h_obelisk',0,-500,0,0,-0.03,null);
 at('h_park',-36,330,-150,120,0.03,null);
 at('h_air_front',0,330,0,0,-0.28,60);
 at('h_air_garden',0,-330,0,0,-0.3,70);
 at('h_air_side',330,-60,0,-80,-0.42,170);
 at('h_air_plan',0,300,0,-110,-0.72,330);
 return JSON.stringify(V);})()"""

# how far each view may turn to find an open outlook (radians either side of its planned heading)
BEYOND = r"""(()=>{const g=__game,W=g.World,h=g.terrainH,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)); const V={}; W.DROP=1e12;
 W.planBox(-20000,-28000,19999,1999);
 const pw=g.edgeFeat(1,0,1).pass, hw=W.home.ways.tracks.find(t=>t.pass===g.edgeFeat(1,0,1)), K=W.get(-1,1), kw=K.ways.tracks.find(t=>t.pass===g.edgeFeat(1,0,1));
 const on=(t,m)=>{const q=Math.min(t.length-4,Math.round(m/3)),p=t[q],n=t[Math.max(0,q-12)];return [p[0],p[1],look(p[0],p[1],n[0],n[1])];};
 if(hw){const [x,z,y]=on(hw,1500);V.pass_in=[x,z,y,-0.03,null];V.pass_in_air=[x,z,y,-0.3,180];}
 V.pass_top=[-9990,pw,look(-9990,pw,-11000,pw),-0.08,null];
 if(kw){const q=Math.min(kw.length-4,500),p=kw[q],n=kw[Math.min(kw.length-1,q+12)];V.beyond_road=[p[0],p[1],look(p[0],p[1],n[0],n[1]),-0.03,null];V.beyond_air=[p[0],p[1],look(p[0],p[1],n[0],n[1]),-0.35,220];
  V.back_at_home=[p[0],p[1],look(p[0],p[1],-9000,pw),0.03,60];}
 { const f=[...g.EDGES.values()].find(f=>f.gap===f.gap&&W.get(f.from[0],f.from[1])&&W.get(f.to[0],f.to[1])); if(f){const A=W.get(f.from[0],f.from[1]),R=A.land.rivers.find(r=>r.gout);
   if(R){const q=R.P.length-90,p=R.P[q],n=R.P[R.P.length-1],dx=n[0]-p[0],dz=n[1]-p[1],l=Math.hypot(dx,dz)||1;V.gap=[p[0]-dz/l*16,p[1]+dx/l*16,look(p[0],p[1],n[0],n[1])+0.25,-0.05,null];V.gap_air=[p[0]-dx/l*250,p[1]-dz/l*250,look(p[0],p[1],n[0],n[1]),-0.4,200];
    const B=W.get(f.to[0],f.to[1]),R2=B.land.rivers.find(r=>r.gin&&Math.hypot(r.P[0][0]-n[0],r.P[0][1]-n[1])<5); if(R2){const p2=R2.P[60];V.gap_other_side=[p2[0]+18,p2[1]+18,look(p2[0],p2[1],n[0],n[1]),-0.05,null];}}}}
 { const S=W.get(2,0), v=S.settle.list.find(s=>s.kind==='village'); if(v){V.village=[v.x+34,v.z+26,look(v.x+34,v.z+26,v.x,v.z),-0.04,null];V.village_air=[v.x+160,v.z+160,look(v.x+160,v.z+160,v.x,v.z),-0.5,130];}
   const c=S.ways.centre;V.centre_air=[c[0]+260,c[1]+260,look(c[0]+260,c[1]+260,c[0],c[1]),-0.45,220]; }
 { const N=W.get(0,-1), c=N.ways.centre; V.north_country=[c[0],c[1]+300,look(c[0],c[1]+300,c[0],c[1]-2000),-0.2,160]; V.home_from_north=[c[0],c[1],look(c[0],c[1],c[0],-18000),0.02,90]; }
 V.border_air=[20000,-13000,look(20000,-13000,20000,-9000),-0.3,420]; V.coast_west=[-15000,-900,look(-15000,-900,-17000,-200),-0.2,150];
 V.home_skyline_n=[-1500,-9000,0,0.05,40]; V.home_skyline_w=[-3000,-6000,1.5708,0.05,40];
 return JSON.stringify(V);})()"""
# the regions beyond the home country (SET=regions): for each kind of country (downs, fen, moor, weald) the nearest good stretch of a way
# deep inside it (from the ground and from the air), a village or hamlet in it (ground and air), and open ground away from the ways;
# and, from high up, a place where a region's edge crosses a border between two countries
REGIONS_V = r"""(()=>{const g=__game,W=g.World,h=g.terrainH,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)); const V={}; W.DROP=1e12;
 W.planBox(-20000,-28000,19999,1999); const T=g.Wild.tracks, hd=(x,z)=>Math.hypot(x,z+8000);
 for(let k=1;k<5;k++){ const nm=g.RG_KEYS[k], wk=(x,z)=>{const w=g.regionW(x,z);return w?w[k]:0;};
  let best=null; for(const t of T){ if(t.spur)continue; for(let q=40;q<t.length-40;q+=20){const [x,z]=t[q]; if(wk(x,z)<0.93||g.rimDist(x,z)<1500||h(x,z)<3)continue; const sc=hd(x,z)+(t.lane?4000:0); if(!best||sc<best[0])best=[sc,t,q];}}
  if(best){const [,t,q]=best,p=t[q],n=t[q+10],y=look(p[0],p[1],n[0],n[1]);V[nm+'_way']=[p[0],p[1],y,-0.03,null];V[nm+'_air']=[p[0],p[1],y,-0.3,130];}
  const S=g.Settle.list.filter(v=>wk(v.x,v.z)>0.9).sort((a,b)=>(a.kind==='village'?0:6000)+hd(a.x,a.z)-(b.kind==='village'?0:6000)-hd(b.x,b.z))[0];
  if(S){V[nm+'_place']=[S.x+42,S.z+30,look(S.x+42,S.z+30,S.x,S.z),-0.04,null];V[nm+'_place_air']=[S.x+170,S.z+170,look(S.x+170,S.z+170,S.x,S.z),-0.45,120];}
  let o=null; for(let x=-19800;x<19800;x+=300)for(let z=-27800;z<1500;z+=300){ if(wk(x,z)<0.97||g.rimDist(x,z)<1800||h(x,z)<3||g.Wild.trackD(x,z)<250||g.wildCult(x,z)>0.2)continue; const sc=hd(x,z); if(!o||sc<o[0])o=[sc,x,z];}
  if(o)V[nm+'_open']=[o[1],o[2],0,-0.05,null]; }
 // where a region's edge crosses a border line (2.5 km either side of the line the kinds differ along it, the same kind running across)
 { let e=null; for(const lx of [-20000,-10000,10000,20000])for(let z=-27000;z<0;z+=250){const a=g.regionKind(lx-2500,z),b=g.regionKind(lx+2500,z),c=g.regionKind(lx-2500,z+3000),d=g.regionKind(lx+2500,z+3000); if(a===b&&c===d&&a!==c&&a&&c&&g.rimDist(lx-2500,z)>800){e=[lx,z+1500];break;}}
   if(e)V.edge_over_border=[e[0]-2600,e[1]+2600,look(e[0]-2600,e[1]+2600,e[0],e[1]),-0.42,900]; }
 return JSON.stringify(V);})()"""
# walking sequences (SET=walk): eight views STEP m apart along a way (looking along it) and on a straight line across country, and one from the air
WALK_V = r"""(()=>{const g=__game,W=g.World,h=g.terrainH,look=(x,z,tx,tz)=>Math.atan2(-(tx-x),-(tz-z)); const V={}, ST=STEP, N=8; W.DROP=1e12;
 const home=WHERE==='home'; if(!home) W.planBox(-20000,-28000,19999,1999);
 const road=(nm,t,q0)=>{let q=q0,d=0;const pts=[];while(pts.length<N&&q<t.length-14){pts.push(q);let a=0;while(a<ST&&q<t.length-14){a+=Math.hypot(t[q+1][0]-t[q][0],t[q+1][1]-t[q][1]);q++;}}
   pts.forEach((q,k)=>{const p=t[q],n=t[Math.min(t.length-1,q+12)];V[nm+'_'+(k*ST)]=[p[0],p[1],look(p[0],p[1],n[0],n[1]),-0.03,null];});
   const m=t[pts[pts.length>>1]],b=t[pts[0]];V[nm+'_air']=[b[0]-(m[0]-b[0])*0.6,b[1]-(m[1]-b[1])*0.6,look(b[0],b[1],m[0],m[1]),-0.32,260];};
 const line=(nm,x,z,a)=>{const ux=-Math.sin(a),uz=-Math.cos(a);for(let k=0;k<N;k++)V[nm+'_'+(k*ST)]=[x+ux*k*ST,z+uz*k*ST,a,-0.03,null];
   V[nm+'_air']=[x-ux*900,z-uz*900,a,-0.32,260];};
 const longWay=(K,lane)=>{let best=null;for(const t of K.ways.tracks){if(!!t.lane!==lane||t.spur)continue;let q0=-1;for(let q=0;q<t.length;q+=10){const [x,z]=t[q];if(g.rimEval(K.i,K.j,x,z)-350>1500){q0=q;break;}}if(q0<0)continue;const L=(t.length-q0)*3;if(L>ST*N&&(!best||L>best[0]))best=[L,t,q0];}return best;};
 if(home){ const T=g.Wild.tracks.filter(t=>!t.lane&&Math.hypot(t[0][0],t[0][1])<600); let best=null; for(const t of T){const q=t.findIndex(p=>Math.hypot(p[0],p[1])>900); if(q>0&&t[q][1]<0&&(!best||t.length>best[0].length))best=[t,q];}
   if(best) road('way',best[0],best[1]); line('across',-1200,-2200,Math.PI/2+0.25); }
 else { const C=[['w',-1,1,1.2],['e',2,0,-1.9],['n',0,-1,0.4]], s=(((+new URLSearchParams(location.search).get('seed')||0)%3)+3)%3; // (a way in one country and a line across another, which change with the seed)
   { const [nm,i,j]=C[s], K=W.get(i,j), b=K&&(longWay(K,false)||longWay(K,true)); if(b) road(nm+'way',b[1],b[2]); }
   { const [nm,i,j,a]=C[(s+1)%3], K=W.get(i,j); if(K){ const cx=(K.x0+K.x1)/2,cz=(K.z0+Math.min(K.z1,-500))/2,ux=-Math.sin(a),uz=-Math.cos(a); line(nm+'across',cx-ux*ST*N/2,cz-uz*ST*N/2,a); } } }
 return JSON.stringify(V);})()"""
ARC = {'downs_open': 3.14, 'fen_open': 3.14, 'moor_open': 3.14, 'weald_open': 3.14, 'upland': 3.14, 'coast': 1.3, 'forest': 0.4, 'track': 0.3, 'river': 0.3, 'rim': 0.6, 't_east': 0.6, 't_north': 0.6, 't_west': 0.6, 't_back': 0.8, 't_nw': 0.8}

PLACE = r"""(()=>{const g=__game,G=g.G,P=G.player; G.time=12*60+G.time-(G.time%1440); G.weather='clear'; G.weatherDay=Math.floor(G.time/1440);
  const [x,z,yaw,pitch,fly,arc,margin,name]=ARGS; g.Wild.prime(x,z); let X=x,Z=z;
  // step off to a spot clear of trunks, rocks and walls
  const clear=(x,z)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=G.area.grid.get((Math.floor(x/8)+i)*10007+Math.floor(z/8)+j)||[]; if(l.some(c=>x>c.x0-margin&&x<c.x1+margin&&z>c.z0-margin&&z<c.z1+margin&&(!c.o||(()=>{const dx=x-c.o.x,dz=z-c.o.z;return Math.abs(dx*c.o.c-dz*c.o.s)<c.o.hx+margin&&Math.abs(dx*c.o.s+dz*c.o.c)<c.o.hz+margin;})())))return false;} return g.terrainH(x,z)>-0.5;}; /* (a turned collider is tested by its own shape, not its bounding box) */
  if(fly===null) for(let r=0;r<(name.startsWith('town')||name.startsWith('h_')?6:60)&&!clear(X,Z);r+=1.5){const a=r*2.4;X=x+Math.cos(a)*r;Z=z+Math.sin(a)*r;}
  // how far one can see along a heading: nothing (0) if ground or a solid thing stands close in front
  const openD=(X,Z,yy,gy)=>{ const fx=-Math.sin(yy), fz=-Math.cos(yy);
    for(const sd of [-0.35,0,0.35]){ const c=Math.cos(sd),s=Math.sin(sd),ux=fx*c-fz*s,uz=fx*s+fz*c;
      for(let d=2;d<14;d+=2){ const px=X+ux*d,pz=Z+uz*d; if(g.terrainH(px,pz)>gy+1.9) return 0; const l=G.area.grid.get(Math.floor(px/8)*10007+Math.floor(pz/8))||[]; if(l.some(c2=>px>c2.x0-1&&px<c2.x1+1&&pz>c2.z0-1&&pz<c2.z1+1&&c2.y1>gy+1)) return 0; } }
    let d=6; for(;d<420;d+=6){ if(g.terrainH(X+fx*d,Z+fz*d)>gy+1.6-d*0.035) break; } return d; };
  let gy=g.terrainH(X,Z), Y=yaw;
  if(arc>0&&fly===null){ let bestD=-1; for(let k=-8;k<=8;k++){ const yy=yaw+k/8*arc, d=openD(X,Z,yy,gy); if(d>bestD+12){bestD=d;Y=yy;} }
    if(bestD<60&&name!=='upland'){ /* the high ground stays on its top */ let bb=[bestD,X,Z,Y]; for(let r=10;r<=90;r+=10) for(let a=0;a<12;a++){ const nx=X+Math.cos(a*0.5236)*r, nz=Z+Math.sin(a*0.5236)*r, ng=g.terrainH(nx,nz); if(ng<-0.5) continue; if(Math.hypot(g.terrainH(nx+2,nz)-g.terrainH(nx-2,nz),g.terrainH(nx,nz+2)-g.terrainH(nx,nz-2))/4>0.55) continue;
        for(let k=-8;k<=8;k++){ const yy=yaw+k/8*arc, d=openD(nx,nz,yy,ng); if(d>bb[0]+12) bb=[d,nx,nz,yy]; } } [bestD,X,Z,Y]=bb; gy=g.terrainH(X,Z); } }
  P.pos.set(X,gy,Z); P.vy=0; P.yaw=Y; P.pitch=pitch;
  if(fly!==null){ g.settings.dbgFly=true; g.setFlying(true); P.pos.y=gy+fly; } else { g.settings.dbgFly=false; g.setFlying(false); }
  return JSON.stringify([Math.round(X),Math.round(Z),Math.round(gy)]);})()"""

LABEL = {'track': 'ground: on a track 4 km out', 'river': 'ground: bank of a big river', 'forest': 'ground: edge of a wood', 'upland': 'ground: high ground looking out',
         'coast': 'ground: the coast 4 km west', 'rim': 'ground: foothills of the edge mountains', 'air_valley': 'air: 150 m over a river valley', 'air_high': 'air: 360 m over the interior',
         'air_city': 'air: 140 m up beside the city, looking out',
         't_east': 'ground: east fields -> out', 't_north': 'ground: north fields -> out', 't_west': 'ground: west edge -> out', 't_back': 'ground: generated land looking back at the city',
         't_nw': 'ground: north-west edge -> out', 't_air_e': 'air: over the east fields, looking out', 't_air_n': 'air: over the north side, looking out', 't_air_w': 'air: over the west side, looking out',
         't_air_out': 'air: from the generated land back towards the city'}
ARC['coast'] = 1.6

def sheet(files, path):
    from PIL import Image, ImageDraw
    ims = [(n, Image.open(f).convert('RGB')) for n, f in files]
    w = 784; ims = [(n, i.resize((w, int(i.height * w / i.width)))) for n, i in ims]; h = ims[0][1].height
    cols = 3; rows = (len(ims) + cols - 1) // cols
    out = Image.new('RGB', (w * cols, h * rows)); d = ImageDraw.Draw(out)
    for k, (n, i) in enumerate(ims):
        x, y = (k % cols) * w, (k // cols) * h; out.paste(i, (x, y))
        d.rectangle([x, y, x + 8 * len(LABEL.get(n, n)) + 10, y + 18], fill=(0, 0, 0)); d.text((x + 5, y + 3), LABEL.get(n, n), fill=(255, 255, 255))
    out.save(path, quality=88)

async def main():
    os.makedirs(OUT, exist_ok=True)
    for seed in SEEDS:
        c = CDP()
        if not await c.boot(f'http://127.0.0.1:8765/index.html?seed={seed}' + (f'&townseed={seed}' if SET == 'town' else ''), timeout=240): print('boot failed', c.errors()[:2]); c.stop(); return
        await c.new_game()
        for _ in range(40):  # wait until the game is really in play (a view taken before that shows the title camera)
            if await c.ev("!!(__game.G.player && __game.G.state === 'play')"): break
            await asyncio.sleep(0.5)
        else: print('new game never started', c.errors()[:2]); c.stop(); return
        await asyncio.sleep(2)
        await c.ev("document.getElementById('msgs').style.display='none'; document.getElementById('hint').style.display='none'; document.getElementById('status').style.display='none'")
        views = json.loads(await c.ev(WALK_V.replace('STEP', os.environ.get('STEP', '350')).replace('WHERE', repr(os.environ.get('WALK', 'beyond'))) if SET == 'walk' else REGIONS_V if SET == 'regions' else BEYOND if SET == 'beyond' else TRANS if SET == 'transition' else SITES_V if SET == 'sites' else TOWN_V if SET == 'town' else HALL_V if SET == 'hall' else FIND))
        files = []
        for name, (x, z, yaw, pitch, fly) in views.items():
            if ONLY and name not in ONLY: continue
            args = json.dumps([x, z, yaw, pitch, fly, ARC.get(name, 0), 1.5 if SET in ('town', 'hall') or (SET == 'walk' and 'way_' in name) else 8, name])  # (8 m clear of trunks and walls, so no sprite fills the frame; a walk along a way stays on it)
            where = await c.ev(PLACE.replace('ARGS', args))
            if not where or str(where).startswith('ERR'): print(seed, name, 'placement failed:', str(where)[:200]); continue  # never pass a stuck view off as a real one
            await asyncio.sleep(float(os.environ.get('WAIT', '6')))
            f = f'{OUT}/s{seed}_{name}.png'; await c.shot(f); files.append((name, f))
            info = await c.ev("(()=>{const r=__game.renderer().info.render,W=__game.Wild;return JSON.stringify({tri:r.triangles,calls:r.calls,chunks:W.chunks.size})})()")
            print(seed, name, where, info)
        allf = [(n, f'{OUT}/s{seed}_{n}.png') for n in views if os.path.exists(f'{OUT}/s{seed}_{n}.png')] # every view taken so far, in order
        if allf: sheet(allf, f'{OUT}/sheet_{"t" if SET == "transition" else "x" if SET == "sites" else "town" if SET == "town" else "hall" if SET == "hall" else "b" if SET == "beyond" else "r" if SET == "regions" else "walk" if SET == "walk" else ""}s{seed}.jpg')
        print(seed, 'errors:', [e[:300] for e in c.errors()[:3]]); c.stop()
if __name__ == "__main__": asyncio.run(main())
