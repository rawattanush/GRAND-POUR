# The Grand Pour — Asset List

Drop each file into `revamp/assets/<folder>/` with the **exact filename** shown. The game checks for every file when it starts:
- If the file is there, the game uses it.
- If it's missing, the game draws a placeholder.

So you can add art a few files at a time and refresh the page after each batch.

## ⚠️ Before you generate: 3 rules

1. **The background must be really transparent.** Most of your mockups (`assets shop.png`, `stats.png`, `upgrades.png`) have a grey checkerboard painted into the picture. That's fake transparency, and it will show up in the game. Export as PNG with an alpha channel, or run each image through a background remover (remove.bg, Photoshop, etc).
2. **Crop out the AI watermark.** Your current `Base coffee shop.png` has the ✦ sparkle in the bottom-right corner. The game uses that image as a temporary background, so the sparkle shows in-game.
3. **No text inside images**, except the logo. The game draws all labels and numbers itself, and AI-made text comes out garbled (for example "Syup" and "Sask" in `individual assets.png`).

## Style prompt (paste at the start of every prompt)

> Cozy hand-painted 2D game art, warm storybook coffee-shop style, soft cel shading, clean dark-brown outlines, warm browns, cream and brass palette, gentle soft lighting, matches a wooden cafe UI. Single object, centered, full object visible, **transparent background**, no text, no watermark.

---

## 1. Backgrounds — `assets/bg/`

| File | Size | What it is |
|---|---|---|
| `shop.jpg` ✅ *(temporary copy of your Base coffee shop.png)* | **2400×860** (wide 2.8:1) | Main scene. Keep your current layout: window on the left, door with hanging sign around 35–40% from the left, a long **empty** wooden counter whose back edge sits about **53% down** the image, and the espresso machine on the far right. Customers stand behind that counter edge. |
| `title.png` *(optional)* | 1600×900 | Title-screen background: cozy cafe exterior or interior at golden hour. If you skip it, the game blurs `shop.jpg` instead. |
| `counter_front.png` *(optional)* | 2400×860 | The counter only, with everything else transparent. The game lays it over the customers for extra depth. |

## 2. Customers — `assets/customers/` (most important)

