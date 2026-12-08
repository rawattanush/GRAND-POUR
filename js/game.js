// ============================================================
//  THE GRAND POUR — main game
// ============================================================
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const fmt = n => (n < 0 ? '-$' : '$') + Math.abs(n).toFixed(2);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const SAVE_KEY = 'grandpour_v2';
const HOT = ['shot', 'hotwater', 'brewed', 'steamed', 'foam'];
const QUEUE_X = [822, 700, 588];               // x centres of queue slots (front first), all behind the island
// where each machine stands on the back counter: centre x, counter-top y (feet), art height (scene px)
const RIG_POS = {                              // staggered front/back so they can stand big; py = brass plate on the counter edge
  grinder:  { x: 926,  y: 424, h: 156, py: 438 },
  espresso: { x: 1020, y: 430, h: 146, py: 438 },
  kettle:   { x: 1122, y: 410, h: 90,  py: 438 },
  steamer:  { x: 1206, y: 430, h: 142, py: 440 },
  frother:  { x: 1290, y: 414, h: 96,  py: 442 },
  pump:     { x: 1366, y: 438, h: 138, py: 446 },
  drip:     { x: 1450, y: 448, h: 144, py: 458 },
  icemaker: { x: 1540, y: 468, h: 146, py: 480 },
};
// what each cup-content needs unlocked
const NEEDS = { shot: 'espresso', hotwater: 'kettle', steamed: 'steamer', foam: 'frother', brewed: 'drip', ice: 'icemaker',
                vanilla: 'pump', caramel: 'pump', chocolate: 'pump', gingerbread: 'pump', coldmilk: null };
// holiday specials (and their syrup) only show while the holiday season is on
const inSeason = o => !o.holiday || Holiday.on;
// 'Espresso Shot + Espresso Shot' reads better as '2× Espresso Shot'
const recipeText = contents => [...new Set(contents)].map(k => { const n = contents.filter(c => c === k).length; return (n > 1 ? n + '× ' : '') + nameOf(k); }).join(' + ');
const TIP_JAR_FULL = 15;                            // $ of tips in one day that fill the jar to the brim
const aN = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w;
const nameOf = k => (PREP[k] && PREP[k].name) || (ADDONS[k] && ADDONS[k].name) || (INGREDIENTS[k] && INGREDIENTS[k].name) || k;
const artOf = (k, cls) => PREP[k] ? Art.prep(k, cls) : ADDONS[k] ? Art.addon(k, cls) : Art.ingredient(k, cls);

