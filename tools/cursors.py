"""Which cursor shows on each screen, and a contact sheet of the menus' cursors: python3 tools/cursors.py

The menus (title, panels, Paused, the map) have the game's own brass arrow and pointing hand; play, drag-to-look and touch keep
the system's. Screenshots never show the cursor, so this reads getComputedStyle(...).cursor on what lies under each point.
Writes tools/out/cursors/sheet.png: the two cursors scaled up with their hot spots, and at real size (1x and 2x screens) on the
game's own menus. Exits non-zero if a screen has the wrong cursor.
"""
import asyncio, sys, os, json, base64, io
sys.path.insert(0, os.path.dirname(__file__)); from cdp import CDP
from PIL import Image, ImageDraw, ImageFont
OUT = os.path.join(os.path.dirname(__file__), 'out', 'cursors')
W, H = 1280, 720

# in the page: what cursor the element under a point (or a selector's element) has, named
PAGE = r"""
window.__cur = (q) => {
  const el = typeof q === 'string' ? document.querySelector(q) : document.elementFromPoint(q[0], q[1]);
  if (!el) return { el: 'nothing', cur: 'none' };
  const c = getComputedStyle(el).cursor, rs = getComputedStyle(document.documentElement), u = k => (rs.getPropertyValue(k).match(/url\("?([^")]+)/) || [])[1];
  const name = el.id ? '#' + el.id : el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '') + (el.disabled ? ':disabled' : '');
  return { el: name, cur: u('--cur-arrow') && c.includes(u('--cur-arrow')) ? 'brass arrow' : u('--cur-hand') && c.includes(u('--cur-hand')) ? 'brass hand' : c };
};
window.__box = s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
window.__mid = s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; };
"""

