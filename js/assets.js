// ============================================================
//  ASSET MANIFEST + LOADER
//  Drop PNG/MP3 files into revamp/assets/... with the names below.
//  Anything missing falls back to a drawn placeholder, so the game
//  always runs. See ASSETS.md for the full list + generation prompts.
// ============================================================

const MOODS = ['neutral', 'happy', 'angry'];

const ASSET_MANIFEST = (() => {
  const m = {
    'bg/shop':          'assets/bg/shop.jpg',
    'bg/title':         'assets/bg/title.png',
    'bg/storefront':    'assets/bg/storefront.jpg',
    'ui/sign_open':     'assets/ui/sign_open.png',
    'ui/sign_closed':   'assets/ui/sign_closed.png',
    'bg/counter_front': 'assets/bg/counter_front.png',
    'ui/logo':          'assets/ui/logo.png',
    'ui/coin':          'assets/ui/icon_coin.png',
    'ui/star':          'assets/ui/icon_star.png',
    'ui/star_empty':    'assets/ui/icon_star_empty.png',
    'ui/clock':         'assets/ui/icon_clock.png',
    'ui/served':        'assets/ui/icon_served.png',
    'ui/ledger':        'assets/ui/icon_ledger.png',
    'ui/book':          'assets/ui/icon_book.png',
    'ui/sound':         'assets/ui/icon_sound.png',
    'ui/trash':         'assets/ui/icon_trash.png',
    'ui/lock':          'assets/ui/icon_lock.png',
    'ui/ticket':        'assets/ui/order_ticket.png',
    'ui/bubble':        'assets/ui/speech_bubble.png',
    'fx/steam':         'assets/fx/steam.png',
    'fx/coin':          'assets/fx/coin.png',
    'fx/sparkle':       'assets/fx/sparkle.png',
    'fx/heart':         'assets/fx/heart.png',
    'fx/anger':         'assets/fx/anger.png',
  };
  for (const k in INGREDIENTS)   m[`ing/${k}`] = `assets/ingredients/${k}.png`;
  for (const k in PREP)          m[`prep/${k}`] = `assets/prep/${k}.png`;
  for (const k in STATIONS)      m[`eq/${k}`] = `assets/equipment/${k}.png`;
  for (const k in DRINKS)        m[`drink/${k}`] = `assets/drinks/${k}.png`;
  m['drink/empty_cup'] = 'assets/drinks/empty_cup.png';
  m['drink/empty_icedcup'] = 'assets/drinks/empty_icedcup.png';
  for (const k in SHOP_UPGRADES) m[`decor/${k}`] = `assets/decor/${k}.png`;
  for (const k of ['register', 'tipjar_back', 'tipjar_money', 'tipjar_front']) m[`decor/${k}`] = `assets/decor/${k}.png`;
  for (const k in CUSTOMERS) for (const v of (CUSTOMERS[k].variants || [])) for (const mood of MOODS)
    m[`cust/${k}_${v}_${mood}`] = `assets/customers/${k}_${v}_${mood}.png`;
  return m;
})();

const AUDIO_MANIFEST = {
  music:    'assets/audio/music_loop.mp3',
  ambience: 'assets/audio/cafe_ambience.mp3',
  click:    'assets/audio/click.mp3',
  bell:     'assets/audio/door_bell.mp3',
  grind:    'assets/audio/grinder.mp3',
  espresso: 'assets/audio/espresso.mp3',
  steam:    'assets/audio/steam.mp3',
  pour:     'assets/audio/pour.mp3',
  ice:      'assets/audio/ice.mp3',
  ding:     'assets/audio/ready_ding.mp3',
  cash:     'assets/audio/cash.mp3',
  happy:    'assets/audio/happy.mp3',
  fail:     'assets/audio/fail.mp3',
  dayend:   'assets/audio/day_end.mp3',
  serve:    'assets/audio/serve_bell.mp3',
  page:     'assets/audio/page.mp3',
};

