// ============================================================================
//  The holiday season (1–25 December, or whenever the player turns it on)
//
//  The café and the storefront dress for Christmas, and the café stays open into the evening: over a
//  shop day the light goes from a winter afternoon through dusk to night (three paintings crossfade),
//  snow falls behind the glass, the stove fire flickers and the fairy lights twinkle.
//  On the title screen the street follows the player's real clock instead.
// ============================================================================
const Holiday = {
  KEY: 'grandpour.holiday',
  built: false,
  n: -1, d: -1,                      // current night / dusk amounts in the café (0..1)

  pref() { try { return localStorage.getItem(this.KEY) || 'auto'; } catch (e) { return 'auto'; } },
  inSeason(t = new Date()) { return t.getMonth() === 11 && t.getDate() <= 25; },
  get on() { const p = this.pref(); return p === 'on' || (p === 'auto' && this.inSeason()); },
  // auto → on → off → auto
  cycle() {
    const next = { auto: 'on', on: 'off', off: 'auto' }[this.pref()];
    try { localStorage.setItem(this.KEY, next); } catch (e) {}
    this.apply();
    return next;
  },
  label(p = this.pref()) {
    return { auto: 'Auto (1–25 Dec)', on: 'Always on', off: 'Off' }[p] + (p === 'auto' ? (this.inSeason() ? ', on now' : ', off now') : '');
  },

  init() {
    this.apply();
    setInterval(() => { if (this.on) this.titleClock(); else if (this.pref() === 'auto' && this.inSeason()) this.apply(); }, 60000);
  },

  apply() {
    const on = this.on;
    document.documentElement.classList.toggle('holiday', on);
    const doodle = document.querySelector('.chalk-doodle');
    if (doodle) doodle.textContent = on ? 'Joyeux Noël' : '☕ ~ ♥';
    if (on && !this.built) this.build();
    if (this.snow) { this.snow.forEach(s => on ? s.start() : s.stop()); }
    if (typeof Sound !== 'undefined') Sound.season();
    if (on) { this.titleClock(); this.n = this.d = -1; this.scene(typeof Game !== 'undefined' && Game.s ? Game.s.dayTime / DAY_LENGTH : 0); }
    else this.reset();
  },

  // ------------------------------------------------------------------ build the layers (once)
  // The café and the storefront are swapped for their painted Christmas versions (garland, tree, wreaths,
  // fairy lights, the wood stove), each in afternoon, dusk and night light; the painted bulbs twinkle.
  build() {
    this.built = true;
    const scene = document.querySelector('#scene'), bg = document.querySelector('#scene-bg');
    const sbg = document.querySelector('#street-bg');
    const el = (tag, id, cls) => { const e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; return e; };

    const day = el('div', 'scene-xday', 'scene-grade'), dusk = el('div', 'scene-dusk', 'scene-grade'), night = el('div', 'scene-night', 'scene-grade');
    const snowC = el('canvas', 'scene-snow', 'outside-only'), frost = el('canvas', 'scene-frost', 'outside-only');
    const fire = el('div', 'stove-fire'), pool = el('div', 'lamp-pool');
    const tw = el('div', 'xmas-twinkle', 'tw');
    tw.innerHTML = this.glints(BULBS.cafe);
    bg.after(day, dusk, night, snowC, frost, fire, pool, tw);
    scene.append(el('div', 'night-vignette'));

    const imgs = ['storefront_xmas', 'storefront_xmas_dusk', 'storefront_xmas_night'].map((n, i) => {
      const im = el('img', ['street-xday', 'street-dusk', 'street-night'][i], 'street-grade'); im.src = `assets/bg/${n}.jpg`; im.alt = ''; return im; });
    const stw = el('div', 'xmas-street-twinkle', 'tw'); stw.innerHTML = this.glints(BULBS.street, 1.6);
    sbg.after(...imgs, stw);
    // the menu board on the pavement gets its garland too, and its fairy lights twinkle
    const btw = el('div', 'board-twinkle', 'tw');
    btw.innerHTML = BULBS.board.map(([x, y], i) => `<i style="left:${x}%;top:${y}%;--s:.7;--tw:${(2.4 + (i * 37 % 30) / 10).toFixed(2)}s;animation-delay:${(-(i * 53 % 60) / 10).toFixed(2)}s"></i>`).join('');
    document.querySelector('.aframe').prepend(btw);
    const tsnow = el('canvas', 'title-snow');
    document.querySelector('#title-screen .street-light').after(tsnow);
    // warm the cache so the first crossfade has its pictures ready
    ['shop_xmas_dusk', 'shop_xmas_night'].forEach(n => { const i = new Image(); i.src = `assets/bg/${n}.jpg`; });

    this.frost(frost);
    this.snow = [new Snow(snowC, 1600, 679, 150, 1), new Snow(tsnow, 1600, 900, 230, 1.15)];
  },
  // a soft star of light over each painted bulb, each on its own slow twinkle
  glints(pts, k = 1) {
    const r = rng(17);
    return pts.map(([x, y, s]) => `<i style="left:${x}px;top:${y}px;--s:${(s * .5 + .6) * k};--tw:${(2.4 + r() * 3.6).toFixed(2)}s;animation-delay:${(-r() * 6).toFixed(2)}s"></i>`).join('');
  },

  // ------------------------------------------------------------------ day → dusk → night in the café
  // t is the fraction of the shop day gone (0 at opening, 1 at closing): 3 pm to 11 pm on the café clock
  scene(t) {
    if (!this.on || !this.built) return;
    t = Math.max(0, Math.min(1, t));
    const d = Math.round(smooth(.05, .26, t) * 1000) / 1000, n = Math.round(smooth(.27, .52, t) * 1000) / 1000;
    if (d === this.d && n === this.n) return;
    const wasNight = this.n > .5;
    this.d = d; this.n = n;
    if (wasNight !== n > .5 && typeof Sound !== 'undefined' && Sound.xmas) Sound.nextTrack(6);
    const sc = document.querySelector('#scene');
    sc.style.setProperty('--dusk', d); sc.style.setProperty('--night', n);
  },
  cafeTime(t) {
    const m = Math.round(15 * 60 + Math.max(0, Math.min(1, t)) * 8 * 60), h = Math.floor(m / 60) % 24;
    return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
  },
  reset() {
    const sc = document.querySelector('#scene');
    if (sc) { sc.style.removeProperty('--dusk'); sc.style.removeProperty('--night'); }
    const st = document.querySelector('#title-screen');
    if (st) { st.style.removeProperty('--dusk'); st.style.removeProperty('--night'); }
  },

  // ------------------------------------------------------------------ the street follows the real clock
  titleClock(now = new Date()) {
    const h = now.getHours() + now.getMinutes() / 60;
    // winter: dark before eight in the morning and from about half past five
    const night = Math.max(smooth(16.9, 18.2, h), 1 - smooth(6.8, 8.1, h));
    const dusk = Math.max(smooth(15.4, 16.9, h), 1 - smooth(7.6, 9.2, h));
    const st = document.querySelector('#title-screen');
    st.style.setProperty('--dusk', dusk.toFixed(3)); st.style.setProperty('--night', night.toFixed(3));
  },

  // ------------------------------------------------------------------ painting helpers
  paint(canvas, w, h, k, fn) {
    canvas.width = w * k; canvas.height = h * k;
    const ctx = canvas.getContext('2d'); ctx.scale(k, k); ctx.lineCap = 'round';
    fn(ctx);
  },
  // frost creeping in from the corners and the bottom of each pane, only on the glass
  frost(canvas) {
    this.paint(canvas, 1600, 679, 1, ctx => {
      const r = rng(21);
      const panes = [[0, 0, 67, 427], [100, 0, 277, 377], [495, 20, 691, 231], [495, 269, 691, 373], [1201, 27, 1491, 364], [1524, 27, 1600, 364]];
      for (const [x0, y0, x1, y1] of panes) {
        for (const [cx, cy] of [[x0, y1], [x1, y1], [x0, y0], [x1, y0]]) {
          const R = 34 + r() * 40, g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
          g.addColorStop(0, '#eef6ff70'); g.addColorStop(.45, '#dfeeff2a'); g.addColorStop(1, '#dfeeff00');
          ctx.fillStyle = g; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        }
        const g = ctx.createLinearGradient(0, y1, 0, y1 - 30);
        g.addColorStop(0, '#f4f9ff60'); g.addColorStop(1, '#f4f9ff00');
        ctx.fillStyle = g; ctx.fillRect(x0, y1 - 30, x1 - x0, 30);
      }
    });
  },

  // after dark, nobody says bonjour
  evening(text) { return this.on && this.n > .5 ? text.replace(/\bBonjour\b/g, 'Bonsoir').replace(/\bmorning\b/g, 'evening') : text; },
  // this customer's own holiday line for the moment (greet, wait, happy, wrong, grumble, refuse), or null to use the year-round one
  lines(type, kind) {
    const bank = this.on && HOLIDAY_CUSTOMER_LINES[type]; let pool = bank && bank[kind];
    if (!pool || Math.random() > .85) return null;
    if (kind === 'greet') pool = pool.filter(l => !(this.n > .5 && /^Bonjour/.test(l)) && !(this.n < .3 && /^Bonsoir/.test(l)));
    return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
  },
  // a holiday line now and then, instead of the usual greeting
  line(type) {
    if (!this.on || Math.random() > .08 + .12 * Math.max(0, this.n)) return null;
    return HOLIDAY_LINES[Math.floor(Math.random() * HOLIDAY_LINES.length)];
  },
};