async def main():
    os.makedirs(OUT, exist_ok=True)
    c = CDP(); bad = []
    if not await c.boot(w=W, h=H, timeout=150): raise SystemExit('the game did not boot')
    await c.send('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=1, mobile=False)
    await c.ev("localStorage.clear(); document.querySelector('#title [data-t=continue]').disabled = true")  # a fresh profile: nothing to continue
    await c.ev(PAGE)
    kind = await c.ev("getComputedStyle(document.documentElement).getPropertyValue('--cur-arrow').split('(')[0].trim()")
    print('cursor images given as:', kind or 'NOT SET')

    async def at(label, q, want):
        await c.ev("new Promise(r => { let n = 6; const f = () => --n ? requestAnimationFrame(f) : r(); requestAnimationFrame(f); })")  # (the game shows or hides Paused with its text, every 0.2 s of game time: four frames or more, slow headless)
        r = await c.ev(f"JSON.stringify(__cur({json.dumps(q)}))"); r = json.loads(r)
        ok = r['cur'] == want; bad.extend([] if ok else [label])
        print(f"  {'ok ' if ok else 'BAD'} {label:44s} {r['el'][:40]:40s} {r['cur'][:40]}" + ('' if ok else f'   (want {want})'))
        if not ok: print('      state:', await c.ev("JSON.stringify({panel: __game.UI.cur && __game.UI.cur.name, map: __game.G.mapOpen, locked: __game.Input.locked, fallback: __game.Input.fallback, touch: __game.Input.touch})"))
    mid = lambda s: c.ev(f"__mid({json.dumps(s)})")
    R = {}  # where things are on the screenshots, for the sheet
    async def boxes(**kw):
        for k, sel in kw.items(): R[k] = await c.ev(f"__box({json.dumps(sel)})")

    print('title')
    await at('empty part of the title screen', [40, H - 40], 'brass arrow')
    await at('New Game', await mid('#title [data-t=new]'), 'brass hand')
    await at('Continue, disabled (nothing saved)', await mid('#title [data-t=continue]'), 'brass arrow')
    await c.ev("document.querySelector('#title [data-t=settings]').click()"); await asyncio.sleep(0.4)
    print('a panel (Settings, from the title)')
    await at('the panel\'s heading', await mid('#panel h2'), 'brass arrow')
    await at('the backdrop round the panel', [30, 30], 'brass arrow')
    await at('Back', await mid('#panel [data-a=back]'), 'brass hand')
    await at('a checkbox', await mid('#panel input[type=checkbox]'), 'brass arrow')
    await at('a slider', await mid('#panel input[type=range]'), 'brass arrow')
    await at('a drop-down', await mid('#panel select'), 'brass arrow')
    await c.ev("document.querySelector('#panel [data-a=back]').disabled = true")
    await at('a disabled button in a panel', '#panel [data-a=back]', 'brass arrow')
    await c.ev("document.querySelector('#panel [data-a=back]').disabled = false")
    await c.ev("(()=>{const i=document.createElement('input');i.type='text';i.id='tmpname';document.querySelector('#panel').appendChild(i)})()")
    await at('a text field (as the name in character creation)', '#tmpname', 'text')
    await c.ev("document.getElementById('tmpname').remove()")
    await c.shot(f'{OUT}/settings_1x.png'); await boxes(back='#panel [data-a=back]', panel='#panel')
    await c.ev("document.querySelector('#panel [data-a=back]').click()"); await asyncio.sleep(0.4)
    await c.shot(f'{OUT}/title_1x.png'); await boxes(new='#title [data-t=new]', menu='#title .menu')

    await c.new_game(); await asyncio.sleep(2)
    # the pointer let go with nothing open (as when a capture is refused): new_game turned drag-to-look on, and a capture may have landed
    for _ in range(20):  # (a capture asked for at the start can land late: let it go again until Paused shows)
        await c.ev("__game.Input.expectUnlock = !!document.pointerLockElement; document.exitPointerLock(); __game.Input.fallback = false"); await asyncio.sleep(0.5)
        if await c.ev("!document.getElementById('resume').hidden"): break
    else: print('  Paused never showed:', await c.ev("JSON.stringify({locked:__game.Input.locked, ui:__game.G.uiOpen, fading:__game.G.fading, state:__game.G.state})"))
    print('Paused (pointer let go)')
    await at('the Paused screen', [40, 40], 'brass hand')
    await at('its notice', await mid('#resume h2'), 'brass hand')
    await c.shot(f'{OUT}/paused_1x.png')
    await c.ev("__game.UI.openPause()"); await asyncio.sleep(0.4)
    print('the pause menu')
    await at('the panel', await mid('#panel h2'), 'brass arrow')
    await at('a button', await mid('#panel .db'), 'brass hand')
    await at('the backdrop', [30, 30], 'brass arrow')
    await c.ev("__game.UI.close(true)"); await asyncio.sleep(0.3)

    await c.ev("__game.MapView.open()"); await asyncio.sleep(1.2)
    print('the map')
    await at('the map canvas', [W // 2, H // 2], 'brass arrow')
    await at('zoom in', await mid('#mapzin'), 'brass hand')
    await at('Close map', await mid('#mapclose'), 'brass hand')
    await at('Debug', await mid('#mapdbgbtn'), 'brass hand')
    await at('the legend', await mid('#maplegend'), 'brass arrow')
    await c.ev(f"__game.MapView.pick({W // 2}, {H // 2})"); await asyncio.sleep(0.3)
    await at('the chosen place\'s bar', await c.ev("(()=>{const r=document.querySelector('#mapdest .nm').getBoundingClientRect();return [r.x+4,r.y+r.height/2]})()"), 'brass arrow')
    await at('Travel by road', await mid('#mapdest [data-m=road]'), 'brass hand')
    await c.shot(f'{OUT}/map_1x.png'); await boxes(zin='#mapzin')
    await c.ev("__game.MapView.close(); __game.Input.fallback = true"); await asyncio.sleep(0.3)
    await c.ev("__game.Survey.open(); __game.Survey.openSheet()"); await asyncio.sleep(1.2)
    print('the survey sheet')
    await at('the sheet\'s heading', await mid('#mapsurvey h4'), 'brass arrow')
    await at('a tool on the sheet', await mid('#mapsurvey .db'), 'brass hand')
    await at('the map under the ruler', [W // 2 + 200, H // 2], 'brass arrow')
    await c.ev("__game.Survey.close()"); await asyncio.sleep(0.3)

    print('play')
    await c.ev("__game.Input.fallback = false"); await asyncio.sleep(0.4)
    for t in ('mousePressed', 'mouseReleased'): await c.send('Input.dispatchMouseEvent', type=t, x=W // 2, y=H // 2, button='left', clickCount=1)
    await asyncio.sleep(0.8)
    lock = await c.ev("JSON.stringify({locked: document.pointerLockElement === document.getElementById('game'), fallback: __game.Input.fallback, resume: !document.getElementById('resume').hidden})")
    print('  after a click on the view:', lock)
    if json.loads(lock)['locked']: await at('the view, pointer captured (hidden)', [W // 2, H // 2], 'auto')
    else: print('  (headless Chrome gave no capture: the view is read without it)'); await at('the view (#game)', '#game', 'auto')
    await c.ev("document.exitPointerLock(); __game.Input.expectUnlock = true; __game.Input.fallback = true"); await asyncio.sleep(0.5)
    print('drag-to-look (fallback)')
    await at('the view, drag-to-look', [W // 2, H // 2], 'auto')

    print('touch (the iPad): nothing new, the system cursors as before')
    await c.ev("__game.Input.fallback = false; __game.Touch.enable(true)"); await asyncio.sleep(0.4)
    await at('Paused hidden under touch: the view', [W // 2, H // 2], 'auto')
    await c.ev("__game.UI.openPause()"); await asyncio.sleep(0.4)
    await at('a panel', await mid('#panel h2'), 'auto')
    await at('a button', await mid('#panel .db'), 'pointer')
    await at('the backdrop', [30, 30], 'auto')
    await c.ev("document.querySelector('#panel .db').disabled = true")
    await at('a disabled button', '#panel .db', 'default')
    await c.ev("__game.UI.close(true); __game.MapView.open()"); await asyncio.sleep(1.0)
    await at('the map canvas', [W // 2, H // 2], 'auto')
    await at('a map button', await mid('#mapzin'), 'pointer')
    await c.ev("__game.MapView.close(); __game.Touch.enable(false)")

    # the sheet: the images exactly as the page gives them to the browser
    urls = json.loads(await c.ev("JSON.stringify(['--cur-arrow','--cur-hand'].map(k=>{const v=getComputedStyle(document.documentElement).getPropertyValue(k);return {u:[...v.matchAll(/url\\(\"?(data:[^\")]+)/g)].map(m=>m[1]), hot:(v.match(/\\)\\s+(\\d+)\\s+(\\d+)\\s*,/)||[]).slice(1).map(Number)}}))"))
    # and the menus at a 2x screen, for the 2x images
    await c.send('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=2, mobile=False); await asyncio.sleep(0.6)
    await c.ev("__game.UI.openPause()"); await asyncio.sleep(0.6); await c.shot(f'{OUT}/pause_2x.png')
    await boxes(pause='#panel', resume='#panel .db', ph='#panel h2')
    await c.ev("__game.UI.close(true)")
    for l in c.errors()[:8]: print('LOG', l[:600])
    c.stop()
    sheet(urls, R)
    print('wrong cursor on:', bad if bad else 'none')
    sys.exit(1 if bad else 0)

def img(u): return Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGBA')

def sheet(urls, R):
    (a1, a2), (h1, h2) = [list(map(img, d['u'][:2])) if len(d['u']) > 1 else [img(d['u'][0])] * 2 for d in urls]
    hots = [d['hot'] for d in urls]
    try: font = ImageFont.truetype('DejaVuSans.ttf', 18); small = ImageFont.truetype('DejaVuSans.ttf', 14)
    except OSError: font = small = ImageFont.load_default()
    S = Image.new('RGBA', (1500, 1120), (24, 20, 16, 255)); d = ImageDraw.Draw(S)
    d.text((24, 16), 'The menus\' cursors, drawn in code (genCursor, src/01_textures.js)', font=font, fill=(234, 220, 180))
    # scaled up (the 2x image, nearest neighbour), on the menu brown and on a light ground, hot spot marked
    x0 = 24
    for name, im, hot in (('arrow', a2, hots[0]), ('hand', h2, hots[1])):
        for gi, ground in enumerate(((40, 34, 27), (214, 200, 168))):
            big = im.resize((im.width * 4, im.height * 4), Image.NEAREST); X, Y = x0 + gi * 280, 70
            d.rectangle([X, Y, X + 256, Y + 256], fill=ground + (255,)); S.alpha_composite(big, (X, Y))
            hx, hy = X + hot[0] * 8, Y + hot[1] * 8; d.line([hx - 10, hy, hx + 10, hy], fill=(230, 40, 30), width=2); d.line([hx, hy - 10, hx, hy + 10], fill=(230, 40, 30), width=2)
        d.text((x0, 334), f'{name}: 32 px (16-px grid, 2 px a pixel), 64 px for 2x screens; hot spot ({hot[0]}, {hot[1]}) in red', font=small, fill=(203, 189, 152))
        x0 += 740
    # at real size on the game's menus: a 1x screen with the 1x image, a 2x screen with the 2x one; the hand on a button, the arrow off them
    def put(base, im, hot, x, y, k=1): base.alpha_composite(im, (round(x - hot[0] * k), round(y - hot[1] * k)))
    def crop(path, x0, y0, k=1, w=460, h=270): return Image.open(f'{OUT}/{path}').convert('RGBA').crop((round(x0 * k), round(y0 * k), round((x0 + w) * k), round((y0 + h) * k)))
    n, m, b, p, z = R['new'], R['menu'], R['back'], R['panel'], R['zin']
    x0, y0 = m['x'] + m['w'] / 2 - 230, n['y'] - 40; tc = crop('title_1x.png', x0, y0)
    put(tc, h1, hots[1], n['x'] + n['w'] * 0.62 - x0, n['y'] + n['h'] * 0.55 - y0); put(tc, a1, hots[0], m['x'] - 50 - x0, n['y'] + 120 - y0)
    x0, y0 = p['x'] + p['w'] / 2 - 230, b['y'] - 200; sc = crop('settings_1x.png', x0, y0)
    put(sc, h1, hots[1], b['x'] + b['w'] * 0.6 - x0, b['y'] + b['h'] * 0.55 - y0); put(sc, a1, hots[0], p['x'] + 150 - x0, b['y'] - 110 - y0)
    x0, y0 = W - 460, 0; mc = crop('map_1x.png', x0, y0)
    put(mc, h1, hots[1], z['x'] + z['w'] * 0.55 - x0, z['y'] + z['h'] * 0.6 - y0); put(mc, a1, hots[0], W - 290 - x0, 170 - y0)
    y = 370; d.text((24, y), 'Real size on a 1x screen: the title, a panel (Settings) and the map', font=font, fill=(234, 220, 180)); y += 30
    for i, im in enumerate((tc, sc, mc)): S.alpha_composite(im, (24 + i * 486, y))
    P, r, ph = R['pause'], R['resume'], R['ph']
    x0, y0 = P['x'] + P['w'] / 2 - 230, P['y'] - 10; pc = crop('pause_2x.png', x0, y0, 2, 460, 190)
    put(pc, h2, hots[1], (r['x'] + r['w'] * 0.62 - x0) * 2, (r['y'] + r['h'] * 0.55 - y0) * 2, 2); put(pc, a2, hots[0], (ph['x'] + 230 - x0) * 2, (ph['y'] + 14 - y0) * 2, 2)
    y += 290; d.text((24, y), 'A 2x screen (the pause menu), pixel for pixel: the 64-px images', font=font, fill=(234, 220, 180)); y += 30
    S.alpha_composite(pc, (24, y))
    S.convert('RGB').save(f'{OUT}/sheet.png'); print('sheet:', f'{OUT}/sheet.png')

asyncio.run(main())
