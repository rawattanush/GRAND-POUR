// ============================================================
//  THE GRAND POUR — game data
//  Everything balance-related lives here so it's easy to tweak.
// ============================================================

// Raw ingredients you buy from the supplier.
const INGREDIENTS = {
  beans:     { name: 'Coffee Beans',    unit: 'g',   start: 500,  pack: 250,  cost: 12.5, emoji: '🫘' },
  water:     { name: 'Water',           unit: 'ml',  start: 5000, pack: 1000, cost: 1.0,  emoji: '💧' },
  milk:      { name: 'Milk',            unit: 'ml',  start: 2000, pack: 1000, cost: 5.0,  emoji: '🥛' },
  vanilla:   { name: 'Vanilla Syrup',   unit: 'ml',  start: 250,  pack: 250,  cost: 5.0,  emoji: '🍯' },
  caramel:   { name: 'Caramel Syrup',   unit: 'ml',  start: 250,  pack: 250,  cost: 5.0,  emoji: '🍮' },
  chocolate: { name: 'Chocolate Syrup', unit: 'ml',  start: 250,  pack: 250,  cost: 6.0,  emoji: '🍫' },
  cup:       { name: 'Ceramic Cups',    unit: 'pcs', start: 40,   pack: 25,   cost: 2.5,  emoji: '☕' },
  icedcup:   { name: 'Iced Cups',       unit: 'pcs', start: 15,   pack: 25,   cost: 3.0,  emoji: '🥤' },
  gingerbread: { name: 'Gingerbread Syrup', unit: 'ml', start: 250, pack: 250, cost: 6.5, emoji: '🍪', holiday: true },
};

// Intermediate products that stations make and that sit on the prep tray.
const PREP = {
  ground:    { name: 'Ground Coffee', emoji: '🟫', layer: null },
  shot:      { name: 'Espresso Shot', emoji: '☕', layer: '#3b2414' },
  hotwater:  { name: 'Hot Water',     emoji: '♨️', layer: '#c9a27a' },
  brewed:    { name: 'Drip Coffee',   emoji: '🫖', layer: '#5a361d' },
  steamed:   { name: 'Steamed Milk',  emoji: '🥛', layer: '#f3e6cf' },
  foam:      { name: 'Milk Foam',     emoji: '☁️', layer: '#fffaf0' },
  ice:       { name: 'Ice',           emoji: '🧊', layer: '#d9f1ff' },
};

// Things added straight to the cup from the condiment rail (no station run needed).
const ADDONS = {
  coldmilk:  { name: 'Cold Milk',   uses: { milk: 150 },     layer: '#fbf4e6', requires: null },
  vanilla:   { name: 'Vanilla',     uses: { vanilla: 30 },   layer: '#e8c77a', requires: 'pump' },
  caramel:   { name: 'Caramel',     uses: { caramel: 30 },   layer: '#c4782a', requires: 'pump' },
  chocolate: { name: 'Chocolate',   uses: { chocolate: 30 }, layer: '#4a2412', requires: 'pump' },
  gingerbread: { name: 'Gingerbread', uses: { gingerbread: 30 }, layer: '#9a4a22', requires: 'pump', holiday: true },
};

// Stations (equipment). Click to run: consumes inputs, after `time` seconds produces output on the tray.
const STATIONS = {
  grinder:  { name: 'Grinder',          time: 3.0, inputs: { beans: 18 },             output: 'ground',  unlockCost: 0 },
  espresso: { name: 'Espresso Machine', time: 5.0, inputs: { ground: 1, water: 36 },  output: 'shot',    unlockCost: 0 },
  kettle:   { name: 'Kettle',           time: 4.0, inputs: { water: 200 },            output: 'hotwater',unlockCost: 0 },
  steamer:  { name: 'Milk Steamer',     time: 4.5, inputs: { milk: 150 },             output: 'steamed', unlockCost: 150 },
  frother:  { name: 'Milk Frother',     time: 4.0, inputs: { milk: 120 },             output: 'foam',    unlockCost: 120 },
  pump:     { name: 'Syrup Pumps',      time: 0,   inputs: {},                        output: null,      unlockCost: 100, passive: true,
              desc: 'Unlocks vanilla, caramel & chocolate on the condiment rail.' },
  drip:     { name: 'Drip Brewer',      time: 8.0, inputs: { ground: 1, water: 300 }, output: 'brewed',  unlockCost: 200 },
  icemaker: { name: 'Ice Maker',        time: 5.0, inputs: { water: 100 },            output: 'ice',     unlockCost: 180 },
};
const MAX_STATION_LEVEL = 5;
const stationTime = (key, level) => STATIONS[key].time * Math.pow(0.8, Math.max(0, level - 1));
const upgradeCost = (level) => Math.round(60 * Math.pow(level, 1.6));