const BULBS = {"board":[[52.56,3.84],[20.61,4.72],[46.36,4.75],[79.44,4.81],[35.06,6.96],[31.25,7.48],[71.04,7.31],[66.39,7.62],[91.3,7.87],[13.6,8.27],[85.14,8.37],[57.36,8.94],[46.01,10.31],[64.42,11.05],[10.3,11.18],[37.58,11.03],[2.99,11.94],[6.43,11.74],[22.44,12.26],[88.6,12.41],[76.85,12.98],[97.57,14.74],[90.96,15.82],[8.73,18.49],[91.31,18.79],[4.72,23.17],[92.06,26.25],[7.99,28.23],[4.19,31.17],[91.94,34.05],[97.48,36.3],[2.41,37.66],[94.27,37.53],[7.67,39.49],[93.47,39.94],[2.72,42.06],[92.56,46.29],[4.1,47.8],[97.29,50.95],[8.84,52.61],[92.84,61.32],[87.81,62.21],[86.69,64.43],[88.94,65.15],[3.46,66.84],[96.76,66.8],[85.99,67.33],[89.72,67.22],[46.47,69.47],[87.95,69.09],[33.64,70.62],[12.25,70.73],[26.87,70.87],[57.42,71.18],[80.73,71.11],[74.28,71.28],[39.01,73.11],[10.97,73.77],[90.52,73.83],[20.91,73.94],[71.19,73.94],[49.81,74.3],[59.14,75.14]],"cafe":[[54.2,129.6,1],[904.4,159.2,1],[1423.9,151.9,1],[58.1,101.1,1],[543.6,171.2,1],[127.4,159.1,1],[328.7,281.6,3],[1170.0,290.7,1],[1302.2,161.1,1],[1117.2,172.4,1],[1442.3,70.0,1],[688.4,111.1,2],[264.5,64.9,1],[1342.4,98.3,1],[1085.1,302.4,2],[1377.2,219.6,3],[1541.3,268.5,1],[1065.8,143.6,1],[115.0,145.0,1],[1414.0,149.7,1],[1539.5,308.7,1],[1015.3,182.1,1],[145.7,374.1,3],[1487.7,256.3,1],[1263.4,171.0,3],[38.0,579.2,2],[1480.5,49.0,1],[1532.9,297.2,1],[670.5,26.9,1],[816.8,161.0,1],[1400.7,184.4,1],[1219.8,53.5,1],[1505.7,203.0,1],[1531.5,324.8,1],[7.8,108.2,1],[630.3,27.5,1],[1314.2,45.3,1],[1099.3,186.3,1],[223.0,129.0,1],[105.0,133.0,1],[84.7,384.4,1],[161.2,487.5,1],[494.5,128.4,2],[1444.0,157.3,1],[1308.0,122.7,1],[1206.9,45.5,1],[1003.9,170.0,2],[1271.9,193.3,1],[1162.7,159.7,1],[1437.7,56.5,1],[496.6,33.6,2],[202.2,348.1,3],[559.4,231.1,2],[165.0,119.7,1],[1492.8,35.2,1],[1238.3,167.0,1],[1094.2,289.2,1],[1044.2,318.5,2],[533.1,230.9,2],[624.2,231.0,2],[1597.2,65.9,1],[497.6,218.4,2],[176.5,78.5,2],[1518.2,37.7,1],[1522.0,256.3,1],[113.8,12.4,3],[1513.0,174.3,2],[154.3,253.5,1],[1285.3,197.5,1],[888.5,269.7,1],[517.5,28.5,1],[1027.3,177.2,1],[991.2,333.5,1],[1026.0,315.9,2],[1114.8,301.9,2],[1139.5,146.5,1],[178.7,142.7,1],[933.5,175.3,1],[1392.3,55.7,1],[138.3,414.3,2],[1284.8,67.1,1],[689.4,132.0,1],[688.8,148.9,1],[566.8,101.3,1],[24.3,31.6,1],[1187.0,294.0,1],[191.7,123.7,1],[53.3,389.3,1],[1374.8,36.6,1],[962.5,150.0,1],[150.0,607.5,1],[1235.3,64.1,1],[1010.7,159.2,1],[113.1,157.1,1],[170.8,256.6,1],[911.9,302.0,1],[897.4,152.6,1],[610.9,23.1,2],[690.0,24.0,2],[66.5,447.7,1],[1427.0,134.3,1],[120.0,39.2,2],[922.1,377.5,1],[916.0,145.5,1],[133.4,430.9,1],[8.5,77.3,1],[1536.5,110.2,1],[1529.4,233.9,1],[1060.5,288.1,1],[1456.4,54.7,1]],"street":[[341.7,495.2,2],[283.9,291.1,1],[97.7,506.3,1],[2058.1,385.9,3],[2718.0,779.8,1],[695.6,505.3,1],[232.7,265.6,1],[164.2,496.8,1],[2646.3,644.3,1],[2047.7,401.5,1],[2453.2,751.6,3],[1596.0,346.0,1],[2296.5,370.5,1],[2499.5,715.6,3],[372.3,445.7,1],[2430.6,434.4,1],[1775.9,1048.8,2],[1115.9,214.7,1],[1205.2,282.8,1],[2483.8,412.5,3],[2649.0,670.7,1],[2480.0,368.2,1],[1639.4,422.7,2],[2690.8,396.8,3],[1664.2,423.8,1],[2610.2,770.8,1],[965.0,425.0,1],[1764.0,260.1,3],[383.3,184.7,1],[79.5,281.2,1],[2278.3,263.0,2],[2735.0,781.0,1],[2326.5,205.5,1],[2475.7,430.8,1],[719.5,473.9,1],[2764.5,236.6,2],[263.6,507.1,1],[2707.7,228.0,2],[1786.3,412.9,3],[2773.0,778.1,1],[820.7,230.3,1],[2742.4,546.9,3],[371.7,199.3,1],[2259.3,824.6,3],[2320.0,565.1,3],[2726.5,922.9,3],[1846.3,218.7,2],[70.3,266.8,1],[1903.3,254.6,3],[2331.0,331.4,2],[2275.7,476.3,3],[986.3,293.7,2],[1792.1,626.1,2],[1744.8,426.9,1],[2037.6,347.2,1],[1657.7,367.7,2],[2584.0,427.0,1],[2767.0,466.0,2],[2564.0,585.1,3],[322.5,489.5,1],[2722.0,742.6,1],[1768.6,317.8,1],[2491.8,802.6,1],[2578.9,714.4,2],[2113.1,249.2,2],[1591.0,365.0,1],[2668.1,411.4,3],[2746.5,676.5,1],[2589.7,782.6,1],[842.5,279.3,1],[1686.5,337.5,1],[1295.2,282.7,2],[135.4,432.2,2],[406.0,201.2,1],[945.4,297.6,3],[1770.4,510.6,2],[2594.0,698.0,1],[2776.5,657.0,3],[361.8,277.2,1],[302.4,297.1,1],[1173.8,267.3,2],[1778.9,354.3,3],[2266.8,778.3,3],[2155.2,244.4,2],[291.0,435.5,1],[2654.6,734.5,2],[1638.4,330.7,2],[2713.9,625.1,1],[590.8,440.2,1],[2618.0,739.3,1],[2299.1,476.6,2],[165.0,264.5,1],[2281.7,527.2,3],[1898.7,220.7,3],[2760.0,373.5,3],[1763.7,433.1,3],[353.5,163.0,1],[367.8,304.8,1],[2498.7,782.7,1],[1686.0,373.0,1],[159.1,283.6,1],[2673.1,906.0,3],[1777.0,1096.5,1],[1860.2,311.0,3],[2324.8,758.0,1],[2736.5,491.6,3],[2285.4,765.7,3],[1689.0,359.0,1],[365.4,469.3,2],[1891.4,324.8,1],[1067.5,234.8,2],[254.1,277.9,1],[2705.7,740.8,2],[2278.5,396.2,2],[422.6,182.8,1],[106.8,262.3,1],[2570.4,209.9,2],[2712.6,434.8,1],[1776.1,489.0,1],[2516.2,409.1,3]]};