const Game = {
  s: null,            // saved state
  jobs: {},           // station runtime: { key: { t, total, queue } }
  paused: false,
  last: 0,
  nextId: 1,

  // ---------------- STATE ----------------
  fresh() {
    const inv = {}; for (const k in INGREDIENTS) inv[k] = INGREDIENTS[k].start;
    const prep = {}; for (const k in PREP) prep[k] = 0;
    const stations = {}; for (const k in STATIONS) stations[k] = { unlocked: STATIONS[k].unlockCost === 0, level: STATIONS[k].unlockCost === 0 ? 1 : 0 };
    const prices = {}; for (const k in DRINKS) prices[k] = DRINKS[k].price;
    const upgrades = {}; for (const k in SHOP_UPGRADES) upgrades[k] = false;
    const discovered = {}; for (const k in CUSTOMERS) discovered[k] = false;
    return {
      money: 100, rep: 1.5, day: 1, dayTime: 0, open: true,
      inv, prep, stations, prices, upgrades, discovered,
      queue: [], cup: { type: null, contents: [] }, spawnIn: 2,
      stats: { served: 0, perfect: 0, earned: 0, tips: 0, walkouts: 0, wrong: 0, days: 0 },
      today: { served: 0, earned: 0, tips: 0, walkouts: 0, spent: 0, perfect: 0, bonus: 0, cogs: {}, types: {}, drinks: {}, newFaces: [], repStart: 1.5 },
      goal: null,
      hints: true,
      tutorialDone: false,
    };
  },

  save(silent) {
    const data = { ...this.s, queue: [] };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    if (!silent) this.toast('Game saved', 'good');
  },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY); if (!raw) return false;
      const base = this.fresh(), data = JSON.parse(raw);
      // merge so new keys added later don't break old saves
      for (const k of ['inv', 'prep', 'stations', 'prices', 'upgrades', 'discovered', 'stats', 'today']) data[k] = { ...base[k], ...(data[k] || {}) };
      this.s = { ...base, ...data, queue: [], spawnIn: 2 };
      return true;
    } catch (e) { return false; }
  },
  hasSave() { return !!localStorage.getItem(SAVE_KEY); },

  // ---------------- BOOT ----------------
  async boot() {
    this.fit(); addEventListener('resize', () => this.fit());
    if (window.visualViewport) visualViewport.addEventListener('resize', () => this.fit());
    // phones: the café only fits sideways, so hold the game while the phone is upright
    const upright = matchMedia('(orientation: portrait) and (pointer: coarse)');
    const onTurn = () => {
      setTimeout(() => this.fit(), 120);
      if (!this.s || !this.loopStarted) return;
      if (upright.matches && !this.paused) { this.autoPaused = true; this.setPaused(true); }
      else if (!upright.matches && this.autoPaused) { this.autoPaused = false; this.setPaused(false); }
    };
    upright.addEventListener ? upright.addEventListener('change', onTurn) : upright.addListener(onTurn);
    document.documentElement.classList.toggle('touch', matchMedia('(pointer: coarse)').matches);
    await Promise.all([Art.preload(p => $('#loading-bar').style.width = (p * 100) + '%'), Sound.preload()]);
    this.applyStaticArt();
    Holiday.init();
    const holBtn = () => $('#btn-holiday-title').textContent = 'Noël: ' + { auto: 'Auto', on: 'On', off: 'Off' }[Holiday.pref()];
    holBtn();
    $('#btn-holiday-title').onclick = () => { Sound.unlock(); Sound.play('click'); Holiday.cycle(); this.onHoliday(); };
    this.onHoliday = () => { holBtn(); if (this.s && this.loopStarted) { this.renderAll(); } };
    $('#loading').classList.add('hidden');
    $('#title-buttons').classList.remove('hidden');
    $('#btn-continue').classList.toggle('hidden', !this.hasSave());
    try { const d = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}'); $('#continue-sub').textContent = d.day ? `Day ${d.day} · ${fmt(d.money || 0)} in the till` : ''; } catch (e) {}
    $('#btn-continue').onclick = () => this.enterShop(() => this.load());
    $('#btn-new').onclick = () => { if (this.hasSave() && !confirm('Start over? Your saved shop will be replaced.')) return; this.enterShop(() => { this.s = this.fresh(); }); };
    $('#btn-howto').onclick = () => { Sound.unlock(); Sound.play('click'); this.openJournal(0); };
    this.bind();
    this.renderSoundBtn();
    // browsers start audio only after the first click / key press: the cafe music begins on the title screen then
    const wake = () => Sound.unlock();
    addEventListener('pointerdown', wake, { once: true }); addEventListener('keydown', wake, { once: true });
  },

  // Scale the fixed 1600×900 stage to fit the window (letterboxed, always centred).
  fit() {
    const vv = window.visualViewport, w = vv ? vv.width : innerWidth, h = vv ? vv.height : innerHeight;
    const sc = Math.min(w / 1600, h / 900);
    $('#stage').style.transform = `translate(-50%, -50%) scale(${sc})`;
  },
  // on a phone, starting the game goes fullscreen and asks to stay sideways (where the browser allows it)
  goLandscape() {
    if (!matchMedia('(pointer: coarse)').matches) return;
    const el = document.documentElement, req = el.requestFullscreen || el.webkitRequestFullscreen;
    const lock = () => { try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
    if (req && !document.fullscreenElement) { try { const p = req.call(el, { navigationUI: 'hide' }); p && p.then ? p.then(lock, () => {}) : lock(); } catch (e) {} }
    else lock();
  },
  toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => this.toast('Fullscreen is not available here.', 'bad'));
  },

  titleDecor() {
    $('#motes').innerHTML = Array.from({ length: 22 }, () =>
      `<i style="left:${rand(0, 100)}%;top:${rand(10, 100)}%;animation-duration:${rand(8, 15)}s;animation-delay:${-rand(0, 15)}s;transform:scale(${rand(.5, 1.2)})"></i>`).join('');
    // olive leaves letting go of the little tree by the door, now and then
    $('#leaves').innerHTML = Array.from({ length: 7 }, () =>
      `<i class="leaf" style="left:${rand(1530, 1760)}px;top:${rand(640, 820)}px;--dx:${rand(-260, 120)}px;animation-duration:${rand(7, 12)}s;animation-delay:${-rand(0, 14)}s"></i>`).join('');
  },

  // Title → game: the menu board is carried off, the door sign flips to OPEN, the camera pushes in through
  // the door glass into warm light, and the café interior settles in from the door to behind the counter.
  async enterShop(prepare) {
    if (this.entering) return; this.entering = true;
    Sound.unlock(); Sound.play('click');
    this.goLandscape();
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const t = $('#title-screen'), cam = $('#street-cam'), flash = $('#flash');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.classList.add('leaving');
    if (!calm) {
      await wait(420);
      $('#door-sign').classList.add('open'); Sound.play('page', .9, .8);
      await wait(950);
      Sound.play('bell');
      cam.classList.add('zoom');
      await wait(1250);
    }
    flash.classList.remove('off'); flash.classList.add('on');
    await wait(calm ? 400 : 650);
    // inside now
    // build the café while the light covers the screen, and let it paint once, so the pull-back never stutters
    prepare();
    const st = $('#stage');
    st.classList.add('arriving');
    this.start();
    const frame = () => new Promise(r => requestAnimationFrame(() => r()));
    await frame(); await frame(); await wait(140);
    st.classList.add('arrive'); st.classList.remove('arriving');
    flash.classList.remove('on'); flash.classList.add('off');
    cam.classList.remove('zoom'); $('#door-sign').classList.remove('open'); t.classList.remove('leaving');
    setTimeout(() => { st.classList.remove('arrive'); this.entering = false; }, 2600);
  },

  applyStaticArt() {
    if (Art.has('bg/shop')) { const b = $('#scene-bg'); b.classList.add('has-art'); b.style.backgroundImage = `url("${Art.src('bg/shop')}")`; }
    if (Art.has('bg/counter_front')) $('#counter-front').style.backgroundImage = `url("${Art.src('bg/counter_front')}")`;
    this.titleDecor();
    $$('[data-art]').forEach(el => {
      const k = el.dataset.art;
      el.innerHTML = Art.has(k) ? `<img class="art" src="${Art.src(k)}" alt="">` : `<span class="ph-badge">${el.dataset.emoji}</span>`;
    });
  },

  start() {
    Sound.unlock();
    $('#title-screen').classList.add('hidden');
    Sound.setPlace('cafe');
    this.jobs = {};
    if (!this.s.goal || this.s.goal.day !== this.s.day) this.s.goal = this.newGoal();
    this.renderAll();
    this.last = performance.now();
    if (!this.loopStarted) { this.loopStarted = true; requestAnimationFrame(t => this.loop(t)); }
    if (matchMedia('(orientation: portrait) and (pointer: coarse)').matches && !this.paused) { this.autoPaused = true; this.setPaused(true); }
    setInterval(() => this.save(true), 60000);
    if (this.s.stats.served === 0 && !this.s.tutorialDone) setTimeout(() => this.startTutorial(), this.entering ? 2700 : 300);
    else if (this.s.stats.served === 0) setTimeout(() => this.toast('Bienvenue! Customers are on their way ☕', 'good'), this.entering ? 2300 : 0);
  },

  bind() {
    $('#btn-shop').onclick = () => { Sound.play('click'); this.openShop('inventory'); };
    $('#btn-recipes').onclick = () => { Sound.play('click'); this.openRecipes(); };
    $('#btn-sound').onclick = () => {
      Sound.cycleMode(); this.renderSoundBtn(); Sound.play('click');
      this.toast({ all: 'Music & sound on ♪', sfx: 'Music off, sound effects on', off: 'All sound muted' }[Sound.mode]);
    };
    $('#btn-pause').onclick = () => this.setPaused(!this.paused);
    $('#btn-full').onclick = $('#btn-full-title').onclick = () => this.toggleFullscreen();
    $('#modal-close').onclick = () => this.closeModal();
    $('#btn-trash').onclick = () => this.trashCup();
    $('#btn-serve').onclick = () => this.serve();
    $('#j-close').onclick = () => this.closeJournal();
    $('#j-prev').onclick = () => this.turnPage(-1);
    $('#j-next').onclick = () => this.turnPage(1);
    $('#journal').onclick = e => { if (e.target.id === 'journal') this.closeJournal(); };
    addEventListener('pointerdown', () => this.touch(), true);
    addEventListener('keydown', e => {
      this.touch();
      if (!$('#notice').classList.contains('hidden')) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#notice-btn').click(); } return; }
      const inJournal = !$('#journal').classList.contains('hidden');
      const inEod = !$('#eod').classList.contains('hidden');
      if (inEod) { if (e.key === 'Enter') { e.preventDefault(); this.nextDay(); } return; }
      if (this.tut && (e.key === 'Enter' || e.key === 'ArrowRight') && !$('#tut-next').classList.contains('hidden')) { e.preventDefault(); return this.tutNext(); }
      if (this.tut && e.key === 'ArrowLeft' && !$('#tut-back').classList.contains('hidden')) { e.preventDefault(); return this.tutBack(); }
      const playing = this.s && $('#modal').classList.contains('hidden') && !inJournal && $('#title-screen').classList.contains('hidden');
      if (e.key === 'f' || e.key === 'F') return this.toggleFullscreen();
      if (e.key === 'm' || e.key === 'M') return $('#btn-sound').click();
      if (inJournal) {
        if (e.key === 'Escape') this.closeJournal();
        if (e.key === 'ArrowRight') this.turnPage(1);
        if (e.key === 'ArrowLeft') this.turnPage(-1);
        return;
      }
      if (e.key === 'Escape' && !$('#modal').classList.contains('hidden') && !this.modalLocked) this.closeModal();
      if (!playing) return;
      if (e.key === ' ') { e.preventDefault(); this.serve(); }
      if (e.key === 'x' || e.key === 'X') this.trashCup();
      if (e.key === 'p' || e.key === 'P') this.setPaused(!this.paused);
    });
    addEventListener('visibilitychange', () => { if (document.hidden && this.s) this.save(true); });
  },

  renderSoundBtn() {
    const m = Sound.mode;
    $('#btn-sound').classList.toggle('off', m === 'off');
    $('#btn-sound').classList.toggle('sfx', m === 'sfx');
    $('#btn-sound .glyph').textContent = { all: '♫', sfx: '♪', off: '✕' }[m];
    $('#btn-sound em').textContent = { all: 'Sound', sfx: 'No music', off: 'Muted' }[m];
    $('#btn-sound').title = 'Sound: ' + { all: 'music + effects', sfx: 'effects only', off: 'muted' }[m] + ' (M)';
  },

  setPaused(p) {
    Sound.applyMusic(p);
    this.paused = p;
    $('#btn-pause .glyph').textContent = p ? '▶' : '❚❚';
    $('#btn-pause').classList.toggle('paused', p);
    $('#btn-pause em').textContent = p ? 'Play' : 'Pause';
    if (p && $('#modal').classList.contains('hidden')) this.toast('Paused');
  },

  // ---------------- LOOP ----------------
  loop(t) {
    const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t;
    const frozen = this.paused || !$('#notice').classList.contains('hidden') || !$('#modal').classList.contains('hidden') || !$('#title-screen').classList.contains('hidden') || !$('#journal').classList.contains('hidden');
    if (!frozen && this.s) this.tick(dt);
    if (this.tut) this.tutUpdate();
    requestAnimationFrame(tt => this.loop(tt));
  },

  tick(dt) {
    const s = this.s;
    // day clock
    if (s.open && this.tut) {
      // first-shift tutorial: the clock and the door wait for you
    } else if (s.open) {
      s.dayTime += dt;
      if (s.dayTime >= DAY_LENGTH) { s.open = false; this.toast('Closing time! Finish serving your queue.'); this.renderSign(); }
      s.spawnIn -= dt;
      if (s.spawnIn <= 0) { this.spawnCustomer(); s.spawnIn = this.spawnDelay(); }
      this.rescueIn = (this.rescueIn ?? 2) - dt;
      if (this.rescueIn <= 0) { this.rescueIn = 2; this.rescue(); }
    } else if (!s.queue.length && !this.summaryShown) {
      this.endDay();
    }
    // patience
    const patienceMul = s.upgrades.decor ? 0.8 : 1;
    s.queue.slice().forEach((c, i) => {
      if (c.leaving || this.tut) return;
      c.patience -= dt * (i === 0 ? 1 : (s.upgrades.bench ? 0.35 : 0.55)) * patienceMul;
      if (c.patience <= 0) this.walkout(c);
    });
    // stations
    for (const k in this.jobs) {
      const j = this.jobs[k];
      if (!j.queue) continue;
      j.t += dt;
      if (j.t >= j.total) {
        j.t = 0; j.queue--;
        s.prep[STATIONS[k].output]++;
        Sound.play('ding', .7);
        this.renderStations();
        this.renderTray(STATIONS[k].output);
        this.renderTicket();
      }
    }
    this.updateLive();
  },

  spawnDelay() {
    const s = this.s;
    let d = rand(9, 15) * (1 - 0.07 * (s.rep - 1));
    if (s.upgrades.sign) d *= 0.8;
    return Math.max(4, d);
  },
  queueCap() { return QUEUE_X.length; },

  // ---------------- CUSTOMERS ----------------
  availableDrinks() {
    return Object.keys(DRINKS).filter(k => inSeason(DRINKS[k]) && DRINKS[k].contents.every(c => !NEEDS[c] || this.s.stations[NEEDS[c]].unlocked));
  },

  spawnCustomer() {
    const s = this.s;
    if (s.queue.filter(c => !c.leaving).length >= this.queueCap()) return;
    let type = null;
    for (const [k, c] of Object.entries(CUSTOMERS)) if (c.special && s.rep >= c.minRep && Math.random() < c.chance) { type = k; break; }
    if (!type) type = pick(Object.keys(CUSTOMERS).filter(k => !CUSTOMERS[k].special));
    const ct = CUSTOMERS[type];
    const avail = this.availableDrinks();
    const favs = ct.favs.filter(f => avail.includes(f));
    const specials = avail.filter(k => DRINKS[k].holiday);
    const order = specials.length && Math.random() < 0.35 ? pick(specials) : favs.length && Math.random() < 0.75 ? pick(favs) : pick(avail);
    const max = ct.patience * (s.upgrades.decor ? 1.25 : 1);
    const c = { id: this.nextId++, type, variant: pick(ct.variants || ['m']), order, quoted: s.prices[order], patience: max, max, mood: 'neutral', line: Holiday.line(type) || Holiday.evening(lineFor(type, 'greet')) };

    if (!s.discovered[type]) { s.discovered[type] = true; (s.today.newFaces || (s.today.newFaces = [])).push(type); if (ct.special) this.toast(`${aN(ct.name).replace(/^a/, 'A')} just walked in! ✨`, 'good'); }
    Sound.play('bell');
    s.queue.push(c);
    this.renderCustomers(c.id);
    this.renderCup(); this.renderTray(); this.renderStations();

    // price check: a bit above the fair price → they grumble but pay; above what they'll stand → they leave
    const tier = this.priceTier(c, s.prices[order]);
    if (tier === 'refuse') setTimeout(() => { if (s.queue.includes(c) && !c.leaving) this.refusePrice(c); }, 900);
    else if (tier === 'grumble') this.grumble(c);
  },

  walkout(c) {
    c.mood = 'angry'; c.say = pick(["J'en ai assez! I can't wait any longer.", 'Tant pis. Au revoir.', "Forget it, I'll find another café."]);
    this.s.stats.walkouts++; this.s.today.walkouts++; this.checkGoal(); this.idleWalkout();
    this.changeRep(c.type === 'critic' ? -0.6 : -0.25);
    Sound.play('fail');
    this.fxIcon(c, 'fx/anger', '💢');
    this.leave(c, 1500);
  },

  leave(c, delay = 1400) {
    c.leaving = true;
    this.renderCustomers();
    setTimeout(() => {
      const el = $(`#cust-${c.id}`);
      c.gone = true;
      if (el) { el.classList.add('leave'); el.style.left = '-200px'; }
      const hud = $(`#chud-${c.id}`); if (hud) hud.remove();
      setTimeout(() => { this.s.queue = this.s.queue.filter(q => q !== c); this.renderCustomers(); this.renderCup(); this.renderTray(); this.renderStations(); }, 900);
    }, delay);
  },

  front() { return this.s.queue.find(c => !c.leaving) || null; },

  renderCustomers(newId) {
    const layer = $('#customer-layer'), hudL = $('#customer-hud');
    const live = this.s.queue;
    // remove stale
    $$('.customer').forEach(el => { if (!live.some(c => `cust-${c.id}` === el.id)) el.remove(); });
    $$('.cust-hud').forEach(el => { if (!live.some(c => `chud-${c.id}` === el.id)) el.remove(); });
    live.forEach((c, idx) => {
      c.slot = idx;
      const x = QUEUE_X[Math.min(idx, QUEUE_X.length - 1)];
      let el = $(`#cust-${c.id}`);
      if (!el) {
        el = document.createElement('div'); el.id = `cust-${c.id}`; el.className = 'customer bob';
        if (c.id === newId) el.classList.add('enter');
        layer.appendChild(el);
      }
      if (el.dataset.mood !== c.mood) { el.innerHTML = Art.customer(c.type, c.mood, c.variant); el.dataset.mood = c.mood; }
      if (!c.leaving) el.style.left = x + 'px';
      el.classList.toggle('waiting', idx > 0 && !c.leaving);
      el.style.zIndex = 10 - idx;

      if (c.gone) return;
      let hud = $(`#chud-${c.id}`);
      if (!hud) { hud = document.createElement('div'); hud.id = `chud-${c.id}`; hud.className = 'cust-hud'; hudL.appendChild(hud); }
      const isFront = idx === 0;
      hud.classList.toggle('small', !isFront);
      hud.style.left = (isFront ? x + 175 : x) + 'px';
      hud.style.top = (isFront ? 104 : 124) + 'px';
      let bubble = '';
      if (c.say) bubble = `<div class="bubble ${c.mood === 'angry' ? 'angry' : c.mood === 'happy' ? 'happy' : ''}">${c.say}</div>`;
      else if (isFront) bubble = `<div class="bubble order"><div class="bubble-drink">${Art.drink(c.order)}</div><div><span class="b-line">${c.line || ''}</span><b class="b-order">${DRINKS[c.order].name}, s'il vous plaît!</b></div></div>`;
      const bar = c.leaving ? '' : `<div class="patience"><div></div></div>`;
      const key = bubble + bar;
      if (hud.dataset.key !== key) { hud.innerHTML = key; hud.dataset.key = key; }
    });
    this.renderTicket();
    this.updateLive();
  },

  // ---------------- STATIONS ----------------
  runStation(k) {
    const st = STATIONS[k], ss = this.s.stations[k];
    Sound.play('click');
    if (!ss.unlocked) return this.unlockStation(k);
    if (st.passive) return this.toast(st.desc);
    const j = this.jobs[k] || (this.jobs[k] = { t: 0, total: 0, queue: 0 });
    if (j.queue >= 3) return this.nope(k, 'That station is busy (max 3 queued).');
    for (const [ing, amt] of Object.entries(st.inputs)) {
      const have = PREP[ing] ? this.s.prep[ing] : this.s.inv[ing];
      if (have < amt) return this.nope(k, `Need ${PREP[ing] ? amt + '× ' : amt + (INGREDIENTS[ing]?.unit || '') + ' '}${nameOf(ing)}.`);
    }
    for (const [ing, amt] of Object.entries(st.inputs)) { if (PREP[ing]) this.s.prep[ing] -= amt; else this.useStock(ing, amt); }
    if (!j.queue) j.t = 0;
    j.total = stationTime(k, ss.level);
    j.queue++;
    Sound.play({ grinder: 'grind', espresso: 'espresso', steamer: 'steam', frother: 'steam', kettle: 'pour', drip: 'pour', icemaker: 'ice' }[k]);
    this.renderStations(); this.renderTray(); this.renderTicket();
  },

  nope(k, msg) {
    const el = $(`.rig[data-k="${k}"]`);
    if (el) { el.classList.remove('cant'); void el.offsetWidth; el.classList.add('cant'); }
    Sound.play('fail'); this.toast(msg, 'bad');
  },

  unlockStation(k) {
    const st = STATIONS[k], ss = this.s.stations[k];
    if (this.s.money < st.unlockCost) return this.nope(k, `Unlocking ${st.name} costs ${fmt(st.unlockCost)}.`);
    this.spend(st.unlockCost);
    ss.unlocked = true; ss.level = 1;
    Sound.play('cash'); this.toast(`${st.name} unlocked! New drinks on the menu.`, 'good');
    this.renderAll();
  },

  upgradeStation(k) {
    const ss = this.s.stations[k], cost = upgradeCost(ss.level);
    if (ss.level >= MAX_STATION_LEVEL) return;
    if (this.s.money < cost) return this.toast('Not enough money.', 'bad');
    this.spend(cost); ss.level++;
    Sound.play('cash'); this.toast(`${STATIONS[k].name} upgraded to level ${ss.level}!`, 'good');
    this.renderAll();
  },

  renderStations() {
    const need = this.neededStations();
    $('#rigs').innerHTML = Object.entries(STATIONS).map(([k, st]) => {
      const ss = this.s.stations[k], j = this.jobs[k];
      const busy = j && j.queue > 0;
      let status, extra = '';
      const short = { espresso: 'Espresso', steamer: 'Steamer', frother: 'Frother', pump: 'Syrups', drip: 'Drip', icemaker: 'Ice' }[k] || st.name;
      const p = RIG_POS[k];
      if (!ss.unlocked) { status = `<div class="st-status">${st.passive ? 'Adds syrups' : 'Makes ' + nameOf(st.output).toLowerCase()}</div>`;
        extra = `<button class="tag-paper st-unlock" title="Unlock ${st.name}">${Art.ui('lock', '🔒')} ${fmt(st.unlockCost)}</button>`; }
      else if (st.passive) status = `<div class="st-status ok">Syrups ready</div>`;
      else if (busy) status = `<div class="st-status busy">Making…${j.queue > 1 ? ` (${j.queue})` : ''}</div>`;
      else {
        const missing = Object.entries(st.inputs).find(([i, a]) => (PREP[i] ? this.s.prep[i] : this.s.inv[i]) < a);
        status = missing ? `<div class="st-status warn">Needs ${nameOf(missing[0]).toLowerCase()}</div>`
                         : `<div class="st-status">→ ${nameOf(st.output).toLowerCase()}</div>`;
      }
      if (ss.unlocked && !busy && !status.includes('warn')) status = '';   // the counter stays tidy: only news is shown
      const badge = k === 'grinder' && this.s.prep.ground ? `<span class="st-badge tag-paper" title="Ground coffee ready">${this.s.prep.ground} ground</span>` : '';
      return `<div class="rig ${ss.unlocked ? '' : 'locked'} ${busy ? 'busy' : ''} ${need.has(k) && !busy ? 'needed' : ''}" data-k="${k}"
          style="left:${p.x}px;top:${p.y}px;--h:${p.h}px;--py:${p.py - p.y}px;z-index:${p.y}" title="${ss.unlocked ? (st.passive ? st.desc : st.name) : `${st.name}: locked. Click to buy for ${fmt(st.unlockCost)}`}">
        <div class="st-art">${Art.equipment(k)}${busy && ['espresso', 'steamer', 'kettle', 'drip', 'frother'].includes(k) ? this.steamHTML() : ''}
          ${ss.unlocked && !st.passive ? `<span class="st-lvl" title="Level ${ss.level}">${ss.level}</span>` : ''}${badge}${extra}</div>
        <div class="plate"><b class="st-name">${short}</b>${st.passive ? '' : `<div class="st-bar"><div id="bar-${k}"></div></div>`}</div>
        ${status}
      </div>`;
    }).join('');
    $$('.rig').forEach(el => el.onclick = () => this.runStation(el.dataset.k));
  },

  // Which stations / add-ons the current order still needs (for the guidance glow).
  missingForOrder() {
    const c = this.front(); if (!c) return [];
    const have = [...this.s.cup.contents];
    return DRINKS[c.order].contents.filter(k => { const i = have.indexOf(k); if (i >= 0) { have.splice(i, 1); return false; } return true; });
  },
  neededStations() {
    const out = new Set(); if (!this.s.hints) return out;
    const prep = { ...this.s.prep };
    for (const k of this.missingForOrder()) {
      if (prep[k] > 0) { prep[k]--; continue; }          // already made, just needs adding
      const st = NEEDS[k]; if (!st || STATIONS[st].passive) continue;
      const j = this.jobs[st]; if (j && j.queue) continue; // already brewing
      const inputs = STATIONS[st].inputs;
      if (inputs.ground && !prep.ground && !(this.jobs.grinder && this.jobs.grinder.queue)) out.add('grinder');
      out.add(st);
    }
    return out;
  },

  steamHTML() {
    return Art.has('fx/steam') ? `<div class="steam img" style="--steam-img:url('${Art.src('fx/steam')}')"><i></i><i></i><i></i></div>` : `<div class="steam"><i></i><i></i><i></i></div>`;
  },

  // ---------------- ADD-TO-CUP GRID / CUP ----------------
  renderTray(flashKey) {
    const missing = this.s.hints ? this.missingForOrder() : [];
    // shelf order: cups, then what the stations make, then the condiments
    const cup = this.s.cup, want = this.front() ? DRINKS[this.front().order].cup : null;
    const cupHTML = ['cup', 'icedcup'].map(t => {
      const n = this.s.inv[t];
      return `<div class="chip cupchip ${cup.type === t ? 'active' : ''} ${n || cup.type === t ? '' : 'empty'} ${!cup.type && want === t && this.s.hints ? 'needed' : ''}" data-cup="${t}" title="${INGREDIENTS[t].name} — ${n} left">
        <span class="c-count tag-paper">${n}</span><div class="c-art">${Art.ingredient(t)}</div><div class="c-name">${t === 'cup' ? 'Mug' : 'Iced cup'}</div></div>`;
    }).join('');
    const SHORT = { shot: 'Espresso', hotwater: 'Hot water', brewed: 'Drip', steamed: 'Steamed', foam: 'Foam', ice: 'Ice' };
    const prepKeys = ['shot', 'hotwater', 'steamed', 'foam', 'brewed', 'ice'];   // ground coffee is shown on the grinder
    const prepHTML = prepKeys.map(k => {
      const n = this.s.prep[k];
      return `<div class="chip ${n ? '' : 'empty'} ${flashKey === k ? 'flash' : ''} ${n && missing.includes(k) ? 'needed' : ''}" data-prep="${k}" title="${PREP[k].name}">
        <span class="c-count tag-paper">${n}</span><div class="c-art">${Art.prep(k)}</div><div class="c-name">${SHORT[k]}</div></div>`;
    }).join('');
    // a seasonal syrup stays on the rail while someone in the queue still wants it
    const addons = Object.entries(ADDONS).filter(([k, a]) => inSeason(a) || this.s.queue.some(c => DRINKS[c.order].contents.includes(k)));
    $('#addgrid').style.gridTemplateColumns = `repeat(${2 + prepKeys.length + addons.length}, 1fr)`;
    $('#addgrid').classList.toggle('wide', 2 + prepKeys.length + addons.length > 12);
    const addHTML = addons.map(([k, a]) => {
      const locked = a.requires && !this.s.stations[a.requires].unlocked;
      const [ing, amt] = Object.entries(a.uses)[0];
      const left = Math.floor(this.s.inv[ing] / amt);
      return `<div class="chip addon ${locked ? 'locked' : left ? '' : 'empty'} ${!locked && left && missing.includes(k) ? 'needed' : ''}" data-addon="${k}" title="${locked ? 'Unlock Syrup Pumps to use' : `${a.name} — ${left} servings left`}">
        ${locked ? `<span class="c-lock">${Art.ui('lock', '🔒')}</span>` : `<span class="c-count tag-paper">${left}</span>`}
        <div class="c-art">${Art.addon(k)}</div><div class="c-name">${a.name}</div></div>`;
    }).join('');
    // 12 slots, two shelves of six: [mug, iced, shot, hot water, steamed, foam] / [drip, ice, cold milk, vanilla, caramel, chocolate]
    $('#addgrid').innerHTML = cupHTML + prepHTML + addHTML;
    $$('#addgrid [data-cup]').forEach(el => el.onclick = () => this.pickCup(el.dataset.cup));
    $$('#addgrid [data-prep]').forEach(el => el.onclick = () => this.addToCup(el.dataset.prep));
    $$('#addgrid [data-addon]').forEach(el => el.onclick = () => this.addAddon(el.dataset.addon));
  },

  pickCup(type) {
    const cup = this.s.cup;
    if (cup.type) {
      if (cup.contents.length) return this.toast('Toss or serve the current cup first.', 'bad');
      if (cup.type === type) return;
      this.useStock(cup.type, -1);   // swap empty cup back
    }
    if (this.s.inv[type] <= 0) return this.toast(`Out of ${INGREDIENTS[type].name}! Restock in Shop Details.`, 'bad');
    this.useStock(type, 1); cup.type = type; cup.contents = [];
    Sound.play('click');
    this.renderCup(); this.renderTray();
  },

  addToCup(k) {
    const cup = this.s.cup;
    if (!cup.type) {
      // auto-pick a sensible cup to save a click
      const want = this.front() ? DRINKS[this.front().order].cup : 'cup';
      this.pickCup(this.s.inv[want] > 0 ? want : (want === 'cup' ? 'icedcup' : 'cup'));
      if (!cup.type) return;
    }
    if (cup.contents.length >= 4) return this.toast('The cup is full!', 'bad');
    if (this.s.prep[k] <= 0) return this.toast(`No ${PREP[k].name} ready — make some at a station.`, 'bad');
    this.s.prep[k]--; cup.contents.push(k);
    Sound.play(k === 'ice' ? 'ice' : 'pour');
    this.renderCup(); this.renderTray(); this.renderStations();
  },

  addAddon(k) {
    const a = ADDONS[k];
    if (a.requires && !this.s.stations[a.requires].unlocked) return this.toast('Unlock Syrup Pumps (Stations) to use syrups.', 'bad');
    const [ing, amt] = Object.entries(a.uses)[0];
    if (this.s.inv[ing] < amt) return this.toast(`Out of ${INGREDIENTS[ing].name}!`, 'bad');
    const cup = this.s.cup;
    if (!cup.type) { const want = this.front() ? DRINKS[this.front().order].cup : 'cup'; this.pickCup(this.s.inv[want] > 0 ? want : 'cup'); if (!cup.type) return; }
    if (cup.contents.length >= 4) return this.toast('The cup is full!', 'bad');
    this.useStock(ing, amt); cup.contents.push(k);
    Sound.play('pour');
    this.renderCup(); this.renderTray(); this.renderStations();
  },

  trashCup() {
    const cup = this.s.cup;
    if (!cup.type) return;
    if (!cup.contents.length) { this.s.inv[cup.type]++; }
    cup.type = null; cup.contents = [];
    Sound.play('pour');
    this.renderCup(); this.renderTray(); this.renderStations();
  },

  matchDrink() {
    const cup = this.s.cup; if (!cup.type || !cup.contents.length) return null;
    const mine = [...cup.contents].sort().join();
    return Object.keys(DRINKS).find(k => DRINKS[k].cup === cup.type && [...DRINKS[k].contents].sort().join() === mine) || null;
  },

  renderCup() {
    const cup = this.s.cup, wc = $('#work-cup');
    if (!cup.type) wc.classList.add('hidden');
    else {
      wc.classList.remove('hidden');
      const m = this.matchDrink();
      const hot = cup.type === 'cup' && cup.contents.some(c => HOT.includes(c));
      wc.innerHTML = (m ? Art.drink(m) : Art.cupSVG(cup.type, cup.contents)) + (hot ? this.steamHTML() : '');
    }
    this.renderTicket();
  },

  // ---------------- SERVING ----------------
  serve() {
    const c = this.front(), cup = this.s.cup;
    if (!cup.type || !cup.contents.length) return this.toast('Make a drink first!', 'bad');
    if (!c) return this.toast('No one is waiting right now.', 'bad');
    const made = this.matchDrink();
    const ct = CUSTOMERS[c.type];
    const bell = $('#btn-serve'); bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring');
    cup.type = null; cup.contents = [];
    if (made === c.order && this.priceHiked(c) && this.repriced(c) === 'left') {
      // they refused the new price and walked off (the drink is wasted)
    } else if (made !== c.order) {
      c.mood = 'angry'; c.say = lineFor(c.type, 'wrong');
      this.s.stats.wrong++;
      this.changeRep(c.type === 'critic' ? -1 : -0.35);
      Sound.play('serve', .7); setTimeout(() => Sound.play('fail'), 250); this.fxIcon(c, 'fx/anger', '💢');
      this.leave(c, 1600);
    } else {
      const price = Math.min(this.s.prices[c.order], c.quoted ?? Infinity);   // a price cut is passed on, a hike isn't
      const frac = c.patience / c.max;
      const perfect = frac > 0.5;
      let tip = 0;
      const tipChance = 0.3 + (this.s.upgrades.tipjar ? 0.15 : 0) + (perfect ? 0.25 : 0) - (c.grumbled ? 0.25 : 0);
      if (Math.random() < tipChance) tip = +(price * rand(...ct.tips)).toFixed(2);
      this.earn(price, tip);
      this.s.stats.served++; this.s.today.served++;
      if (perfect) { this.s.stats.perfect++; this.s.today.perfect = (this.s.today.perfect || 0) + 1; }
      const ty = this.s.today.types || (this.s.today.types = {}); ty[c.type] = (ty[c.type] || 0) + 1;
      const dk = this.s.today.drinks || (this.s.today.drinks = {}); dk[c.order] = (dk[c.order] || 0) + 1;
      setTimeout(() => this.checkGoal(), 900);
      this.changeRep(c.type === 'critic' ? (perfect ? 0.6 : 0.2) : (perfect ? 0.12 : 0.06));
      c.mood = 'happy';
      c.say = perfect ? lineFor(c.type, 'happy') : pick(['Merci. Took a while, but merci.', 'Enfin! Thanks.', 'Merci, à la prochaine.']);
      Sound.play('serve'); setTimeout(() => Sound.play('cash'), 220); setTimeout(() => Sound.play('happy', .8), 480);
      if (tip) setTimeout(() => Sound.play('cash', .6, 1.3), 700);
      this.floatMoney(c, `+${fmt(price)}`, '');
      this.ringRegister(price);
      if (tip) { setTimeout(() => this.floatMoney(c, `Tip +${fmt(tip)}`, 'tip'), 350); this.dropTip(tip); }
      this.fxIcon(c, perfect ? 'fx/sparkle' : 'fx/heart', perfect ? '✨' : '💛');
      this.leave(c, 1400);
    }
    this.renderCup(); this.renderTray(); this.renderStations(); this.renderHUD();
  },

  // ---------------- PRICE CHANGES WHILE SOMEONE IS WAITING ----------------
  priceHiked(c) { return c.quoted != null && this.s.prices[c.order] > c.quoted + 0.001; },
  // 'ok' at or under the fair price, 'grumble' above it but within what this kind of customer will pay, else 'refuse'
  priceTier(c, price) {
    const fair = DRINKS[c.order].price, ct = CUSTOMERS[c.type];
    if (price > fair * ct.sens + 0.001) return 'refuse';
    return price > fair + 0.001 ? 'grumble' : 'ok';
  },
  grumble(c) {
    c.grumbled = true; c.line = lineFor(c.type, 'grumble');
    c.patience *= 0.85;                                         // they're a little less forgiving now
    this.renderCustomers();
  },
  refusePrice(c, hike) {
    c.mood = 'angry';
    c.say = hike && Math.random() < 0.5
      ? pick([`Quoi?! It was ${fmt(c.quoted)} a minute ago!`, `Why the sudden hike? The board said ${fmt(c.quoted)}!`])
      : lineFor(c.type, 'refuse');
    this.s.stats.walkouts++; this.s.today.walkouts++; this.checkGoal(); this.idleWalkout();
    this.s.today.priceWalkouts = (this.s.today.priceWalkouts || 0) + 1;
    this.changeRep(c.type === 'critic' ? -0.5 : hike ? -0.2 : -0.1);
    Sound.play('fail'); this.fxIcon(c, 'fx/anger', '💢');
    this.leave(c, 2200);
  },
  // the price of a waiting customer's drink changed: grumble and accept, or refuse and leave
  repriced(c) {
    const now = this.s.prices[c.order];
    if (this.priceTier(c, now) === 'refuse') { this.refusePrice(c, true); return 'left'; }
    if (now > c.quoted + 0.001) { this.grumble(c); c.quoted = now; return 'grumbled'; }
    return 'ok';
  },
  // after the menu closes, anyone who saw their drink get pricier speaks up (and lower prices are welcome news)
  checkPriceChanges() {
    for (const c of this.s.queue) {
      if (c.leaving || c.quoted == null) continue;
      if (this.priceHiked(c)) this.repriced(c);
      else if (this.s.prices[c.order] < c.quoted - 0.001) {
        c.quoted = this.s.prices[c.order]; c.mood = 'happy'; c.say = pick(['Ooh, a discount? Nice!', 'Even cheaper now? Lovely.']);
        setTimeout(() => { if (!c.leaving) { c.say = null; c.mood = 'neutral'; this.renderCustomers(); } }, 2600);
      }
    }
    this.renderCustomers();
  },

  earn(price, tip) {
    const s = this.s;
    s.money += price + tip;
    s.stats.earned += price; s.stats.tips += tip;
    s.today.earned += price; s.today.tips += tip;
  },
  spend(n) { this.s.money -= n; this.s.today.spent += n; this.renderHUD(); },

  // ---------------- NO DEAD ENDS ----------------
  // rent is waived on a day with no sales, and never takes more than half of what's in the till
  rentDue() {
    if (!this.s.today.served) return 0;
    return Math.min(RENT, Math.max(0, Math.floor(this.s.money * 50) / 100));
  },
  // three walkouts in a row with no click or key in between: the player has stepped away, so stop the clock
  touch() { this.idleWalks = 0; },
  idleWalkout() {
    if (this.tut) return;
    this.idleWalks = (this.idleWalks || 0) + 1;
    if (this.idleWalks < 3 || !$('#notice').classList.contains('hidden')) return;
    this.save(true);
    this.notice('Café paused', `<p>Are you still there? Three customers left without being served, so the clock has stopped.</p><p>Nothing is charged while you're away.</p>`,
      "I'm back", () => { this.idleWalks = 0; });
  },
  notice(title, body, btn, then) {
    $('#notice-title').textContent = title; $('#notice-body').innerHTML = body; $('#notice-btn').textContent = btn;
    $('#notice-btn').onclick = () => { Sound.play('click'); $('#notice').classList.add('hidden'); Sound.applyMusic(this.paused); then && then(); };
    $('#notice').classList.remove('hidden'); Sound.applyMusic(true); Sound.play('page', .7);
  },
  // can the shop make at least an espresso with what's on the shelves and the counter?
  canBrew() {
    const i = this.s.inv, p = this.s.prep;
    return (i.cup >= 1 || i.icedcup >= 1) && (p.shot > 0 || ((p.ground > 0 || i.beans >= STATIONS.grinder.inputs.beans) && i.water >= STATIONS.espresso.inputs.water));
  },
  // bare shelves and not enough cash to buy even single servings: the bakery next door sends a starter crate (once a day)
  rescue() {
    const s = this.s; if (!s || this.tut || s.today.rescued || this.canBrew()) return false;
    const crate = { cup: 5, beans: 90, water: 1000 };
    const short = k => k === 'cup' ? (s.inv.cup < 1 && s.inv.icedcup < 1) : k === 'beans' ? (s.prep.shot <= 0 && s.prep.ground <= 0 && s.inv.beans < SINGLE.beans) : s.inv.water < STATIONS.espresso.inputs.water;
    const cost = Object.keys(crate).filter(short).reduce((a, k) => a + singlePrice(k), 0);
    if (s.money >= cost) return false;                           // they can still buy their way out
    for (const [k, n] of Object.entries(crate)) if (short(k)) s.inv[k] = Math.max(s.inv[k], n);
    if (s.money < 0) s.money = 0;
    s.today.rescued = true; s.stats.rescues = (s.stats.rescues || 0) + 1;
    this.renderAll(); this.save(true);
    this.notice('A crate from next door', `<p>Madame Laurent from the boulangerie saw your shelves were bare and left a starter crate on the step:</p>
      <p class="crate">5 cups · 90g of beans · a litre of water</p><p>Enough for a few espressos. Bonne chance!</p>`, 'Merci, madame!');
    return true;
  },
  // take stock off the shelf, and note what it cost (for the closing receipt)
  useStock(k, amt) {
    this.s.inv[k] -= amt;
    const i = INGREDIENTS[k], c = this.s.today.cogs || (this.s.today.cogs = {});
    c[k] = (c[k] || 0) + amt * i.cost / i.pack;
  },
  changeRep(d) { this.s.rep = Math.max(0.5, Math.min(5, this.s.rep + d)); this.renderHUD(); },

  // ---------------- FIRST-SHIFT TUTORIAL ----------------
  // A spotlight on one thing at a time and a short note. The action steps read the game state, so they move on by
  // themselves (and step back if you toss the cup); the reading steps wait for "Got it".
  startTutorial() {
    const s = this.s; if (!s || this.tut) return;
    s.hints = true;
    if (!s.queue.filter(c => !c.leaving).length) this.spawnCustomer();
    const c = this.front();
    if (c) {   // the first guest keeps it simple: an espresso
      c.order = 'espresso'; c.quoted = s.prices.espresso; c.patience = c.max; c.say = null; c.mood = 'neutral'; c.line = lineFor(c.type, 'greet');
    }
    this.tut = { i: 0 };
    $('#tut-next').onclick = () => { Sound.play('click'); this.tutNext(); };
    $('#tut-back').onclick = () => { Sound.play('click'); this.tutBack(); };
    $('#tut-skip').onclick = () => { Sound.play('click'); this.endTutorial(true); };
    this.renderCustomers(); this.renderAll();
    $('#tut').classList.remove('hidden');
    this.tutShow(true);
  },
  // The guided tour: look around (every part of the screen), make a first espresso by hand, then a few things worth knowing.
  // Reading steps wait for Next (or Back); action steps move on by themselves when done() passes.
  tutSteps() {
    const s = this.s, j = this.jobs, cup = s.cup;
    const ground = s.prep.ground > 0 || (j.grinder && j.grinder.queue > 0);
    const shot = s.prep.shot > 0 || (j.espresso && j.espresso.queue > 0);
    const grinding = j.grinder && j.grinder.queue > 0;
    const pulling = j.espresso && j.espresso.queue > 0;
    const dirty = cup.type && (cup.type !== 'cup' || cup.contents.some(x => x !== 'shot'));
    const front = () => { const c = this.front(); return c && $(`#chud-${c.id}`); };
    const goal = s.goal ? this.goalText(s.goal) : '';
    const LOOK = 'Look around', MAKE = 'Your first drink', KNOW = 'Good to know';
    return [
      // ---- look around ----
      { read: true, phase: LOOK, title: 'Bienvenue à The Grand Pour!',
        text: "This is your café. Before your first customer is served, let's look around. Read each note, then tap Next. Nothing moves until we're done, and you can skip at any time." },
      { read: true, phase: LOOK, target: () => $('#hud-money').parentElement, title: 'Your till',
        text: 'This is your money. Every drink you sell adds to it, and you spend it on stock, new machines and upgrades. A little rent, up to $15, is paid at the end of each day.' },
      { read: true, phase: LOOK, target: '#hud-rep', title: 'Your stars',
        text: 'Your reputation. Quick, correct drinks earn stars; wrong drinks and people walking out lose them. More stars bring more customers, and special guests like the food critic.' },
      { read: true, phase: LOOK, target: () => $('#hud-served').parentElement, title: 'Drinks served',
        text: "How many drinks you've served today. It starts again from zero each morning." },
      { read: true, phase: LOOK, target: '.hud-right .clock', title: 'The clock',
        text: "Which day it is and how long the café stays open. A day lasts two and a half minutes. When time runs out, nobody new comes in and you finish serving whoever's in line." },
      { read: true, phase: LOOK, target: '#goal-board', title: "Today's goal",
        text: `Each morning the chalkboard sets a goal. Meet it before closing for a cash bonus.${goal ? ` Today: ${goal.charAt(0).toLowerCase() + goal.slice(1)}.` : ''}` },
      { read: true, phase: LOOK, target: '#open-sign', title: 'The door sign',
        text: 'OPEN means customers can come in. At closing time it flips to CLOSED.' },
      { read: true, phase: LOOK, target: front, title: 'Your first customer',
        text: "Customers say what they'd like in a speech bubble. The bar underneath is their patience: when it runs out, they leave. It's paused while you learn." },
      { read: true, phase: LOOK, target: '#rigs .st-art', title: 'The machines',
        text: 'Each machine on the counter makes one part of a drink: the grinder grinds beans, the espresso machine pulls shots, the kettle heats water. Machines with a price tag are locked: tap one to buy it when you can afford it.' },
      { read: true, phase: LOOK, target: '#addgrid', title: 'The shelf',
        text: 'Cups on the left, then everything your machines have made, then cold milk and syrups. The number above each is how many you have. Tap something here to put it in the cup.' },
      { read: true, phase: LOOK, target: '#order-card', title: 'The order ticket',
        text: 'The ticket lists what goes into the drink and ticks each part off as you add it. This customer wants an espresso: a mug and one espresso shot.' },
      { read: true, phase: LOOK, target: '.serve-side', title: 'Serve and Toss',
        text: 'Ring Serve to hand the drink over (Space on a keyboard). Made a mistake? Toss throws the cup away (X). A wrong drink upsets the customer, so toss it instead.' },
      { read: true, phase: LOOK, target: ['#btn-shop', '#btn-recipes'], title: 'Shop and Recipes',
        text: 'Shop is where you restock, set your prices and buy machines and upgrades. The Recipe Book lists every drink and what goes in it.' },
      { read: true, phase: LOOK, target: ['#btn-sound', '#btn-pause', '#btn-full'], title: 'Sound, Pause, Full screen',
        text: 'Sound switches between music, effects only and silence (M). Pause stops the clock (P). Full fills the whole screen (F).' },
      // ---- the first drink, by hand ----
      { read: true, phase: MAKE, target: front, title: "Now it's your turn",
        text: "Let's make that espresso together. I'll point at each thing to tap, and the next step appears by itself once you've done it." },
      { phase: MAKE, target: dirty ? '#btn-trash' : '[data-cup="cup"]', title: dirty ? 'Start with a clean mug' : 'Grab a mug',
        text: dirty ? "That cup isn't right for an espresso. Tap Toss to throw it away, then take a mug." : 'Tap the mug on the shelf. It goes onto the counter, ready to fill.',
        done: () => cup.type === 'cup' && !dirty },
      { phase: MAKE, target: '.rig[data-k="grinder"]', title: 'Grind the beans',
        text: 'Tap the grinder. It turns coffee beans into ground coffee in a few seconds.', done: () => ground || shot || cup.contents.includes('shot') },
      { phase: MAKE, target: '.rig[data-k="espresso"]', title: grinding ? 'Grinding…' : 'Pull a shot',
        text: grinding ? 'Listen for the ding. Then tap the espresso machine: it uses the ground coffee to pull a shot.' : 'Tap the espresso machine to pull a shot.',
        done: () => shot || cup.contents.includes('shot') },
      { phase: MAKE, target: '[data-prep="shot"]', title: pulling && !s.prep.shot ? 'Pulling the shot…' : 'Pour it in',
        text: pulling && !s.prep.shot ? 'Finished parts wait on the shelf. When the shot appears here, tap it to pour it into the mug.' : 'Tap the espresso shot on the shelf to pour it into the mug. Watch the ticket tick it off.',
        done: () => cup.contents.includes('shot') },
      { phase: MAKE, target: '#btn-serve', title: 'Ring the bell', text: "That's an espresso! Tap Serve to hand it over.", done: () => s.today.served > 0 },
      // ---- good to know ----
      { read: true, phase: KNOW, target: () => $('#hud-money').parentElement, title: 'Parfait! You got paid',
        text: 'The price went into your till, sometimes with a tip on top. The quicker you serve, the more stars and the bigger the tips.' },
      { read: true, phase: KNOW, target: '#btn-shop', title: 'Prices',
        text: 'In Shop › Menu & Prices you choose what each drink costs. A little over the fair price and customers grumble but pay; too much and they walk out.' },
      { read: true, phase: KNOW, target: '.hud-right .clock', title: 'Closing time',
        text: "When the day ends you'll get a receipt: sales, tips, stock used and rent. From there you can restock, buy upgrades and open the next day." },
      { read: true, phase: KNOW, title: 'Follow the glow', last: true,
        text: 'From now on, whatever glows (a machine or something on the shelf) is what the current order still needs. You can replay this tour from Shop › Stats. Bonne chance!' },
    ];
  },
  tutNext() {
    const t = this.tut; if (!t) return;
    const steps = this.tutSteps();
    if (steps[t.i] && steps[t.i].last) return this.endTutorial(false);
    t.i++; this.tutShow(true);
  },
  tutBack() {
    const t = this.tut; if (!t) return;
    const steps = this.tutSteps();
    if (t.i > 0 && steps[t.i - 1].read) { t.i--; this.tutShow(true); }
  },
  tutShow(flash) {
    const t = this.tut, steps = this.tutSteps(), st = steps[t.i]; if (!st) return this.endTutorial(false);
    const key = t.i + st.title + st.text;
    if (t.key !== key) {
      t.key = key;
      $('#tut-step').textContent = `${st.phase} · ${t.i + 1} of ${steps.length}`;
      $('#tut-title').textContent = st.title; $('#tut-text').textContent = st.text;
      $('#tut-next').classList.toggle('hidden', !st.read);
      $('#tut-next').textContent = st.last ? 'Open the café!' : 'Next';
      $('#tut-back').classList.toggle('hidden', !(st.read && t.i > 0 && steps[t.i - 1].read));
      $('#tut-bar').style.width = `${((t.i + 1) / steps.length) * 100}%`;
      $('#tut').classList.toggle('doing', !st.read);
      const card = $('#tut .tut-card'); card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
    }
    this.tutUpdate();
  },
  // keep the ring on the target and the note beside it; move on when an action step is done
  tutUpdate() {
    const t = this.tut; if (!t) return;
    const steps = this.tutSteps(), st = steps[t.i]; if (!st) return;
    const blocked = !$('#modal').classList.contains('hidden') || !$('#eod').classList.contains('hidden') || !$('#journal').classList.contains('hidden');
    $('#tut').classList.toggle('away', blocked);
    if (st.done && st.done()) { t.i++; Sound.play('ding', .5, 1.3); return this.tutShow(true); }
    // an action undone (the cup tossed): step back to where the game really is
    if (!st.read) { const first = steps.findIndex(x => x.done); for (let k = first; k < t.i; k++) if (steps[k].done && !steps[k].done()) { t.i = k; return this.tutShow(true); } }
    const kk = t.i + st.title + st.text; if (kk !== t.key) return this.tutShow();
    const stage = $('#stage').getBoundingClientRect(), sc = stage.width / 1600;
    const ring = $('#tut .tut-ring'), card = $('#tut .tut-card'), cw = card.offsetWidth || 340, ch = card.offsetHeight || 170;
    // no target: dim the whole café and put the note in the middle
    ring.classList.toggle('none', !st.target);
    if (!st.target) {
      ring.style.cssText = 'left:0;top:0;width:1600px;height:900px';
      card.style.left = (800 - cw / 2) + 'px'; card.style.top = (450 - ch / 2) + 'px';
      return;
    }
    // the target may be one element or several (a row of buttons, every machine): ring them all.
    // A selector rings every match; a function returns one element.
    const els = (Array.isArray(st.target) ? st.target : [st.target]).flatMap(q => typeof q === 'function' ? [q()] : $$(q)).filter(Boolean);
    if (!els.length) return;
    const rects = els.map(el => {
      let r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) {   // the machines are positioned children of a zero-size anchor
        const kids = [...el.querySelectorAll('*')].map(k => k.getBoundingClientRect()).filter(k => k.width > 0 && k.height > 0);
        if (kids.length) r = { left: Math.min(...kids.map(k => k.left)), top: Math.min(...kids.map(k => k.top)), right: Math.max(...kids.map(k => k.right)), bottom: Math.max(...kids.map(k => k.bottom)) };
      }
      return r;
    });
    const r = { left: Math.min(...rects.map(q => q.left)), top: Math.min(...rects.map(q => q.top)), right: Math.max(...rects.map(q => q.right)), bottom: Math.max(...rects.map(q => q.bottom)) };
    const pad = 10;
    let x = (r.left - stage.left) / sc - pad, y = (r.top - stage.top) / sc - pad;
    let w = (r.right - r.left) / sc + pad * 2, h = (r.bottom - r.top) / sc + pad * 2;
    x = Math.max(2, x); y = Math.max(2, y); w = Math.min(1598 - x, w); h = Math.min(898 - y, h);
    ring.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    // the note sits below the target when there's room, otherwise above, otherwise to the side
    let cx = Math.max(16, Math.min(1600 - cw - 16, x + w / 2 - cw / 2)), cy;
    if (y + h + ch + 26 < 890) cy = y + h + 18;
    else if (y - ch - 26 > 8) cy = y - ch - 18;
    else { cy = Math.max(16, Math.min(900 - ch - 16, y + h / 2 - ch / 2)); cx = x > 800 ? x - cw - 22 : x + w + 22; }
    card.style.left = cx + 'px'; card.style.top = cy + 'px';
  },
  endTutorial(skipped) {
    if (!this.tut) return;
    this.tut = null; this.s.tutorialDone = true;
    $('#tut').classList.add('hidden');
    this.s.spawnIn = Math.min(this.s.spawnIn, 2.5);
    this.toast(skipped ? 'Tutorial skipped. Replay it any time from Shop › Stats' : 'Bonne chance! The café is open ☕', 'good');
    this.renderAll(); this.save(true);
  },

  // ---------------- DAILY GOAL (the chalkboard by the window) ----------------
  newGoal() {
    const s = this.s, d = s.day, r5 = v => Math.max(5, Math.round(v / 5) * 5);
    const avail = this.availableDrinks();
    const kinds = d === 1 ? ['serve'] : ['serve', 'serve', 'sales', 'perfect', 'tips', 'drink', 'drink', ...(d >= 3 ? ['calm'] : [])];
    let kind = pick(kinds);
    if (s.goal && s.goal.kind === kind && kinds.length > 1) kind = pick(kinds.filter(k => k !== kind));   // not the same chore two days running
    const g = { day: d, kind, reward: Math.min(40, 8 + 3 * d), done: false, failed: false };
    if (kind === 'serve') g.n = Math.min(16, 4 + d);
    if (kind === 'sales') g.n = Math.min(80, r5(12 + 4 * d));
    if (kind === 'perfect') g.n = Math.min(10, 2 + Math.floor(d / 2));
    if (kind === 'tips') g.n = Math.min(18, 3 + Math.round(1.5 * d));
    if (kind === 'drink') { g.drink = pick(avail); g.n = Math.min(5, 2 + Math.floor(d / 3)); }
    if (kind === 'calm') { g.n = 4; g.reward += 5; }
    return g;
  },
  goalText(g) {
    const n = g.n, pl = (w, p = w + 's') => n === 1 ? w : p;
    return {
      serve: `Serve ${n} ${pl('drink')} before closing`,
      sales: `Take ${fmt(n)} in sales today`,
      perfect: `${n} perfect ${pl('serve')} (still warm, no long waits)`,
      tips: `Collect ${fmt(n)} in tips`,
      drink: `Serve ${n} ${pl(DRINKS[g.drink]?.name || 'drink', (DRINKS[g.drink]?.name || 'drink') + 's')}`,
      calm: `Nobody walks out today (serve at least ${n})`,
    }[g.kind];
  },
  goalProgress(g) {
    const t = this.s.today;
    const v = { serve: t.served, sales: t.earned, perfect: t.perfect || 0, tips: t.tips, drink: (t.drinks || {})[g.drink] || 0, calm: t.served }[g.kind];
    return Math.min(v, g.n);
  },
  checkGoal(closing) {
    const s = this.s, g = s.goal; if (!g || g.done || g.failed) return;
    if (g.kind === 'calm') {
      if (s.today.walkouts) { g.failed = true; this.toast('Someone walked out. No calm-day bonus today', 'bad'); this.renderGoal(true); return; }
      if (!closing) return this.renderGoal();
    }
    if (this.goalProgress(g) < g.n) return this.renderGoal();
    g.done = true;
    s.money += g.reward; s.today.bonus = (s.today.bonus || 0) + g.reward;
    Sound.play('happy', .8); setTimeout(() => Sound.play('cash', .8, 1.15), 250);
    if (!closing) this.toast(`Daily goal met! +${fmt(g.reward)}`, 'good');
    this.renderGoal(true); this.renderHUD();
  },
  renderGoal(flash) {
    const g = this.s && this.s.goal, el = $('#goal-board'); if (!el) return;
    el.classList.toggle('hidden', !g); if (!g) return;
    const p = this.goalProgress(g), money = g.kind === 'sales' || g.kind === 'tips';
    $('#goal-text').textContent = this.goalText(g);
    $('#goal-bar').style.width = (g.failed ? 0 : g.kind === 'calm' && !g.done ? (this.s.today.walkouts ? 0 : Math.min(1, this.s.dayTime / DAY_LENGTH)) : p / g.n) * 100 + '%';
    $('#goal-prog').textContent = g.kind === 'calm' ? (g.failed ? 'missed' : g.done ? 'done' : `${this.s.today.walkouts} walk-outs`) : money ? `${fmt(p)} / ${fmt(g.n)}` : `${p} / ${g.n}`;
    $('#goal-reward').textContent = g.done ? `Done! +${fmt(g.reward)}` : g.failed ? 'Better luck tomorrow' : `Bonus: ${fmt(g.reward)}`;
    el.classList.toggle('done', g.done); el.classList.toggle('failed', g.failed);
    if (flash) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  },

  // ---------------- DAY CYCLE ----------------
  endDay() {
    this.summaryShown = true;
    const s = this.s, t = s.today;
    if (s.rentPaidDay !== s.day) {
      t.rent = this.rentDue(); t.rentNote = !t.served ? 'waived' : t.rent < RENT ? 'capped' : '';
      s.money -= t.rent; s.stats.days++; s.rentPaidDay = s.day;
    }
    this.checkGoal(true);
    Sound.play('dayend'); this.renderHUD();
    const net = t.earned + t.tips + (t.bonus || 0) - t.spent - (t.rent ?? RENT);
    return this.showClosing(net);
  },

  // The closing screen: a receipt prints into the frame, with the day's highlights and visitors pinned beside it.
  showClosing(net) {
    const s = this.s, t = s.today, cogs = t.cogs || {};
    const line = (l, v, cls = '') => `<div class="rl ${cls}"><span>${l}</span><b>${v}</b></div>`;
    const stock = [['beans', 'Coffee beans'], ['milk', 'Milk'], ['cup', 'Cups'], ['icedcup', 'Iced cups'], ['vanilla', 'Vanilla syrup'],
      ['caramel', 'Caramel syrup'], ['chocolate', 'Chocolate syrup'], ['water', 'Water']].filter(([k]) => (cogs[k] || 0) >= 0.005);
    const used = stock.reduce((a, [k]) => a + cogs[k], 0);
    $('#eod-title').textContent = `Fin de Journée · Day ${s.day}`;
    $('#eod-receipt').innerHTML = `
      <div class="r-shop">The Grand Pour</div>
      <div class="r-day">— DAY ${s.day} · CLOSING RECEIPT —</div>
      <div class="r-stamp ${net >= 0 ? 'pos' : 'neg'}">${net >= 0 ? 'PROFIT' : 'LOSS'}</div>
      ${line('Drinks served', t.served)}${line('Walked out', t.walkouts, t.walkouts ? 'neg' : '')}<hr>
      ${line('Sales', '+' + fmt(t.earned), 'pos')}${line('Tips', '+' + fmt(t.tips), 'pos')}
      ${t.bonus ? line("Daily goal bonus", '+' + fmt(t.bonus), 'pos') : ''}${line('Supplies & upgrades', '-' + fmt(t.spent), 'neg')}${line({ waived: 'Rent · waived, no sales', capped: 'Rent · capped at half the till' }[t.rentNote] || 'Rent', t.rentNote === 'waived' ? fmt(0) : '-' + fmt(t.rent ?? RENT), t.rentNote === 'waived' ? '' : 'neg')}<hr>
      ${stock.length ? `<div class="r-sec">Stock used <small>(from the shelves)</small></div>${stock.map(([k, n]) => line(n, '-' + fmt(cogs[k]), 'sub')).join('')}
        ${line('Profit on drinks sold', fmt(t.earned - used), 'sub strong')}<hr>` : ''}
      ${line('Net today', `<span data-count="${net.toFixed(2)}">${fmt(0)}</span>`, 'total ' + (net >= 0 ? 'pos' : 'neg'))}
      ${line('Cash in the till', `<span data-count="${s.money.toFixed(2)}">${fmt(0)}</span>`, 'total')}
      <div class="r-thanks">merci, à demain! ♥</div>`;
    // highlights
    const hi = [];
    const g = s.goal;
    if (g) hi.push(g.done ? ['goal', `Goal met: ${this.goalText(g)} (+${fmt(g.reward)})`] : ['miss', `Goal missed: ${this.goalText(g)}`]);
    const best = s.stats.bestNet ?? -Infinity;
    if (t.served && net > best) { hi.push(['best', 'Best day yet!']); }
    s.stats.bestNet = Math.max(best, net);
    if (t.served && !t.walkouts) hi.push(['good', 'Nobody walked out']);
    if (t.perfect) hi.push(['perfect', `${t.perfect} perfect serve${t.perfect > 1 ? 's' : ''}`]);
    if (t.tips >= TIP_JAR_FULL) hi.push(['good', 'The tip jar is full']);
    for (const k of t.newFaces || []) hi.push(['new', `First visit: ${CUSTOMERS[k].name.toLowerCase()}`]);
    const dr = s.rep - (t.repStart ?? s.rep);
    if (Math.abs(dr) >= 0.05) hi.push([dr > 0 ? 'up' : 'down', `Stars ${dr > 0 ? 'up' : 'down'} ${Math.abs(dr).toFixed(1)} → ${s.rep.toFixed(1)}`]);
    if (t.rentNote === 'waived') hi.push(['quiet', 'Shop closed — no operating charges']);
    if (t.rescued) hi.push(['new', 'The boulangerie sent a starter crate']);
    if (!hi.length) hi.push(['quiet', 'A quiet day. Tomorrow is another one.']);
    const pricey = (t.priceWalkouts || 0) >= 2 && t.priceWalkouts >= t.served;
    $('#eod-left').innerHTML = `<div class="note"><i class="tape"></i><h4>Today's highlights</h4><ul>${hi.map(([e, h]) => `<li><i class="hl ${e}"></i>${h}</li>`).join('')}</ul></div>`
      + (pricey ? `<div class="note warn-slip"><i class="tape"></i><b>Customers are walking out — prices are too high!</b><span>${t.priceWalkouts} left over the price today. Lower them in Shop → Menu.</span></div>` : '');
    // visitors
    const ty = Object.entries(t.types || {}).sort((a, b) => b[1] - a[1]);
    $('#eod-right').innerHTML = `<div class="note visitors"><i class="tape"></i><h4>Who stopped by</h4>${ty.length ? ty.map(([k, n]) =>
      `<div class="v-row"><div class="v-face">${Art.customer(k, 'happy', (CUSTOMERS[k].variants || ['f'])[0])}</div><span>${CUSTOMERS[k].name}</span><b>×${n}</b></div>`).join('')
      : '<p>No one today… maybe check your prices?</p>'}</div>`;
    $('#eod-next-label').innerHTML = `Open Day ${s.day + 1} <i>✷</i>`;
    const xm = Holiday.on ? 'xmas_' : '';
    $('#eod-shop img').src = `assets/ui/${xm}btn_eod_shop.png`;
    $('#eod-report img').src = `assets/ui/${xm}btn_eod_report.png`;
    $('#eod-next img').src = `assets/ui/${xm}btn_eod_next.png`;
    $('#eod-next').onclick = () => this.nextDay();
    $('#eod-shop').onclick = () => { Sound.play('click'); $('#eod').classList.add('hidden'); this.openShop(pricey ? 'menu' : 'inventory', true); };
    $('#eod-report').onclick = () => { Sound.play('click'); $('#eod').classList.add('hidden'); this.openShop('stats', true); };
    const eod = $('#eod'); eod.classList.remove('hidden', 'shown'); void eod.offsetWidth; eod.classList.add('shown');
    Sound.applyMusic(true);
    setTimeout(() => Sound.play('page', .7, .7), 500);
    setTimeout(() => { Sound.play('cash', .7); this.countUp(); }, 1900);
    this.save(true);
  },
  countUp() {
    $$('#eod [data-count]').forEach(el => {
      const to = +el.dataset.count, t0 = performance.now();
      const step = now => { const k = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
  },

  nextDay() {
    const s = this.s;
    $('#eod').classList.add('hidden'); Sound.applyMusic(this.paused);
    s.day++; s.dayTime = 0; s.open = true; s.spawnIn = 2;
    s.today = { served: 0, earned: 0, tips: 0, walkouts: 0, spent: 0, perfect: 0, bonus: 0, cogs: {}, types: {}, drinks: {}, newFaces: [], repStart: s.rep };
    s.goal = this.newGoal(); this.renderGoal(true);
    this.summaryShown = false; this.modalLocked = false; this.idleWalks = 0;
    this.closeModal();
    this.toast(`Day ${s.day} — doors are open!`, 'good');
    this.renderAll(); this.save(true);
    this.rescue();
  },

  // ---------------- RENDER ----------------
  renderAll() {
    this.renderHUD(); this.renderStations(); this.renderTray(); this.renderCup(); this.renderCustomers(); this.renderSign(); this.renderDecor();
  },

  renderHUD() {
    const s = this.s; if (!s) return;
    $('#hud-money').textContent = fmt(s.money);
    $('#hud-money').style.color = s.money < 0 ? 'var(--red)' : '';
    let stars = '';
    for (let i = 1; i <= 5; i++) {
      const on = s.rep >= i - 0.25;
      stars += on ? Art.img('ui/star', '<span class="star-on">★</span>') : Art.img('ui/star_empty', '<span class="star-off">★</span>');
    }
    $('#hud-stars').innerHTML = stars;
    $('#hud-stars').parentElement.title = `Reputation ${s.rep.toFixed(1)} / 5`;
    $('#hud-day').textContent = `Day ${s.day}`;
    $('#hud-served').textContent = s.today.served;
    this.renderGoal();
  },

  renderSign() {
    const o = this.s.open;
    const el = $('#open-sign');
    if (el.classList.contains('closed') === !o) return;
    el.classList.toggle('closed', !o);
    if (!o && this.s.dayTime > 1) Sound.play('page', .8, .8);       // the sign flips over at closing time
  },

  renderDecor() {
    // the plant sits on the window bar; the chalkboard stands on the pavement right outside the door; extra stools need no sprite
    const pos = {
      decor:  { left: 196, top: 252, w: 50, h: 100, e: '🪴' },     // on the window bar
      tipjar: { left: 474, top: 352, w: 82,  h: 114, e: '🫙' },   // left end of the island top
      sign:   { left: 538, top: 290, w: 78, h: 98, e: '🪧' },      // just outside the door, its feet behind the counter
    };
    $$('#counter-items .decor').forEach(el => el.remove());
    $('#decor-layer').innerHTML = Object.keys(SHOP_UPGRADES).filter(k => this.s.upgrades[k] && pos[k]).map(k => {
      const p = pos[k];
      const layered = k === 'tipjar' && Art.has('decor/tipjar_money');
      const inner = layered
        ? `<img class="art" src="${Art.src('decor/tipjar_back')}" alt=""><img class="art tj-money" src="${Art.src('decor/tipjar_money')}" alt=""><img class="art" src="${Art.src('decor/tipjar_front')}" alt=""><span class="tj-tag tag-paper"></span>`
        : Art.img(`decor/${k}`, p.e);
      return `<div class="decor ${layered ? 'tipjar' : ''}" id="decor-${k}" style="left:${p.left}px;top:${p.top}px;width:${p.w}px;height:${p.h}px">${inner}</div>`;
    }).join('');
    // tip jar and register sit on the counter, in front of customers
    const tj = $('#decor-tipjar'); if (tj) $('#counter-items').appendChild(tj);
    if (!$('#register') && Art.has('decor/register'))
      $('#counter-items').insertAdjacentHTML('beforeend', `<div id="register"><img class="art" src="${Art.src('decor/register')}" alt=""><span class="lcd" id="register-lcd">0.00</span></div>`);
    this.updateTipJar();
  },

  // The tip jar fills up with today's tips (full at TIP_JAR_FULL) and empties when a new day starts.
  updateTipJar() {
    const jar = $('#decor-tipjar.tipjar'); if (!jar) return;
    const f = Math.min(1, this.s.today.tips / TIP_JAR_FULL);
    const shown = f > 0 ? 0.1 + 0.9 * f : 0;                 // even the first coin shows a little pile
    const TOP = 30.8, BOTTOM = 92.3;                            // where the money pile sits in the jar art (%)
    jar.querySelector('.tj-money').style.clipPath = `inset(${(BOTTOM - shown * (BOTTOM - TOP)).toFixed(2)}% 0 0 0)`;
    jar.querySelector('.tj-tag').textContent = fmt(this.s.today.tips);
    jar.title = `Tips today: ${fmt(this.s.today.tips)}`;
  },
  dropTip(amount) {
    const jar = $('#decor-tipjar.tipjar');
    if (!jar) return;
    const n = Math.min(4, 1 + Math.floor(amount / 1.5));
    for (let i = 0; i < n; i++) setTimeout(() => {
      const c = document.createElement('div'); c.className = 'coin-drop';
      c.innerHTML = Art.img('fx/coin', '🪙');
      c.style.left = (jar.offsetLeft + jar.offsetWidth / 2 - 14 + (Math.random() * 16 - 8)) + 'px';
      c.style.top = (jar.offsetTop - 70) + 'px';
      $('#counter-items').appendChild(c);
      setTimeout(() => c.remove(), 700);
    }, i * 140);
    setTimeout(() => {
      this.updateTipJar(); Sound.play('ice', .5, 1.6);        // a little clink as it lands
      jar.classList.remove('jiggle'); void jar.offsetWidth; jar.classList.add('jiggle');
    }, 520);
  },
  ringRegister(amount) {
    const r = $('#register'); if (!r) return;
    $('#register-lcd').textContent = amount.toFixed(2);
    r.classList.remove('sale'); void r.offsetWidth; r.classList.add('sale');
  },

  // The order card in panel 3: what the customer wants, ticked off as you build it.
  renderTicket() {
    const c = this.front(), cup = this.s.cup, m = this.matchDrink();
    const li = (cls, art, label) => `<li class="${cls}"><i class="box"></i><span class="mini">${art}</span>${label}</li>`;
    const cupLabel = t => t === 'cup' ? 'Mug' : 'Iced cup';
    let html;
    if (!c) {
      const contents = (cup.type ? [li('done', Art.ingredient(cup.type), cupLabel(cup.type))] : [])
        .concat(cup.contents.map(k => li('done', artOf(k, 'mini'), nameOf(k)))).join('');
      html = `<div class="oc-empty"><b>Un moment calme…</b><span>No one at the counter. Prep ahead: pull a shot, steam some milk.</span>${contents ? `<ul class="tk-list">${contents}</ul>` : ''}</div>`;
    } else if (!this.s.hints) {
      // hints off: just the order and what's in the cup so far; the recipe is in the book
      const d = DRINKS[c.order];
      const contents = (cup.type ? [li('', Art.ingredient(cup.type), cupLabel(cup.type))] : [])
        .concat(cup.contents.map(k => li('', artOf(k, 'mini'), nameOf(k)))).join('');
      html = `<div class="tk-head"><div class="oc-drink">${Art.drink(c.order)}</div>
          <div><div class="tk-name">${d.name}</div><div class="tk-for">for the ${CUSTOMERS[c.type].name.toLowerCase()} · <b>${fmt(c.quoted ?? this.s.prices[c.order])}</b></div></div></div>
        ${contents ? `<ul class="tk-list plain">${contents}</ul>` : `<div class="oc-nohint">From memory! The Recipe Book has every drink.</div>`}`;
    } else {
      const d = DRINKS[c.order];
      const have = [...cup.contents];
      const steps = [li(cup.type === d.cup ? 'done' : cup.type ? 'wrong' : '', Art.ingredient(d.cup), cupLabel(d.cup))]
        .concat(d.contents.map(k => {
          const i = have.indexOf(k); const done = i >= 0; if (done) have.splice(i, 1);
          return li(done ? 'done' : '', artOf(k, 'mini'), nameOf(k));
        }))
        .concat(have.map(k => li('wrong', artOf(k, 'mini'), nameOf(k))));
      const wrongCup = cup.type && cup.type !== d.cup;
      const status = m === c.order ? `<div class="oc-status ok">✓ Ready! Ring the bell</div>`
        : have.length || wrongCup ? `<div class="oc-status no">✗ That doesn't belong — toss it (X)</div>` : '';
      html = `<div class="tk-head"><div class="oc-drink">${Art.drink(c.order)}</div>
          <div><div class="tk-name">${d.name}</div><div class="tk-for">for the ${CUSTOMERS[c.type].name.toLowerCase()} · <b>${fmt(c.quoted ?? this.s.prices[c.order])}</b></div></div></div>
        <ul class="tk-list">${steps.join('')}</ul>${status}`;
    }
    const card = $('#order-card');
    if (card.dataset.key !== html) { card.innerHTML = html; card.dataset.key = html; }
    $('#btn-serve').classList.toggle('ready', !!(c && m === c.order && this.s.hints));
    $('#btn-serve').disabled = !cup.contents.length;
    $('#btn-trash').disabled = !cup.type;
  },

  // cheap per-frame updates
  updateLive() {
    const s = this.s;
    $('#hud-dial').style.setProperty('--p', Math.min(1, s.dayTime / DAY_LENGTH).toFixed(4));
    Holiday.scene(s.dayTime / DAY_LENGTH);
    const left = Math.max(0, Math.ceil(DAY_LENGTH - s.dayTime));
    const tl = s.open ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} left` : 'Closing up';
    if (this._tl !== tl) { this._tl = tl; $('#hud-time').textContent = tl; $('.clock').classList.toggle('closing', !s.open || left <= 20); }
    for (const k in this.jobs) {
      const j = this.jobs[k], b = $(`#bar-${k}`);
      if (b) b.style.width = (j.queue ? j.t / j.total * 100 : 0) + '%';
    }
    s.queue.forEach(c => {
      const hud = $(`#chud-${c.id} .patience`); if (!hud) return;
      const f = Math.max(0, c.patience / c.max);
      hud.firstElementChild.style.width = f * 100 + '%';
      hud.className = 'patience' + (f < 0.25 ? ' low' : f < 0.5 ? ' mid' : '');
      // impatient face when low
      if (!c.leaving && f < 0.35 && !c.saidWait) { c.saidWait = true; c.line = lineFor(c.type, 'wait'); this.renderCustomers(); }
      if (!c.leaving && f < 0.25 && c.mood === 'neutral') { c.mood = 'angry'; this.renderCustomers(); }
    });
  },

  // ---------------- FX ----------------
  custPos(c) { const x = QUEUE_X[Math.min(c.slot || 0, QUEUE_X.length - 1)]; return { x, y: 170 }; },
  floatMoney(c, text, cls) {
    const p = this.custPos(c), el = document.createElement('div');
    el.className = `float-money ${cls}`; el.innerHTML = (Art.has('fx/coin') ? `<img class="art" src="${Art.src('fx/coin')}">` : '') + text;
    el.style.left = (p.x - 40) + 'px'; el.style.top = (cls === 'tip' ? p.y + 30 : p.y) + 'px';
    $('#fx-layer').appendChild(el); setTimeout(() => el.remove(), 1700);
  },
  fxIcon(c, key, emoji) {
    const p = this.custPos(c), el = document.createElement('div');
    el.className = 'fx-icon'; el.innerHTML = Art.img(key, emoji);
    el.style.left = (p.x + 40) + 'px'; el.style.top = (p.y - 30) + 'px';
    $('#fx-layer').appendChild(el); setTimeout(() => el.remove(), 1500);
  },
  toast(msg, cls = '') {
    const el = document.createElement('div'); el.className = `toast ${cls}`; el.textContent = msg;
    const box = $('#toasts'); box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.remove(), 3100);
  },

  // ---------------- MODALS ----------------
  openModal(title, tabs, body, locked = false) {
    this.modalLocked = locked;
    $('#modal-title').textContent = title;
    $('#modal-close').classList.toggle('hidden', locked);
    const tb = $('#modal-tabs');
    tb.innerHTML = tabs ? tabs.map(([k, label, active]) => `<button data-tab="${k}" class="${active ? 'active' : ''}">${label}</button>`).join('') : '';
    tb.classList.toggle('hidden', !tabs);
    $('#modal-body').innerHTML = body;
    $('#modal').classList.remove('hidden'); Sound.applyMusic(true);
  },
  closeModal() {
    if (this.modalLocked) return;
    $('#modal').classList.add('hidden'); Sound.applyMusic(this.paused);
    if (this.fromSummary) { this.fromSummary = false; return this.nextDay(); }
    this.renderAll();
    this.checkPriceChanges();
  },

  openShop(tab, fromSummary) {
    if (fromSummary) this.fromSummary = true;
    const tabs = [['inventory', 'Inventory'], ['upgrades', 'Upgrades'], ['menu', 'Menu & Prices'], ['customers', 'Customers'], ['stats', 'Stats']]
      .map(([k, l]) => [k, l, k === tab]);
    this.openModal(fromSummary ? 'Shop Details — Day ' + (this.s.day + 1) + ' prep' : 'Shop Details', tabs, this['tab_' + tab]());
    $$('#modal-tabs button').forEach(b => b.onclick = () => { Sound.play('click'); this.openShop(b.dataset.tab); });
    this['bind_' + tab] && this['bind_' + tab]();
    $('#modal-tabs').dataset.tab = tab;
  },
  refreshShop() { const t = $('#modal-tabs').dataset.tab; const sc = $('#modal-body').scrollTop; this.openShop(t); $('#modal-body').scrollTop = sc; this.renderHUD(); },

  tab_inventory() {
    return `<div class="inv-grid">${Object.entries(INGREDIENTS).filter(([, i]) => inSeason(i)).map(([k, i]) => {
      const low = this.s.inv[k] < i.pack * 0.4;
      return `<div class="inv-card parch framed">
        <h4>${i.name}</h4><div class="i-art">${Art.ingredient(k)}</div>
        <div class="i-price">${fmt(i.cost)} / ${i.pack}${i.unit}</div>
        <div class="i-stock ${low ? 'low' : ''}">Stock: ${this.s.inv[k]}${i.unit}${low ? ' — low!' : ''}</div>
        <div class="i-buy"><button class="btn small" data-buy="${k}" data-n="1">+1 pack</button><button class="btn small" data-buy="${k}" data-n="5">+5 (${fmt(i.cost * 5)})</button></div>
        ${SINGLE[k] ? `<button class="i-single" data-single="${k}" title="Emergency top-up: one serving at a mark-up">just one: ${SINGLE[k]}${i.unit === 'pcs' ? (SINGLE[k] > 1 ? ' cups' : ' cup') : i.unit} · ${fmt(singlePrice(k))}</button>` : ''}
      </div>`;
    }).join('')}</div>`;
  },
  bind_inventory() {
    $$('[data-buy]').forEach(b => b.onclick = () => {
      const k = b.dataset.buy, n = +b.dataset.n, i = INGREDIENTS[k], cost = i.cost * n;
      if (this.s.money < cost) return this.toast('Not enough money.', 'bad');
      this.spend(cost); this.s.inv[k] += i.pack * n; Sound.play('cash');
      this.refreshShop();
    });
    $$('[data-single]').forEach(b => b.onclick = () => {
      const k = b.dataset.single, cost = singlePrice(k);
      if (this.s.money < cost) return this.toast('Not enough money.', 'bad');
      this.spend(cost); this.s.inv[k] += SINGLE[k]; Sound.play('cash');
      this.refreshShop();
    });
  },

  tab_upgrades() {
    const st = Object.entries(STATIONS).map(([k, d]) => {
      const ss = this.s.stations[k];
      const pips = d.passive ? '' : `<span class="pips">${Array.from({ length: MAX_STATION_LEVEL }, (_, i) => `<i class="${i < ss.level ? 'on' : ''}"></i>`).join('')}</span>`;
      let btn;
      if (!ss.unlocked) btn = `<button class="btn" data-unlock="${k}">Unlock (${fmt(d.unlockCost)})</button>`;
      else if (d.passive || ss.level >= MAX_STATION_LEVEL) btn = `<button class="btn ghost" disabled>${d.passive ? 'Owned' : 'Max level'}</button>`;
      else btn = `<button class="btn" data-upg="${k}">Upgrade (${fmt(upgradeCost(ss.level))})</button>`;
      const sub = d.passive ? d.desc : ss.unlocked ? `Makes ${nameOf(d.output)} in ${stationTime(k, ss.level).toFixed(1)}s${ss.level < MAX_STATION_LEVEL ? ` → ${stationTime(k, ss.level + 1).toFixed(1)}s next level` : ''}` : `Makes ${nameOf(d.output)}. Unlocks new drinks.`;
      return `<div class="row parch"><div class="r-art">${Art.equipment(k)}</div><div class="r-main"><div class="r-title">${d.name}${ss.unlocked && !d.passive ? ` (Lvl ${ss.level})` : ''}${pips}</div><div class="r-sub">${sub}</div></div><div class="r-side">${btn}</div></div>`;
    }).join('');
    const up = Object.entries(SHOP_UPGRADES).map(([k, u]) => `
      <div class="row parch"><div class="r-art">${k === 'bench' ? Art.badge('🪑') : Art.img(`decor/${k}`, Art.badge({ decor: '🪴', tipjar: '🫙', sign: '🪧' }[k]))}</div>
      <div class="r-main"><div class="r-title">${u.name}</div><div class="r-sub">${u.desc}</div></div>
      <div class="r-side">${this.s.upgrades[k] ? '<button class="btn ghost" disabled>Owned</button>' : `<button class="btn" data-shopup="${k}">Buy (${fmt(u.cost)})</button>`}</div></div>`).join('');
    return `<div class="shelf"><div class="shop-note" style="margin-top:0">Upgrade your craft. Every machine brings you closer to five stars.</div><div class="shelf-title">Equipment</div>${st}<div class="shelf-title">Shop Improvements</div>${up}</div>`;
  },
  bind_upgrades() {
    $$('[data-unlock]').forEach(b => b.onclick = () => { this.unlockStation(b.dataset.unlock); this.refreshShop(); });
    $$('[data-upg]').forEach(b => b.onclick = () => { this.upgradeStation(b.dataset.upg); this.refreshShop(); });
    $$('[data-shopup]').forEach(b => b.onclick = () => {
      const k = b.dataset.shopup, u = SHOP_UPGRADES[k];
      if (this.s.money < u.cost) return this.toast('Not enough money.', 'bad');
      this.spend(u.cost); this.s.upgrades[k] = true; Sound.play('cash'); this.toast(`${u.name} installed!`, 'good');
      this.renderDecor(); this.refreshShop();
    });
  },

  tab_menu() {
    const avail = this.availableDrinks();
    return `<div class="shelf">${Object.entries(DRINKS).filter(([, d]) => inSeason(d)).map(([k, d]) => {
      const p = this.s.prices[k], ok = avail.includes(k);
      const maxS = Math.max(...Object.values(CUSTOMERS).filter(c => !c.special).map(c => c.sens));
      const high = p > d.price * maxS;
      return `<div class="row parch" style="${ok ? '' : 'opacity:.55'}"><div class="r-art">${Art.drink(k)}</div>
        <div class="r-main"><div class="r-title">${d.name}${d.holiday ? ' <small class="r-holiday">· holiday special</small>' : ''}${ok ? '' : ' <small class="r-locked">· locked</small>'}</div>
        <div class="r-sub">${recipeText(d.contents)} in a ${d.cup === 'cup' ? 'ceramic' : 'iced'} cup · fair price ${fmt(d.price)}</div></div>
        <div class="r-side price-ctl"><button class="btn small" data-price="${k}" data-d="-0.25">−</button><b class="${high ? 'high' : ''}" title="${high ? 'Regular customers will refuse this price' : ''}">${fmt(p)}</b><button class="btn small" data-price="${k}" data-d="0.25">+</button></div></div>`;
    }).join('')}<div class="shop-note">Higher prices = more money per cup, but price-sensitive customers will walk away. Tourists & celebrities pay the most.</div></div>`;
  },
  bind_menu() {
    $$('[data-price]').forEach(b => b.onclick = () => {
      const k = b.dataset.price; this.s.prices[k] = Math.max(0.5, Math.round((this.s.prices[k] + +b.dataset.d) * 100) / 100);
      Sound.play('click'); this.refreshShop();
    });
  },

  tab_customers() {
    return `<div class="guide-grid">${Object.entries(CUSTOMERS).map(([k, c]) => {
      const known = this.s.discovered[k];
      return `<div class="guide-card parch framed ${known ? '' : 'unknown'}"><div class="g-art">${Art.customer(k, 'neutral')}</div>
        <h4>${known ? c.name : '???'}</h4>
        ${known ? `<p>${c.blurb}</p><p class="g-meta"><span title="How long they'll wait">Patience <span class="beans">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= Math.max(1, Math.min(5, Math.round(c.patience / 19))) ? 'on' : ''}"></i>`).join('')}</span></span><span>${c.sens > 1.005 ? `Pays up to +${Math.round((c.sens - 1) * 100)}% over the fair price` : 'Only pays the fair price'}</span></p>
        <p>${c.favs.map(f => `<span class="tag">${DRINKS[f].name}</span>`).join('') || '<span class="tag">Orders anything</span>'}</p>`
        : `<p>${c.special ? `Appears at ${c.minRep}★ reputation.` : 'Not met yet.'}</p>`}</div>`;
    }).join('')}</div>`;
  },

  tab_stats() {
    const st = this.s.stats;
    const rows = [['☕', 'Cups Served', st.served], ['✨', 'Perfect Brews', st.perfect], ['👛', 'Money Earned', fmt(st.earned)], ['🫙', 'Tips Earned', fmt(st.tips)],
      ['💢', 'Walk-outs', st.walkouts], ['❌', 'Wrong Orders', st.wrong], ['📅', 'Days Completed', st.days], ['⭐', 'Reputation', this.s.rep.toFixed(1) + ' / 5']];
    return `<div class="stat-grid">${rows.map(([e, l, v]) => `<div class="stat-row parch">${l}<span class="v">${v}</span></div>`).join('')}</div>
      <div class="stat-actions">
        <button class="btn" id="st-save">Save</button><button class="btn" id="st-load">Load</button>
        <button class="btn ghost" id="st-hints">Recipe hints: ${this.s.hints ? 'On' : 'Off'}</button>
        <button class="btn ghost" id="st-tutorial">Replay tutorial</button>
        <button class="btn ghost" id="st-holiday">Holiday season: ${Holiday.label()}</button>
        <button class="btn danger" id="st-reset">New Game</button>
      </div>`;
  },
  bind_stats() {
    $('#st-save').onclick = () => this.save();
    $('#st-load').onclick = () => { if (this.load()) { this.jobs = {}; this.toast('Save loaded', 'good'); this.refreshShop(); this.renderAll(); } else this.toast('No save found', 'bad'); };
    $('#st-hints').onclick = () => {
      this.s.hints = !this.s.hints; Sound.play('click'); this.refreshShop();
      this.renderTray(); this.renderStations(); this.renderTicket(); this.save(true);
    };
    $('#st-holiday').onclick = () => { Sound.play('click'); Holiday.cycle(); this.onHoliday(); this.refreshShop(); };
    $('#st-tutorial').onclick = () => { this.s.tutorialDone = false; this.fromSummary = false; this.closeModal(); setTimeout(() => this.startTutorial(), 250); };
    $('#st-reset').onclick = () => { if (confirm('Erase your shop and start over?')) { localStorage.removeItem(SAVE_KEY); this.s = this.fresh(); this.jobs = {}; this.closeModal(); } };
  },

  openRecipes() {
    const avail = this.availableDrinks();
    const card = ([k, d]) => {
      const ok = avail.includes(k);
      const missing = [...new Set(d.contents.map(c => NEEDS[c]).filter(n => n && !this.s.stations[n].unlocked))].map(n => STATIONS[n].name);
      return `<div class="recipe ${ok ? '' : 'locked'}"><div class="rc-art">${Art.drink(k)}</div><div>
        <h4>${d.name} <small>${fmt(this.s.prices[k])}</small>${d.holiday ? '<em class="rc-holiday">Noël</em>' : ''}</h4>
        <div class="rc-steps"><b>${d.cup === 'cup' ? 'Mug' : 'Iced cup'}</b> + ${recipeText(d.contents)}</div>
        ${ok ? '' : `<div class="rc-lock">needs the ${missing.join(' & ')}</div>`}</div></div>`;
    };
    const all = Object.entries(DRINKS).filter(([, d]) => inSeason(d)), half = Math.ceil(all.length / 2);
    const body = `<div class="recipe-book${all.length > 12 ? ' tight' : ''}">
      <div class="rb-page">${all.slice(0, half).map(card).join('')}</div>
      <div class="rb-page">${all.slice(half).map(card).join('')}
        <div class="rb-note">An espresso shot takes two stops: the <b>grinder</b> (beans → ground coffee), then the <b>espresso machine</b>. The order things go in the cup doesn't matter.</div></div>
    </div>`;
    this.openModal('Recipe Book', null, body);
  },

  // ---------------- HOW TO PLAY (journal) ----------------
  journalPages() {
    const item = (art, label) => `<div class="j-item"><div class="j-art">${art}</div><span>${label}</span></div>`;
    const op = s => `<span class="j-op">${s}</span>`;
    const bg = Art.has('bg/shop') ? `background-image:url('${Art.src('bg/shop')}');background-size:1230px auto;background-position:-560px -10px` : '';
    const li = (cls, art, label) => `<li class="${cls}"><i class="box"></i><span class="mini">${art}</span>${label}</li>`;
    return [
      { kicker: 'chapter one', title: 'Welcome to your café!',
        illus: `<div class="j-polaroid"><div class="j-scene" style="${bg}">
            <div style="position:absolute;left:250px;bottom:0;height:270px">${Art.customer('student', 'neutral', 'f')}</div>
            <div style="position:absolute;left:90px;bottom:0;height:240px;opacity:.95">${Art.customer('retiree', 'happy', 'm')}</div>
            <div class="j-bubble" style="left:236px;top:14px">Latte, please!</div>
            <div class="j-pbar" style="left:262px;top:56px"><i></i></div>
          </div><div class="j-cap">your first regulars ♥</div></div>`,
        text: `<p>Your mentor, an old Paris roaster who swore <i>"great coffee needs patience, not shortcuts"</i>, has retired to the countryside. The counter of <b>The Grand Pour</b> on Rue des Tilleuls is yours now.</p>
          <p>Customers line up at the counter. The person at the front says their order in a <b>speech bubble</b>.</p>
          <p>The bar under it is their <b>patience</b>. It goes from green to amber to red. When it runs out, they walk out and your stars drop.</p>
          <p>Mind your prices: a little over fair and they'll grumble, too much and they'll walk.</p>`,
        tip: 'Keyboard: Space serves, X tosses a cup, P pauses, F is fullscreen.' },
      { kicker: 'step one', title: 'Brew at the stations',
        illus: `<div class="j-col"><div class="j-flow">${item(Art.ingredient('beans'), 'beans')}${op('→')}${item(Art.equipment('grinder'), 'grinder')}${op('→')}${item(Art.equipment('espresso'), 'espresso machine')}${op('→')}${item(Art.prep('shot'), 'a shot!')}</div>
          <div class="j-flow">${item(Art.equipment('kettle'), 'kettle')}${op('→')}${item(Art.prep('hotwater'), 'hot water')}<span style="width:30px"></span>${item(Art.equipment('steamer'), 'steamer')}${op('→')}${item(Art.prep('steamed'), 'steamed milk')}</div></div>`,
        text: `<p>Your <b>machines</b> stand on the back counter, under the coffee shelf. Click one to start it. A brass plate on the counter edge shows how far along it is.</p>
          <p>Espresso takes two stops: the <b>grinder</b> turns beans into ground coffee, then the <b>espresso machine</b> pulls a shot.</p>
          <p>A machine can queue up to three batches. Machines you don't own yet are greyed out with a price tag. Click one to buy it.</p>`,
        tip: 'Glowing things are exactly what the current order still needs. Follow the glow!' },
      { kicker: 'step two', title: 'Fill the cup',
        illus: `<div class="j-col"><div class="j-flow">${item(Art.ingredient('cup'), 'a mug')}${op('+')}${item(Art.prep('shot'), 'espresso')}${op('+')}${item(Art.prep('steamed'), 'steamed milk')}${op('=')}${item(Art.drink('latte'), 'a latte!')}</div>
          <div class="j-ticket"><div class="tk-name" style="font-size:26px">Latte</div><ul class="tk-list">${li('done', Art.ingredient('cup'), 'Mug')}${li('done', Art.prep('shot'), 'Espresso Shot')}${li('', Art.prep('steamed'), 'Steamed Milk')}</ul></div></div>`,
        text: `<p>The shelf at the bottom holds everything that goes <b>in</b> the cup. Pick a mug or an iced cup, then click the ingredients.</p>
          <p>The order ticket on the right <b>ticks things off</b> as you go. Anything crossed out in red doesn't belong. Toss the cup and start again.</p>
          <p>The order things go in doesn't matter.</p>`,
        tip: 'Quiet moment? Brew ahead. Spare shots and milk wait on the shelf.' },
      { kicker: 'step three', title: 'Ring the bell',
        illus: `<div class="j-col"><div class="j-bell-demo"><span class="bell"><i class="knob"></i><i class="dome"></i><i class="base"></i></span></div>
          <div class="j-flow">${item(Art.img('fx/coin', Art.badge('🪙')), 'money')}${item(Art.img('fx/sparkle', Art.badge('✨')), 'fast = tips')}${item(Art.img('ui/star', Art.badge('⭐')), 'stars')}</div></div>`,
        text: `<p>When the ticket says <b>"Ready!"</b>, ring the service bell (or press Space) to hand the drink over.</p>
          <p>Serve quickly for <b>tips</b> and a reputation boost. Serving the wrong drink costs you stars, so check the ticket first.</p>`,
        tip: 'More stars bring more customers, and they arrive faster.' },
      { kicker: 'chapter two', title: 'Grow your café',
        illus: `<div class="j-col"><div class="j-flow">${item(Art.img('decor/tipjar', Art.badge('🫙')), 'tip jar')}${item(Art.img('decor/decor', Art.badge('🪴')), 'cozy decor')}${item(Art.img('decor/sign', Art.badge('🪧')), 'chalk sign')}${item(Art.equipment('icemaker'), 'ice maker')}</div>
          <div class="j-polaroid" style="transform:rotate(2deg)"><div class="j-scene" style="${bg};width:300px;height:180px">
            <div style="position:absolute;left:30px;bottom:0;height:220px">${Art.customer('critic', 'neutral', 'f')}</div>
            <div style="position:absolute;left:160px;bottom:0;height:220px">${Art.customer('celebrity', 'happy', 'f')}</div></div><div class="j-cap">VIP sightings!</div></div></div>`,
        text: `<p>At closing time you get the day's <b>receipt</b>. Rent is $15 a day.</p>
          <p>Open <b>Shop Details</b> to restock beans, milk and cups. You can also unlock new equipment for new drinks, buy décor, and set your prices.</p>
          <p>Keep your stars high and a <b>food critic</b> might visit… or even a <b>celebrity</b>.</p>`,
        tip: 'Running low? Restock before you open. An empty shelf means a lost customer.' },
    ];
  },
  openJournal(i = 0) {
    this.jPages = this.journalPages(); this.jPage = i;
    $('#journal').classList.remove('hidden'); Sound.play('page');
    this.renderJournal();
  },
  closeJournal() { Sound.play('click'); $('#journal').classList.add('hidden'); },
  turnPage(d) {
    const n = this.jPage + d; if (n >= this.jPages.length) return this.closeJournal(); if (n < 0) return;
    this.jPage = n; Sound.play('page'); this.renderJournal();
  },
  renderJournal() {
    const p = this.jPages[this.jPage], n = this.jPages.length;
    $('#j-left').innerHTML = `<div class="j-kicker">${p.kicker}</div><div class="j-title">${p.title}</div><div class="j-illus">${p.illus}</div><div class="j-folio">${this.jPage * 2 + 1}</div>`;
    $('#j-right').innerHTML = `<div class="j-text">${p.text}</div><div class="j-tip">${p.tip}</div><div class="j-folio">${this.jPage * 2 + 2}</div>`;
    ['#j-left', '#j-right'].forEach(s => { const el = $(s); el.classList.remove('anim'); void el.offsetWidth; el.classList.add('anim'); });
    $('#j-prev').disabled = this.jPage === 0;
    $('#j-next').textContent = this.jPage === n - 1 ? '✓' : '›';
    $('#j-next').title = this.jPage === n - 1 ? "Done, let's open the shop!" : 'Next page';
    $('#j-dots').innerHTML = this.jPages.map((_, i) => `<button class="${i === this.jPage ? 'on' : ''}" data-i="${i}"></button>`).join('');
    $$('#j-dots button').forEach(b => b.onclick = () => { this.jPage = +b.dataset.i; Sound.play('page'); this.renderJournal(); });
  },
};

addEventListener('DOMContentLoaded', () => Game.boot());