// Final drinks. `cup` is the cup type, `contents` is the exact multiset of things in the cup.
const DRINKS = {
  espresso:   { name: 'Espresso',          price: 3.00, cup: 'cup',     contents: ['shot'] },
  americano:  { name: 'Americano',         price: 3.50, cup: 'cup',     contents: ['shot', 'hotwater'] },
  latte:      { name: 'Latte',             price: 4.50, cup: 'cup',     contents: ['shot', 'steamed'] },
  cappuccino: { name: 'Cappuccino',        price: 4.25, cup: 'cup',     contents: ['shot', 'foam'] },
  flatwhite:  { name: 'Flat White',        price: 4.75, cup: 'cup',     contents: ['shot', 'shot', 'steamed'] },
  mocha:      { name: 'Mocha',             price: 5.00, cup: 'cup',     contents: ['shot', 'chocolate', 'steamed'] },
  vanilla:    { name: 'Vanilla Latte',     price: 5.00, cup: 'cup',     contents: ['shot', 'vanilla', 'steamed'] },
  macchiato:  { name: 'Caramel Macchiato', price: 5.25, cup: 'cup',     contents: ['shot', 'caramel', 'foam'] },
  filter:     { name: 'Filter Coffee',     price: 2.50, cup: 'cup',     contents: ['brewed'] },
  icedcoffee: { name: 'Iced Coffee',       price: 3.75, cup: 'icedcup', contents: ['brewed', 'ice'] },
  icedlatte:  { name: 'Iced Latte',        price: 5.00, cup: 'icedcup', contents: ['shot', 'coldmilk', 'ice'] },
  // holiday specials: on the menu only during the holiday season
  viennois:   { name: 'Café Viennois',     price: 5.50, cup: 'cup',     contents: ['shot', 'shot', 'chocolate', 'foam'], holiday: true },
  chocolat:   { name: 'Chocolat Chaud',    price: 4.75, cup: 'cup',     contents: ['chocolate', 'steamed', 'foam'], holiday: true },
  icedginger: { name: 'Iced Gingerbread Latte', price: 5.75, cup: 'icedcup', contents: ['shot', 'gingerbread', 'coldmilk', 'ice'], holiday: true },
};

// Customer types. patience = seconds; sens = how much above base price they'll still pay (1.2 = +20%).
const CUSTOMERS = {
  student:  { name: 'Student', variants: ['m', 'f'],       patience: 55, sens: 1.05, tips: [0.05, 0.3], favs: ['latte', 'americano', 'icedcoffee', 'filter'],
              look: { skin: '#f1c9a5', hair: '#3a2a1f', shirt: '#4f7cac', acc: 'beanie' },
              blurb: 'Tight budget, survives on lattes. Small tips.' },
  office:   { name: 'Office Worker', variants: ['m', 'f'], patience: 40, sens: 1.25, tips: [0.2, 0.6],  favs: ['espresso', 'americano', 'flatwhite', 'filter'],
              look: { skin: '#e0ac85', hair: '#1f1a17', shirt: '#3b3f4a', acc: 'tie' },
              blurb: 'Always in a rush. Pays well if you are fast.' },
  tourist:  { name: 'Tourist', variants: ['m', 'f'],       patience: 70, sens: 1.35, tips: [0.2, 0.8],  favs: ['cappuccino', 'macchiato', 'mocha', 'vanilla'],
              look: { skin: '#f6d3b8', hair: '#c98b3c', shirt: '#7fc4c9', acc: 'sunhat' },
              blurb: 'Loves sweet, fancy drinks. Happy to splurge.' },
  retiree:  { name: 'Retiree', variants: ['m', 'f'],       patience: 95, sens: 1.0,  tips: [0.1, 0.5],  favs: ['filter', 'espresso', 'cappuccino'],
              look: { skin: '#e9bf9c', hair: '#d8d8d8', shirt: '#8a6a4f', acc: 'glasses' },
              blurb: 'Very patient. Likes the classics.' },
  jogger:   { name: 'Jogger', variants: ['m', 'f'],        patience: 35, sens: 1.1,  tips: [0.1, 0.4],  favs: ['icedlatte', 'icedcoffee', 'americano', 'flatwhite'],
              look: { skin: '#8d5a3b', hair: '#111', shirt: '#e2574c', acc: 'headband' },
              blurb: 'Wants it cold and wants it now.' },
  critic:   { name: 'Food Critic', variants: ['f'],   patience: 80, sens: 1.8,  tips: [0.5, 1.5],  favs: [], special: true, minRep: 2.5, chance: 0.08,
              look: { skin: '#f0c7a0', hair: '#4b3b2b', shirt: '#5b2333', acc: 'monocle' },
              blurb: 'Writes reviews. Perfect drink = big reputation boost. A mistake hurts a lot.' },
  celebrity:{ name: 'Celebrity', variants: ['f'],     patience: 60, sens: 2.5,  tips: [1.5, 3.0],  favs: [], special: true, minRep: 3.5, chance: 0.04,
              look: { skin: '#e7b48f', hair: '#f2d16b', shirt: '#d4af37', acc: 'shades' },
              blurb: 'Huge tips. Rare. Do not keep them waiting.' },
};