const HOLIDAY_LINES = [
  "Joyeux Noël! Something warm, my fingers are frozen.",
  "Bonsoir! It's snowing on the Butte, I need something cosy.",
  "Your lights look lovely from the street. One more coffee before the market closes?",
  "Still open this late? You're a saint. Joyeux Noël!",
  "Just finished my Christmas shopping. My feet need a sit and a cup.",
  "The bakery is out of bûche de Noël. Console me, s'il vous plaît.",
  "Bonsoir! Walking home under the snow, couldn't pass your window.",
  "Joyeux Noël! Make it a good one, it's the season.",
];

// ------------------------------------------------------------------ small maths
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed * 9301 + 49297; return () => ((s = (s * 9301 + 49297) % 233280) / 233280); }
// ------------------------------------------------------------------ falling snow
class Snow {
  constructor(canvas, w, h, count, size) {
    this.c = canvas; this.w = w; this.h = h; canvas.width = w; canvas.height = h;
    this.ctx = canvas.getContext('2d'); this.size = size; this.run = false; this.wind = 0;
    this.flakes = Array.from({ length: count }, () => this.flake(true));
    // one soft flake, stamped at every size
    const sp = this.sprite = document.createElement('canvas'); sp.width = sp.height = 32;
    const g = sp.getContext('2d').createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#ffffffd0'); g.addColorStop(1, '#ffffff00');
    const sc = sp.getContext('2d'); sc.fillStyle = g; sc.fillRect(0, 0, 32, 32);
  }
  flake(anywhere) {
    const z = Math.random() ** 1.6;              // most flakes far away
    return { x: Math.random() * (this.w + 200) - 100, y: anywhere ? Math.random() * this.h : -20 - Math.random() * 60, z,
      r: (1.6 + z * 5.5) * this.size, vy: 22 + z * 58, ph: Math.random() * 6.3, sw: 6 + z * 16, a: .35 + z * .55 };
  }
  start() { if (this.run) return; this.run = true; this.last = performance.now(); requestAnimationFrame(t => this.frame(t)); }
  stop() { this.run = false; this.ctx.clearRect(0, 0, this.w, this.h); }
  frame(t) {
    if (!this.run) return;
    requestAnimationFrame(tt => this.frame(tt));
    const dt = Math.min(.05, (t - this.last) / 1000); this.last = t;
    if (!this.c.getClientRects().length || document.hidden) return;      // hidden screen: skip the work
    this.wind = Math.sin(t / 7000) * 14 + Math.sin(t / 2300) * 5;
    const ctx = this.ctx; ctx.clearRect(0, 0, this.w, this.h);
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      f.y += f.vy * dt; f.ph += dt * (.8 + f.z);
      f.x += (this.wind * (.4 + f.z) + Math.sin(f.ph) * f.sw * .6) * dt;
      if (f.y > this.h + 20 || f.x < -120 || f.x > this.w + 120) { this.flakes[i] = this.flake(false); continue; }
      ctx.globalAlpha = f.a;
      ctx.drawImage(this.sprite, f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
    }
    ctx.globalAlpha = 1;
  }
}