const Art = {
  loaded: {},   // key -> true if the image file exists

  preload(onProgress) {
    const keys = Object.keys(ASSET_MANIFEST);
    let done = 0;
    return Promise.all(keys.map(key => new Promise(res => {
      const img = new Image();
      const finish = ok => { if (ok) this.loaded[key] = true; done++; onProgress && onProgress(done / keys.length); res(); };
      img.onload = () => finish(img.naturalWidth > 0);
      img.onerror = () => finish(false);
      img.src = ASSET_MANIFEST[key];
    })));
  },

  has(key) { return !!this.loaded[key]; },
  src(key) { return ASSET_MANIFEST[key]; },

  // Generic: real image if present, otherwise the fallback HTML.
  img(key, fallback, cls = '') {
    if (this.has(key)) return `<img class="art ${cls}" src="${this.src(key)}" alt="" draggable="false">`;
    return fallback;
  },

  badge(emoji, cls = '') { return `<span class="ph-badge ${cls}">${emoji}</span>`; },

  ingredient(k, cls = '') { return this.img(`ing/${k}`, this.badge(INGREDIENTS[k].emoji, cls), cls); },
  prep(k, cls = '')       { return this.img(`prep/${k}`, this.badge(PREP[k].emoji, cls), cls); },
  addon(k, cls = '') {
    const ingKey = k === 'coldmilk' ? 'milk' : k;
    return this.ingredient(ingKey, cls);
  },
  equipment(k, cls = '')  { return this.img(`eq/${k}`, this.badge(STATION_EMOJI[k] || '⚙️', cls), cls); },
  ui(k, emoji, cls = '')  { return this.img(`ui/${k}`, `<span class="ph-icon ${cls}">${emoji}</span>`, cls); },

  // A drink: finished art if available, else a generated cup with liquid layers.
  drink(key, cls = '') {
    if (this.has(`drink/${key}`)) return `<img class="art ${cls}" src="${this.src(`drink/${key}`)}" alt="" draggable="false">`;
    const d = DRINKS[key];
    return this.cupSVG(d.cup, d.contents, cls);
  },

  // Cup for the assembly area (layers reflect actual contents).
  cupSVG(cupType, contents, cls = '') {
    const iced = cupType === 'icedcup';
    if (!contents.length) {
      const k = iced ? 'drink/empty_icedcup' : 'drink/empty_cup';
      if (this.has(k)) return `<img class="art ${cls}" src="${this.src(k)}" alt="" draggable="false">`;
    }
    const layers = contents.map(c => (PREP[c] && PREP[c].layer) || (ADDONS[c] && ADDONS[c].layer)).filter(Boolean);
    const top = 30, bottom = 108, h = (bottom - top);
    const fillH = layers.length ? h * Math.min(1, 0.3 + 0.25 * layers.length) : 0;
    const each = layers.length ? fillH / layers.length : 0;
    let y = bottom, rects = '';
    layers.forEach(col => {
      const lh = each;
      y -= lh;
      rects += `<rect x="0" y="${y}" width="120" height="${lh + 0.5}" fill="${col}"/>`;
    });
    const hasIce = contents.includes('ice');
    const ice = hasIce ? `<g opacity=".75"><rect x="34" y="${Math.max(y, 40)}" width="16" height="16" rx="3" fill="#f2fbff" transform="rotate(12 42 50)"/><rect x="58" y="${Math.max(y, 40) + 10}" width="15" height="15" rx="3" fill="#eaf8ff" transform="rotate(-10 65 60)"/><rect x="45" y="${Math.max(y, 40) + 26}" width="14" height="14" rx="3" fill="#f2fbff"/></g>` : '';
    if (iced) {
      return `<svg class="cup-svg ${cls}" viewBox="0 0 120 130"><defs><clipPath id="icl"><path d="M22 22 L98 22 L88 118 L32 118 Z"/></clipPath></defs>
        <g clip-path="url(#icl)"><rect x="0" y="0" width="120" height="130" fill="rgba(220,240,255,.35)"/>${rects}${ice}</g>
        <path d="M22 22 L98 22 L88 118 L32 118 Z" fill="none" stroke="#8fb6c9" stroke-width="3"/>
        <rect x="16" y="14" width="88" height="10" rx="4" fill="#cfe6f1" stroke="#8fb6c9" stroke-width="2"/>
        <rect x="64" y="0" width="6" height="40" rx="2" fill="#e05b4b" transform="rotate(14 67 20)"/></svg>`;
    }
    return `<svg class="cup-svg ${cls}" viewBox="0 0 130 130"><defs><clipPath id="ccl"><path d="M18 28 L102 28 L96 104 Q94 116 82 116 L38 116 Q26 116 24 104 Z"/></clipPath></defs>
      <path d="M100 46 Q126 46 124 70 Q122 92 96 92" fill="none" stroke="#e9e2d6" stroke-width="10"/>
      <path d="M100 46 Q126 46 124 70 Q122 92 96 92" fill="none" stroke="#b8a993" stroke-width="2"/>
      <path d="M18 28 L102 28 L96 104 Q94 116 82 116 L38 116 Q26 116 24 104 Z" fill="#fbf8f2"/>
      <g clip-path="url(#ccl)">${rects}</g>
      <path d="M18 28 L102 28 L96 104 Q94 116 82 116 L38 116 Q26 116 24 104 Z" fill="none" stroke="#b8a993" stroke-width="3"/>
      <ellipse cx="60" cy="122" rx="56" ry="6" fill="#e9e2d6" stroke="#b8a993" stroke-width="2"/></svg>`;
  },

  // Customer: real sprite (mood variant → neutral → generated).
  customer(key, mood = 'neutral', variant) {
    const vs = CUSTOMERS[key].variants || [];
    const v = vs.includes(variant) ? variant : vs[0];
    for (const m of [mood, 'neutral']) {
      const k = `cust/${key}_${v}_${m}`;
      if (this.has(k)) return `<img class="art cust-art" src="${this.src(k)}" alt="" draggable="false">`;
    }
    return this.customerSVG(CUSTOMERS[key].look, mood);
  },

  customerSVG(l, mood) {
    const mouth = mood === 'happy' ? '<path d="M50 74 Q60 84 70 74" stroke="#3a2418" stroke-width="3" fill="none" stroke-linecap="round"/>'
                : mood === 'angry' ? '<path d="M50 80 Q60 72 70 80" stroke="#3a2418" stroke-width="3" fill="none" stroke-linecap="round"/>'
                : '<path d="M52 77 L68 77" stroke="#3a2418" stroke-width="3" stroke-linecap="round"/>';
    const brows = mood === 'angry' ? '<path d="M40 50 L52 55 M80 50 L68 55" stroke="#3a2418" stroke-width="3" stroke-linecap="round"/>' : '';
    const blush = mood === 'happy' ? '<circle cx="42" cy="70" r="5" fill="#f08a7a" opacity=".45"/><circle cx="78" cy="70" r="5" fill="#f08a7a" opacity=".45"/>' : '';
    const acc = {
      beanie:   `<path d="M30 42 Q60 8 90 42 Z" fill="#c0504d"/><rect x="28" y="38" width="64" height="9" rx="4" fill="#9e3b38"/>`,
      tie:      `<path d="M56 112 L64 112 L66 150 L60 160 L54 150 Z" fill="#a33"/><path d="M44 104 L60 116 L76 104" fill="#fff"/>`,
      sunhat:   `<ellipse cx="60" cy="34" rx="48" ry="9" fill="#e8cf8f"/><path d="M36 34 Q60 2 84 34 Z" fill="#e8cf8f"/><rect x="38" y="27" width="44" height="6" fill="#d0614f"/>`,
      glasses:  `<circle cx="48" cy="60" r="9" fill="none" stroke="#333" stroke-width="2.5"/><circle cx="72" cy="60" r="9" fill="none" stroke="#333" stroke-width="2.5"/><path d="M57 60 L63 60" stroke="#333" stroke-width="2.5"/>`,
      beret:    `<ellipse cx="54" cy="30" rx="34" ry="12" fill="#2f2f45"/><circle cx="56" cy="18" r="3" fill="#2f2f45"/>`,
      headband: `<rect x="30" y="38" width="60" height="8" rx="3" fill="#fff"/><rect x="30" y="40" width="60" height="3" fill="#e2574c"/>`,
      monocle:  `<circle cx="72" cy="60" r="10" fill="rgba(255,255,255,.2)" stroke="#c9a227" stroke-width="2.5"/><path d="M82 62 Q86 90 78 110" stroke="#c9a227" stroke-width="1.5" fill="none"/><rect x="38" y="10" width="44" height="24" rx="3" fill="#222"/><rect x="28" y="32" width="64" height="5" rx="2" fill="#222"/>`,
      shades:   `<rect x="36" y="53" width="20" height="12" rx="4" fill="#111"/><rect x="64" y="53" width="20" height="12" rx="4" fill="#111"/><path d="M56 58 L64 58" stroke="#111" stroke-width="3"/>`,
    }[l.acc] || '';
    const eyes = l.acc === 'shades' ? '' : `<circle cx="48" cy="60" r="4" fill="#2b1d14"/><circle cx="72" cy="60" r="4" fill="#2b1d14"/>`;
    return `<svg class="cust-art cust-svg" viewBox="0 0 120 220">
      <path d="M14 220 Q14 112 60 106 Q106 112 106 220 Z" fill="${l.shirt}"/>
      <rect x="52" y="90" width="16" height="20" fill="${l.skin}"/>
      <ellipse cx="60" cy="62" rx="32" ry="36" fill="${l.skin}"/>
      <path d="M28 58 Q26 22 60 22 Q94 22 92 58 Q86 36 60 36 Q34 36 28 58 Z" fill="${l.hair}"/>
      ${eyes}${brows}${blush}${mouth}${acc}
    </svg>`;
  },
};

const STATION_EMOJI = { grinder: '⚙️', espresso: '☕', kettle: '🫖', steamer: '♨️', frother: '🌀', pump: '🧴', drip: '⏳', icemaker: '🧊' };