> **Update:** the game now supports a male and a female version of each customer type. Name files `<type>_<m|f>_<mood>.png`, for example `student_f_happy.png`. Artist is out of the game for now because there was no usable art for it.
>
> **Still missing or skipped because of flaws:** `office_m_angry` (desk and chair in frame), `tourist_m_angry` (turns into a different, grey-haired man), `jogger_m_angry` and `jogger_f_angry` (different people), any male critic (monocle appears only in the neutral pose), `celebrity_f_neutral` (the happy pose is used for now). Equipment still missing: `espresso.png` and `frother.png` (the sheet had a spoon). Prep still missing: `foam.png`. Also missing: a logo (the sheet says "The Daily Grind"), the steam wisp (white on white, can't be cut out), and a clean full-size shop background without the watermark.


- **Size:** 600×900 transparent PNG.
- **Framing:** waist-up, facing the viewer, head near the top of the image. The counter hides everything below the hips.
- **Count:** 8 characters × 3 moods = **24 files**.
- **Moods:** `neutral` (waiting), `happy` (served), `angry` (wrong drink or waited too long). If you only make `neutral` for now, the game uses it for every mood.

| Key | Character prompt idea |
|---|---|
| `student` | young college student, beanie, hoodie, backpack straps, sleepy but friendly |
| `office` | office worker in a dark suit and red tie, checking a wristwatch, slightly stressed |
| `tourist` | cheerful tourist, straw sun hat, light-blue shirt, camera strap around the neck |
| `retiree` | kind elderly person, round glasses, cardigan, grey hair |
| `artist` | artsy person, beret, paint-splattered apron, purple-tinted hair |
| `jogger` | athletic jogger, headband, red running top, earbuds |
| `critic` | food critic, top hat, monocle, maroon coat, notebook, judging look *(rare)* |
| `celebrity` | glamorous celebrity, sunglasses, gold jacket, fancy hair *(rare)* |

File names follow the pattern `student_neutral.png`, `student_happy.png`, `student_angry.png`, and the same for every other key. All 24:

```
student_neutral  student_happy  student_angry
office_neutral   office_happy   office_angry
tourist_neutral  tourist_happy  tourist_angry
retiree_neutral  retiree_happy  retiree_angry
artist_neutral   artist_happy   artist_angry
jogger_neutral   jogger_happy   jogger_angry
critic_neutral   critic_happy   critic_angry
celebrity_neutral celebrity_happy celebrity_angry
```
**Tip:** generate the neutral image first, then ask for "the same character, now smiling happily" and "the same character, now annoyed, frowning". That keeps all three moods consistent.

## 3. Drinks — `assets/drinks/` (512×512, transparent)

Each drink is shown served, side-on, slightly from above so the top is visible. Hot drinks go in a cream ceramic cup on a saucer. Iced drinks go in a clear plastic cup with a straw.

| File | Description |
|---|---|
| `espresso.png` | small demitasse cup, dark espresso with golden crema |
| `americano.png` | medium cup, dark coffee, thin crema |
| `latte.png` | tall cup, latte art heart on top |
| `cappuccino.png` | cup with a tall foam dome and a dusting of cocoa |
| `flatwhite.png` | smaller cup, glossy microfoam, rosetta latte art |
| `mocha.png` | cup with chocolate drizzle on the foam |
| `vanilla.png` | latte with a small vanilla-pod garnish |
| `macchiato.png` | foam with a caramel crosshatch drizzle |
| `filter.png` | plain mug of black drip coffee |
| `icedcoffee.png` | clear cup, dark coffee, ice cubes, straw |
| `icedlatte.png` | clear cup, coffee-and-milk swirl, ice, straw |
| `empty_cup.png` | empty cream ceramic cup on a saucer |
| `empty_icedcup.png` | empty clear plastic cup with a straw |

When the cup in your hands contains a mix that isn't a menu drink, the game draws the cup and fills it with coloured layers instead.

## 4. Ingredients — `assets/ingredients/` (512×512, transparent)

You already have good versions of these in your mockups. Regenerate them cleanly, with real transparency and no text.

| File | Description |
|---|---|
| `beans.png` | burlap sack overflowing with roasted coffee beans |
| `water.png` | glass pitcher of water with a droplet |
| `milk.png` | glass milk bottle with a blue cap |
| `vanilla.png` | glass syrup bottle, pale golden syrup, vanilla flower on the label |
| `caramel.png` | glass syrup bottle, amber caramel syrup |
| `chocolate.png` | squeeze bottle or jar of chocolate syrup |
| `cup.png` | stack of cream ceramic cups |
| `icedcup.png` | stack of clear plastic cups with lids |

## 5. Prep items — `assets/prep/` (256×256, transparent)

These are the things on the prep tray.

| File | Description |
|---|---|
| `ground.png` | small portafilter or bowl of ground coffee |
| `shot.png` | small glass shot pitcher of espresso with crema |
| `hotwater.png` | small steel kettle pouring, steaming |
| `brewed.png` | glass carafe of drip coffee |
| `steamed.png` | steel milk-frothing pitcher with steaming milk |
| `foam.png` | pitcher overflowing with fluffy white foam |
| `ice.png` | small scoop or bucket of ice cubes |

## 6. Equipment — `assets/equipment/` (512×512, transparent)

| File | Description |
|---|---|
| `grinder.png` | vintage wooden hand coffee grinder with a crank (like in your mockup) |
| `espresso.png` | retro brass-and-chrome espresso machine |
| `kettle.png` | gooseneck steel kettle |
| `steamer.png` | steam wand with a steel pitcher |
| `frother.png` | handheld milk frother whisk |
| `pump.png` | three syrup bottles with pump tops |
| `drip.png` | glass pour-over drip brewer (Chemex style) |
| `icemaker.png` | small retro ice machine or ice bucket |

## 7. Shop upgrade decor — `assets/decor/` (transparent)

Each one appears in the scene once it's bought.

| File | Size | Description |
|---|---|---|
| `decor.png` | 400×400 | potted plants and a cushion grouping (sits on the window ledge, left) |
| `tipjar.png` | 256×300 | glass tip jar with coins and a bill (sits on the counter) |
| `sign.png` | 400×500 | A-frame chalkboard sidewalk sign, chalk doodles, **no words** |
| `bench.png` | 600×340 | small wooden waiting bench |

## 8. UI icons — `assets/ui/` (128×128, transparent)

| File | Description |
|---|---|
| `logo.png` | **"The Grand Pour"** logo (text is fine here), about 1200×450 |
| `icon_coin.png` | gold coin purse or a stack of coins |
| `icon_star.png` / `icon_star_empty.png` | filled gold star / empty outlined star |
| `icon_clock.png` | small wall clock |
| `icon_served.png` | coffee cup |
| `icon_ledger.png` | ledger book (opens the Shop Details panel) |
| `icon_book.png` | open recipe book |
| `icon_sound.png` | brass gramophone or speaker |
| `icon_trash.png` | small bin |
| `icon_lock.png` | brass padlock |
| `order_ticket.png` *(optional)* | 540×520 blank paper order ticket, slightly torn edges. The game writes the text on it. |

## 9. Effects — `assets/fx/` (transparent)

| File | Size | Description |
|---|---|---|
| `steam.png` | 128×256 | a single soft white wisp of steam, curling. The game animates it rising. |
| `coin.png` | 64×64 | gold coin, shown with the "+$4.50" pop-ups |
| `sparkle.png` | 128×128 | golden sparkle burst, for a perfect serve |
| `heart.png` | 128×128 | small warm heart, for a happy customer |
| `anger.png` | 128×128 | cartoon anger mark (💢 style), for an angry customer |

## 10. Audio — `assets/audio/` (MP3, optional)

Every sound already has a synthesized placeholder, so add these whenever you like. Free sources: freesound.org, pixabay.com/sound-effects. You can also make the music with Suno or Udio.

| File | Description |
|---|---|
| `music_loop.mp3` | 1–2 min loopable lo-fi jazz or bossa nova cafe music |
| `cafe_ambience.mp3` | loopable cafe background chatter and cups clinking |
| `click.mp3` | soft wooden UI click |
| `door_bell.mp3` | shop door bell (plays when a customer arrives) |
| `grinder.mp3` | coffee grinder, about 1 s |
| `espresso.mp3` | espresso machine hiss and pour, about 1.5 s |
| `steam.mp3` | milk steaming hiss, about 1 s |
| `pour.mp3` | liquid pouring into a cup |
| `ice.mp3` | ice cubes clinking |
| `ready_ding.mp3` | small bell when a station finishes |
| `cash.mp3` | cash register "cha-ching" |
| `happy.mp3` | short happy jingle |
| `fail.mp3` | soft "womp" for a mistake |
| `day_end.mp3` | short closing-time jingle |

---

## Holiday season (shipped)

These are already in the game. They're listed so the set stays complete if any are redrawn.

| File | Size | Description |
|---|---|---|
| `bg/shop_xmas.jpg` | 2400×1018 | the café dressed for Christmas, winter afternoon light |
| `bg/shop_xmas_dusk.jpg` | 2400×1018 | the same at dusk |
| `bg/shop_xmas_night.jpg` | 2400×1018 | the same at night, lamps and fairy lights lit |
| `bg/shop_xmas_outside_mask.png` | 1600×679 | alpha mask of what's seen through the glass, so snow falls only outside |
| `bg/storefront_xmas.jpg` | 3168×1344 | the storefront with garlands, wreath and snow, fascia lettering cleared |
| `bg/storefront_xmas_dusk.jpg`, `bg/storefront_xmas_night.jpg` | 3168×1344 | the storefront at dusk and at night |
| `ui/xmas_board.png` | 992×909 | garland chalkboard on legs, for the title menu |
| `ui/xmas_eod_frame.png` | 901×775 | closing-screen garland frame over a late-night café (used as a 9-slice) |
| `ui/xmas_eod_plaque.png` | 686×148 | holly brass plaque, blank |
| `ui/xmas_eod_paper.png` | 640×670 | receipt paper with candy canes, blank |
| `ui/xmas_btn_eod_shop.png`, `ui/xmas_btn_eod_report.png` | ~650 wide | festive closing buttons, text painted in |
| `ui/xmas_btn_eod_next.png` | 660×182 | green button with a little tree, blank (the day number is drawn over it) |
| `drinks/viennois.png`, `drinks/chocolat.png`, `drinks/icedginger.png` | | holiday drinks |
| `ingredients/gingerbread.png` | | gingerbread syrup bottle |
| `audio/xmas/*.mp3` | | five holiday tracks; licensed for the game only, so not in the repository (see the README) |

---

## Priority order (if you want to go in batches)

1. **Customers, neutral mood only** (8 images). This gives the biggest visual upgrade.
2. **Clean `shop.jpg`** without the watermark.
3. **Equipment** (8) and **prep items** (7). These fill most of the bottom panel.
4. **Drinks** (13).
5. **Ingredients** (8).
6. Customer happy and angry moods (16).
7. Decor, UI icons, effects, logo, audio.

**Total: 84 images + 14 sounds.** Only batch 1 really matters to make it look like a new game.
