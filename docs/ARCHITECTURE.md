# Architecture

The Grand Pour is a static site: one HTML page, one stylesheet, four scripts and a folder of art. There's no framework and no build step.

## Files

| File | Role |
|---|---|
| `index.html` | All markup: title screen, café scene, HUD, workbench, tutorial, closing screen, modal, journal |
| `css/style.css` | Layout, art placement, animation. Later sections override earlier ones; each starts with a banner comment. |
| `js/data.js` | Pure data and small helpers: `INGREDIENTS`, `PREP`, `ADDONS`, `STATIONS`, `DRINKS`, `CUSTOMERS`, `SHOP_UPGRADES`, `CUSTOMER_LINES`, `SINGLE` (one serving of each ingredient), constants (`DAY_LENGTH`, `RENT`, `MAX_STATION_LEVEL`), `stationTime()`, `upgradeCost()`, `singlePrice()`, `lineFor()` (asks `Holiday.lines()` first) |
| `js/assets.js` | `ASSET_MANIFEST` / `AUDIO_MANIFEST` and the `Art` helper (`Art.img`, `Art.drink`, `Art.customer`, `Art.equipment` and so on), with emoji fallbacks if an image is missing |
| `js/audio.js` | `Sound`: loads the clips, plays effects, runs the music, and handles the sound modes |
| `js/holiday.js` | `Holiday`: the season (auto 1–25 Dec / on / off, kept in `localStorage`), the Christmas background layers and their afternoon → dusk → night crossfade (`scene(t)` from the shop clock, `titleClock()` from the real one), snow (`Snow`), frost, twinkle glints over the painted bulbs (`BULBS`), holiday dialogue (`HOLIDAY_CUSTOMER_LINES`, `lines()`, `line()`, `evening()`) |
| `js/game.js` | `Game`: state, the loop, all rendering and all rules |

Scripts load in that order and share globals.

## The stage

Everything is laid out on a fixed **1600 × 900** stage (`#stage`). `Game.fit()` scales it to the window (or `visualViewport` on phones), letterboxed and centred. Every pixel value in the CSS and in `js/game.js` is in stage pixels.

- The café scene (`#scene`) is the top 660 px. The workbench (`#work`) is the bottom 240 px.
- The background `assets/bg/shop.jpg` is 2400 px wide, drawn at 2/3 scale. Its features (the counter, the door, the shelves) line up with the positions in `RIG_POS`, `QUEUE_X` and the decor positions in `game.js`.

## State

`Game.s` holds the whole save:

```
money, rep, day, dayTime, open
inv        stock on the shelves (beans, milk, cups…)
prep       finished parts waiting on the shelf (ground, shot, steamed…)
stations   { unlocked, level } per machine
prices     current menu price per drink
upgrades   shop upgrades owned
discovered customer types met
queue      customers in line (not saved)
cup        { type, contents } on the counter
stats      all-time totals (including rescues, the number of starter crates)
today      this day's totals: served, earned, tips, walkouts, spent, perfect, bonus, cogs, types, drinks, newFaces, repStart,
           plus rent and rentNote ('waived' | 'capped' | ''), priceWalkouts, rescued
goal       today's chalkboard goal
hints, tutorialDone
```

`save()` writes it to `localStorage` under `grandpour_v2`. `load()` merges a save over `fresh()`, so saves made before a new field existed still load.

`Game.jobs` (not saved) holds each machine's running batch: `{ t, total, queue }`.

## The loop

`loop()` runs on `requestAnimationFrame`. It calls `tick(dt)` unless the game is paused, or the notice, a modal, the journal or the title screen is open. The closing screen needs no check: by then the shop is closed and the queue is empty. While the tutorial runs, it also keeps the spotlight positioned.

`tick(dt)`:

1. Advances the day clock and spawns customers. Both are held while the tutorial runs. Every two seconds while open it calls `rescue()`. At `DAY_LENGTH` it closes the shop, and when the queue empties it calls `endDay()`.
2. Drains each customer's patience (front of the line fastest) and walks them out at zero.
3. Advances machine batches. A finished batch adds one to `prep` and dings.
4. Calls `updateLive()` for the patience bars, progress bars and clock.

## Rendering

Rendering is plain DOM. Each `render*()` writes HTML for one area, usually skipping the write when nothing changed (a `data-key` holds the last HTML):

| Function | Area |
|---|---|
| `renderHUD()` | money, stars, day, served, and the goal board |
| `renderStations()` | machines on the counter (`#rigs`) |
| `renderTray()` | the workbench shelf (`#addgrid`) |
| `renderCup()` / `renderTicket()` | the cup on the counter and the order ticket |
| `renderCustomers()` | the people in line and their bubbles |
| `renderGoal()` | the chalkboard |
| `renderAll()` | all of the above |

Clicks are wired once in `bind()`, and by delegation for re-rendered lists.

## Rules, by feature