// One-off shop upgrades (decor etc).
const SHOP_UPGRADES = {
  decor:   { name: 'Cozy Decor',      cost: 250, desc: 'Plants & cushions. Customers are 25% more patient.' },
  tipjar:  { name: 'Tip Jar',         cost: 120, desc: '+15% chance to receive a tip.' },
  sign:    { name: 'Chalkboard Sign', cost: 300, desc: 'More foot traffic: customers arrive 20% faster.' },
  bench:   { name: 'Window Bar Stools', cost: 200, desc: 'More seats at the window bar: people waiting in line lose patience 35% slower.' },
};

// one serving of each ingredient, sold singly at a 50% mark-up when the shelves are bare and a full pack is out of reach
const SINGLE = { beans: 18, water: 300, milk: 150, vanilla: 30, caramel: 30, chocolate: 30, gingerbread: 30, cup: 1, icedcup: 1 };
const singlePrice = k => Math.max(0.1, Math.ceil(INGREDIENTS[k].cost / INGREDIENTS[k].pack * SINGLE[k] * 1.5 * 20) / 20);
const DAY_LENGTH = 150;   // seconds the shop is open each day
const RENT = 15;          // paid at end of each day

// ============================================================
//  DIALOGUE — Rue des Tilleuls, Le Marais.
//  greet: said with the order · wait: patience running low · happy: perfect serve
//  wrong: wrong drink · grumble: price above fair but bearable (they still pay)
//  refuse: price too high (they walk out)
// ============================================================
const CUSTOMER_LINES = {
  student: {
    greet: ["Bonjour! Pulled an all-nighter, hit me with something strong.", "Salut! Just need enough caffeine to survive my morning lecture.", "Coucou! Same cozy corner by the window, and my usual pick-me-up."],
    wait: ["Ah, désolé, my class starts in ten minutes...", "Still brewing? No rush, just... slightly panicking about attendance."],
    happy: ["Magnifique! My brain is officially awake. Merci!", "C'est trop bon! Best fuel in the neighborhood."],
    wrong: ["Oof, pas tout à fait... I'll still drink it, I'm desperate. Dommage."],
    grumble: ["Whoa, did prices go up? Mon portefeuille is crying...", "Aïe, a bit steep for a student budget. Make it worth every centime!", "Ouch, that hurts my wallet... okay, fine, just one."],
    refuse: ["C'est trop cher! On a student allowance? No way, désolé.", "At these prices I'm going back to instant coffee at the dorm. Au revoir!"],
  },
  office: {
    greet: ["Bonjour! Quick stop before my 9 AM meeting. Make it crisp.", "Salut, bon courage with the rush! Let's get my order rolling.", "Bonjour. No small talk today, just precision in a cup."],
    wait: ["Excusez-moi, I'm a little pressed for time. Un peu pressé!", "Checking my watch here... the metro won't wait for me."],
    happy: ["Parfait! Fast, clean, and spot-on. À demain!", "Très bien! You just saved my morning schedule. Merci beaucoup."],
    wrong: ["Non, non... that's not what I ordered. Really slowing me down today."],
    grumble: ["Prices jumped since yesterday, eh? It better be fast at this rate.", "Un peu cher for a grab-and-go, but I've no time to walk elsewhere.", "Inflation hit Le Marais overnight? Fine, ring it up."],
    refuse: ["Non merci. I'm not paying luxury prices for a commuter cup.", "Way overpriced for a quick stop. I'll grab one near the office instead."],
  },
  retiree: {
    greet: ["Bonjour, mon ami! Lovely morning light through the windows today.", "Ah, le café smells wonderful as always. Take your time, do it right.", "Salut! Let's see if you've kept the old master's touch alive."],
    wait: ["Hmm, even a patient soul wonders if the kettle's gone cold...", "Take care not to let the shot sit too long, eh?"],
    happy: ["Ah, délicieux! Just like the old days, maybe even better. Bravo!", "Merveilleux. You have real respect for the craft, merci."],
    wrong: ["Dommage... the old owner would have started this one over."],
    grumble: ["Mon Dieu, prices aren't what they used to be! Still, good coffee is worth it.", "A little pricey today, mon ami. Don't forget your loyal regulars!", "Hmph, boulevard prices on a quiet side street... all right, pour me one."],
    refuse: ["Sacré bleu! The old owner would never charge that much. Dommage...", "At that price, I'll brew my own at home. À plus tard."],
  },
  tourist: {
    greet: ["Bon-jour! Did I say that right? We heard this spot is a hidden gem!", "Excusez-moi! Can I get something classic, very Parisian?", "Salut! Walking all morning, need a break and something delicious!"],
    wait: ["Uh, pardon? Just making sure our order didn't get lost!", "We have a museum slot soon, hope it's almost ready!"],
    happy: ["Incroyable! Best coffee of our entire trip. Merci, merci!", "Ooh, c'est super bon! Taking a photo before I even sip!"],
    wrong: ["Oh... I don't think this is what we asked for, désolé..."],
    grumble: ["Ooh, Paris really is expensive, huh? Oh well, we're on vacation!", "Wait, let me convert that... okay, pricey, but let's do it!", "A bit steep, mais c'est Paris! One order, please."],
    refuse: ["Whoa, is this a tourist trap? No thanks, let's try the next street!", "Désolé, that's way over our daily budget. We'll pass!"],
  },
  jogger: {
    greet: ["Bonjour! Just ran the whole Marais loop. Something cold, vite!", "Salut! Quick refuel, then back to my run.", "Coucou! Ten kilometres done, I've earned this one."],
    wait: ["Mon cardio is cooling down over here...", "I'm losing my pace standing still, allez allez!"],
    happy: ["Parfait! Back on the road. À bientôt!", "Super! That's my second wind right there. Merci!"],
    wrong: ["Non... that's not my post-run fix. Dommage."],
    grumble: ["Pricier than my running shoes, almost! Okay, just this once.", "Hmm, steep... but I've burned the calories, go on."],
    refuse: ["Non merci, that's more than my gym membership! Au revoir.", "Too rich for a quick refuel. I'll grab water at the fountain."],
  },
  critic: {
    greet: ["Bonjour. Word around Le Marais says this counter is under new hands.", "Let's keep it simple. Simplicity reveals everything about a barista.", "Bonsoir. Surprise me with proper balance. No shortcuts."],
    wait: ["Pacing is part of hospitality, you know...", "Hmm. A slow bar dulls the aroma."],
    happy: ["Formidable. Clean extraction, balanced texture. You've earned it.", "Très impressionnant. Expect a glowing mention in Friday's column."],
    wrong: ["Inacceptable. Sloppy ratios. This café still has a long way to go."],
    grumble: ["Bold pricing for your current reputation. Let's see if the cup backs it up.", "Ambitious rates... perfection is no longer optional at this price.", "Top-tier rates already? You've raised the stakes on yourself."],
    refuse: ["Ridicule. You don't have the stars to justify those prices yet.", "Fine-dining rates without the craft. Au revoir."],
  },
  celebrity: {
    greet: ["Bonjour. Keep it low-key, s'il vous plaît. Just here for the best cup in town.", "Salut, darling. A friend on set swore by this place, don't let me down.", "Coucou! Need something indulgent before my next shoot."],
    wait: ["Chéri, my driver is double-parked outside...", "Let's pick up the pace a tiny bit, oui?"],
    happy: ["Sublime! Worth every bit of the hype. Keep the change, merci!", "C'est magnifique! I'm bringing the whole crew here next week."],
    wrong: ["Quelle déception... definitely not worth sneaking out for."],
    grumble: ["Ooh, boutique pricing now? Cute, as long as it's fabulous.", "Pricey, darling, but quality never comes cheap. Go ahead."],
    refuse: ["Chéri, even I know when I'm being overcharged. Pass."],
  },
};
const lineFor = (type, kind) => (typeof Holiday !== 'undefined' && Holiday.lines(type, kind)) || pick((CUSTOMER_LINES[type] || CUSTOMER_LINES.student)[kind] || CUSTOMER_LINES.student[kind]);