// per-type lines for the holiday season (greetings that open with Bonjour/Bonsoir only at that time of day)
const HOLIDAY_CUSTOMER_LINES = {
 "student": {
  "greet": [
   "Bonjour! Winter exams are brutal—pour me something warm and festive before I freeze, s'il vous plaît.",
   "Bonsoir! Cramming late for finals—that fireplace and a holiday special are the only things keeping me alive.",
   "Coucou! Love the garland by the window—same corner seat, and something cozy to thaw my hands!"
  ],
  "wait": [
   "Ah, désolé, my winter seminar starts in ten minutes and the snow slowed the metro...",
   "Still brewing? No rush, just... trying not to miss my last lecture before break."
  ],
  "happy": [
   "Magnifique! Like a warm hug in a mug. Joyeux Noël and merci!",
   "C'est trop bon! Officially ready to survive finals week now."
  ],
  "wrong": [
   "Oof, pas tout à fait... I'm freezing and broke, so I'll still drink it, dommage."
  ],
  "grumble": [
   "Whoa, holiday surcharge? Mon portefeuille is crying—between gifts and rent, this hurts, s'il vous plaît!",
   "Aïe, a bit steep for a student's December budget—make it extra warm, merci!",
   "Ouch, my Christmas gift fund just took a hit... okay, fine, just one."
  ],
  "refuse": [
   "C'est trop cher! On a student allowance during the holidays? No way, désolé.",
   "Whoa—at these prices I'm making hot water at the dorm. Joyeux Noël anyway, au revoir!"
  ]
 },
 "office": {
  "greet": [
   "Bonjour! Year-end deadlines don't take a holiday—make it crisp and warm, s'il vous plaît.",
   "Bonsoir, bon courage with the evening rush! Need a quick pick-me-up before late-night gift shopping.",
   "Bonjour. No small talk needed today—just pure holiday precision in a cup."
  ],
  "wait": [
   "Excusez-moi, I'm a little pressed for time—un peu pressé, it's freezing out there!",
   "Checking my watch here... the December crowd at the metro won't wait for me."
  ],
  "happy": [
   "Parfait! Fast, warm, and spot-on. Joyeuses fêtes, à demain!",
   "Très bien! You just saved my December schedule. Merci beaucoup."
  ],
  "wrong": [
   "Non, non... that's not what I ordered. Really slowing down my evening."
  ],
  "grumble": [
   "Holiday prices kicked in overnight, eh? It better be fast at this rate.",
   "Un peu cher for a quick winter stop, but it's too cold to walk elsewhere.",
   "December inflation hit the boulevard? Fine, ring it up."
  ],
  "refuse": [
   "Non merci—I'm not paying luxury gala prices for a commuter cup.",
   "Way overpriced for a quick stop. I'll grab one near the office instead."
  ]
 },
 "retiree": {
  "greet": [
   "Bonjour, mon ami! That little stove by the door makes this the warmest spot in Paris.",
   "Bonsoir! Watching the snow fall outside with a proper winter cup—take your time and do it right.",
   "Salut! Let's see if you've kept the old master's Noël magic alive."
  ],
  "wait": [
   "Hmm, even a patient soul wonders if the milk's gone cold in this winter chill...",
   "Take care not to let the foam settle too long, eh?"
  ],
  "happy": [
   "Ah, délicieux! Just like Christmases in the old days—maybe even better. Joyeux Noël!",
   "Merveilleux. You have real respect for the craft, merci."
  ],
  "wrong": [
   "Dommage... the old owner would have started this one over for the holidays."
  ],
  "grumble": [
   "Mon Dieu, Christmas prices aren't what they used to be! Still, a warm cup on a snowy night is worth it.",
   "A little pricey tonight, mon ami—don't forget your loyal regulars during the holidays!",
   "Hmph, Champs-Élysées holiday rates on a quiet side street... all right, pour me one."
  ],
  "refuse": [
   "Sacré bleu! The old owner never raised prices for Noël. Dommage...",
   "At that price, I'll brew my own by the radiator at home. Joyeux Noël, à plus tard."
  ]
 },
 "tourist": {
  "greet": [
   "Joyeux Noël! Did I say that right? Your fairy lights drew us right in from the snow!",
   "Bonsoir! Can I get one of your Christmas specials—something super Parisian?",
   "Salut! Walking around Montmartre in the cold all evening—we need something warm and festive!"
  ],
  "wait": [
   "Uh, pardon? Just making sure our holiday order didn't get lost!",
   "We're heading to see the Christmas window displays soon—hope it's almost ready!"
  ],
  "happy": [
   "Incroyable! Best holiday drink of our entire winter trip—merci, merci!",
   "Ooh, c'est super bon! Taking a photo with the tree behind it before I even sip!"
  ],
  "wrong": [
   "Oh... I don't think this is the holiday drink we asked for, désolé..."
  ],
  "grumble": [
   "Ooh, Christmas in Paris really is expensive, huh? Oh well, it's the holidays!",
   "Wait—let me convert that in my head... okay, pricey, but it's our Christmas trip!",
   "A bit steep, mais c'est Noël à Paris! One order, please."
  ],
  "refuse": [
   "Whoa, is this a Christmas tourist trap? No thanks, let's check the next street!",
   "Désolé, that's way over our holiday gift budget—we'll pass!"
  ]
 },
 "critic": {
  "greet": [
   "Bonjour. Word around the neighborhood says your winter menu is worth braving the cold for.",
   "Let's test your seasonal craft—spices and chocolate hide nothing from a trained palate.",
   "Bonsoir. Warm me up with proper balance. No holiday shortcuts."
  ],
  "wait": [
   "Pacing is part of winter hospitality, you know...",
   "Hmm. A slow bar lets the frost creep in."
  ],
  "happy": [
   "Formidable. Rich warmth, balanced spice—you've earned a spot in our Christmas dining guide.",
   "Très impressionnant. Expect a glowing holiday mention in Friday's column."
  ],
  "wrong": [
   "Inacceptable. Sloppy seasonal ratios—festive lights won't cover up poor craft."
  ],
  "grumble": [
   "Bold holiday pricing for your current reputation. Let's see if the cup backs it up.",
   "Ambitious winter rates... perfection is no longer optional at this price.",
   "Hmm, charging top-tier festive rates already? You've raised the stakes on yourself."
  ],
  "refuse": [
   "Ridicule. You don't have the stars to justify those holiday prices yet.",
   "Tinsel over substance—charging fine-dining rates without the craft. Au revoir."
  ]
 },
 "celebrity": {
  "greet": [
   "Bonsoir—keep it low-key, s'il vous plaît. Just sneaking away from a holiday gala for the best cup in town.",
   "Salut, darling. A friend on our winter shoot swore by your holiday specials—don't let me down.",
   "Coucou! Need something cozy and decadent before my night shoot in the snow."
  ],
  "wait": [
   "Chéri, my driver is double-parked in the snow outside...",
   "Let's pick up the pace a tiny bit, oui? I'm freezing!"
  ],
  "happy": [
   "Sublime! Worth every bit of the winter hype. Keep the change—Joyeux Noël!",
   "C'est magnifique! I'm bringing the whole cast here after the wrap party."
  ],
  "wrong": [
   "Quelle déception... definitely not worth braving the cold for."
  ],
  "grumble": [
   "Ooh, holiday boutique pricing? Cute—as long as it's fabulous.",
   "Pricey, darling, but winter magic never comes cheap. Go ahead."
  ],
  "refuse": [
   "Chéri, even on a holiday shopping spree I know when I'm being overcharged. Pass."
  ]
 }
};