| Feature | Where |
|---|---|
| Spawning, orders, favourites | `spawnCustomer()`, `availableDrinks()` |
| Brewing | `runStation()`, `unlockStation()`, `upgradeStation()` |
| Filling the cup | `pickCup()`, `addToCup()`, `addAddon()`, `trashCup()`, `matchDrink()` |
| Serving, tips, reputation | `serve()`, `earn()`, `changeRep()` |
| Price reactions | `priceTier()`, `grumble()`, `refusePrice()`, `repriced()`, `checkPriceChanges()` |
| Hints | `missingForOrder()`, `neededStations()` |
| Daily goal | `newGoal()`, `goalText()`, `goalProgress()`, `checkGoal()` |
| Closing | `endDay()`, `showClosing()`, `nextDay()` |
| Rent | `rentDue()`: 0 with no sales, else `min(RENT, half the till)` |
| Stepping away | `touch()` (any pointerdown or keydown resets the count), `idleWalkout()` (called from `walkout()` and `refusePrice()`; on the third in a row it shows the notice) |
| Starter crate | `canBrew()`, `rescue()` (from `nextDay()` and `tick()`) |
| Pinned notice | `notice(title, html, button, then)`: the `#notice` overlay used by the AFK pause and the crate; it freezes the loop while open |
| Single servings | the `data-single` buttons in `tab_inventory()` / `bind_inventory()` |
| Price warning | `today.priceWalkouts` (counted in `refusePrice()`), the `.warn-slip` note in `showClosing()`, the shop button routing to `menu` |
| Shop cabinet | `openShop()`, `tab_*()` builders, `bind_*()` handlers |
| First-shift tutorial | `startTutorial()`, `tutSteps()`, `tutUpdate()`, `endTutorial()` |
| Title and walk-in | `titleDecor()`, `enterShop()` |
| Phones | `fit()`, `goLandscape()`, the portrait check in `boot()` and `start()` |

## The holiday season

`Holiday.on` gates everything seasonal. Drinks, add-ons and ingredients marked `holiday: true` in `data.js` are filtered through `inSeason()` in `game.js`, so they only show and only get ordered while the season is on. The café and storefront layers are built once, on first use, and crossfade through CSS variables `--dusk` and `--night`. Snow behind the café glass is masked with `assets/bg/shop_xmas_outside_mask.png`. `lineFor()` in `data.js` asks `Holiday.lines(type, kind)` first: in season it returns one of that type's lines from `HOLIDAY_CUSTOMER_LINES` 85% of the time, dropping *Bonjour* greetings after dark (`n > .5`) and *Bonsoir* ones in early afternoon (`n < .3`), or `null` to fall back to `CUSTOMER_LINES`. The closing screen swaps its art under `html.holiday` in CSS (frame, plaque, paper), and `showClosing()` swaps the three button images to their `xmas_` versions. The holiday music (`assets/audio/xmas/`) streams through `<audio>` elements into the music bus as a crossfading playlist. Those files are licensed for use in the game but not for redistribution, so they are git-ignored and added at deploy time. Without them, the normal café loop plays.

## The tutorial

The tutorial is a guided tour of 24 steps in three parts, each labelled on the note with a progress line:

1. **Look around** (14 reading steps): a welcome, then the till, stars, drinks served, clock, daily goal, door sign, the first customer and their bubble, the machines, the shelf, the order ticket, Serve and Toss, Shop and Recipes, and Sound, Pause and Full screen.
2. **Your first drink** (an intro, then 5 action steps): take a mug (or toss a wrong cup first), grind, pull a shot, pour it in, ring Serve.
3. **Good to know** (4 reading steps): getting paid, prices, closing time, and following the glow.

`tutSteps()` returns the steps, rebuilt from the current state every frame so titles follow what's happening ("Grinding…", "Pulling the shot…"). Reading steps have `read: true` and wait for **Next** (Enter or →); **Back** (←) returns to the previous reading step; **Skip tutorial** ends it at any point. Action steps have a `done()` test. `tutUpdate()` moves on when `done()` passes, and steps back if an earlier action is undone (for example, the cup was tossed).

A step's `target` is a selector (every match is ringed, so `#rigs .st-art` rings all the machines), a function returning one element, or a list of either (the HUD buttons). With no target the whole café dims and the note sits in the middle. The ring (`.tut-ring`, a big box-shadow that dims everything else) is fitted around the targets, and the note goes below them, above, or to the side, whichever fits. While the tour runs, the clock, arrivals and patience are held, and the safety net (AFK pause, starter crate) is off. The first customer always orders an espresso, since that's the shortest drink.

## Common changes

- **Add a drink:** add it to `DRINKS` in `data.js`, using parts from `PREP`/`ADDONS`. Add its art to `assets/drinks/` and to `ASSET_MANIFEST`. Customers will order it once the machines it needs are owned.
- **Add a customer type:** add it to `CUSTOMERS` and `CUSTOMER_LINES`, with portraits in `assets/customers/` (`<type>_<variant>_<mood>.png`).
- **Tune difficulty:** `DAY_LENGTH`, `RENT`, `spawnDelay()`, customer `patience`/`sens`, and the numbers in `newGoal()`.
- **Move something in the scene:** positions are stage pixels, in `RIG_POS`, `QUEUE_X` and the `pos` table in `renderDecor()` in `game.js`, or in the matching CSS. An upgrade left out of that table has no sprite (Window Bar Stools).
- **Tune the safety net:** the rent cap and waiver in `rentDue()`, the AFK threshold (3) in `idleWalkout()`, the crate contents in `rescue()`, the serving sizes in `SINGLE` and the mark-up in `singlePrice()`.
- **Add holiday lines:** add to `HOLIDAY_CUSTOMER_LINES` in `holiday.js`, keyed by customer type and then by `greet`, `wait`, `happy`, `wrong`, `grumble` or `refuse`.

## Assets

Art was painted as sheets and cut into the PNGs under `assets/`. `ASSETS.md` lists every file the game looks for. `tools/make_audio.py` produced the sound effects.
