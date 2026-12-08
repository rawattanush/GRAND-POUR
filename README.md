# The Grand Pour ☕︎

A cosy coffee-shop tycoon set on Rue des Tilleuls, Paris. You've taken over a little café from a retired roaster: brew at the machines on the counter, fill the cup, ring the bell, and keep your regulars happy.

![Gameplay: walking into the café, making an Americano, the shop cabinet and the closing receipt](./docs/media/gameplay.gif)

**▶ Play it:** https://grand-pour.vercel.app/ (desktop, or a phone held sideways)

---

## How to play (60 seconds)

The first time you open a shop, a guided tour shows you around: it points at every part of the screen and explains it (Next, Back or Skip at any time), walks you through making your first espresso by hand, then covers getting paid, prices and closing time. The clock waits until you're done. You can replay it from Shop › Stats. In short:

1. **Read the order.** The customer at the counter says what they want in a speech bubble. The bar under it is their patience.
2. **Take a cup** from the shelf at the bottom (a mug, or an iced cup for cold drinks).
3. **Brew at the machines** on the counter. Tap the grinder, then the espresso machine, for a shot; the kettle for hot water; and so on. Finished things land on the shelf.
4. **Fill the cup** by tapping what's on the shelf. The ticket on the right ticks off each part.
5. **Ring Serve.** You're paid, sometimes with a tip; fast, correct drinks earn stars.
6. **At closing**, read the day's receipt, then restock, upgrade and adjust prices before opening the next day.

Not sure what goes in a drink? The **Recipe Book** (top right) lists every one.

## Features

- Storefront title screen: the sign flips to OPEN and you walk in through the door
- 11 drinks across 8 machines, bought and levelled up as the shop grows
- 7 kinds of customer, each with their own patience, budget, favourite drinks and lines of dialogue
- Set your own prices. A little over the fair price and customers grumble but pay; too much and they walk out. They also notice if you raise a price while they're waiting.
- A daily goal on the chalkboard with a cash bonus
- Closing-day receipt: sales, tips, stock used, rent, highlights and who visited
- No dead ends: rent is waived on a day with no sales and never takes more than half the till, the clock stops if you step away, a neighbour sends a starter crate if the shelves and till are both empty, single servings can be bought when a full pack is out of reach, and the closing screen warns you when prices are driving customers away
- Shop cabinet for inventory, upgrades, menu and prices, customers and stats
- Recipe hints you can turn off, music and sound, and automatic saving in the browser
- Works on desktop and on phones held sideways
- Holiday season, 1–25 December: the café and the storefront dress for Christmas, snow falls outside, the café stays open into the evening (afternoon light fades to dusk, then night, over each shop day), the title street follows your own clock, three holiday drinks join the menu, every customer type has its own holiday lines (with holiday grumbles and walk-outs over prices), the closing screen becomes a garland frame over a late-night café, and holiday music plays. Turn it on, off or leave it on Auto from the title screen or Shop › Stats.

## Controls

| Key   | Action        |
|-------|---------------|
| Space | Serve         |
| X     | Toss the cup  |
| P     | Pause         |
| M     | Cycle sound   |
| F     | Fullscreen    |
| Enter | Next (tour, closing screen, notes) |
| ← / → | Back / Next in the tour |

On touch screens everything is tap to play.

## Documentation

- **[Gameplay guide](docs/GAMEPLAY.md):** every drink, machine, customer, price and rule
- **[Architecture](docs/ARCHITECTURE.md):** how the code is organised and how to change things
- **[Changelog](CHANGELOG.md):** what changed, version by version
- **[Assets](ASSETS.md):** every image and sound the game looks for

## Run locally

No build step: it's plain HTML, CSS and JavaScript. Serve the folder with any static server:

```
python -m http.server 8765
```

Then open http://localhost:8765. Opening `index.html` straight from disk mostly works too, but some browsers block audio and images loaded that way.

## Deploy

The site is static, so any static host works. It's deployed on Vercel as the `grand-pour` project:

```
vercel deploy --prod
```

The holiday music in `assets/audio/xmas/` is licensed for use in the game but not for redistribution, so it isn't in the repository. Deploy from a copy of the repository with those five files added (`title_choir`, `day_jingles`, `day_bells`, `day_elves`, `night_christmas`, all `.mp3`). Without them the game falls back to the normal café music.

## Project structure

```
index.html          the page: scene, HUD, workbench, overlays
css/style.css       all styling and animation
js/data.js          drinks, ingredients, machines, customers, dialogue, prices
js/assets.js        art and audio manifest, image helpers
js/audio.js         music and sound effects, holiday playlist
js/holiday.js       holiday season: Christmas scenery, day-to-night light, snow, twinkles
js/game.js          game loop, customers, brewing, shop, day cycle, tutorial
assets/             backgrounds, characters, machines, UI pieces, audio
docs/               guides and the README gif
tools/              helper scripts used to produce assets
```

## Tech

HTML, CSS and vanilla JavaScript, with no frameworks or dependencies. Fonts are Playfair Display, Josefin Sans, Kalam and Caveat, from Google Fonts. Progress is saved in `localStorage`.
