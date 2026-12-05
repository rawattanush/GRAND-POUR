# The Grand Pour ☕︎

A cosy coffee-shop tycoon set on Rue des Tilleuls, Paris. Brew at the machines on the counter, fill the cup, ring the bell, and keep your regulars happy.

Live Demo: https://grand-pour.vercel.app/

Repository: https://github.com/rawattanush/GRAND-POUR

---

## Overview

You take over a little Paris café from a retired roaster. Customers queue at the counter and say what they want; you grind and pull shots, steam milk, add syrups and ice, then serve before their patience runs out. Each day ends with a closing receipt, and the money goes into restocking, new machines and a better shop.

The game started as a quick single-file prototype and has since been rebuilt with painted art, a proper day loop and a cleaner code layout.

---

## Key Features

* Storefront title screen: the door sign flips to OPEN and the camera pushes in through the door
* A counter of eight machines (grinder, espresso, kettle, steamer, frother, syrup pumps, drip brewer, ice maker), bought and levelled up over time
* Seven customer types with their own dialogue, patience and spending
* Your prices, your call: a little over fair and customers grumble and pay, too much and they walk out (they also notice a hike made while they wait)
* A daily goal on the chalkboard, with a cash bonus
* Closing-day receipt with sales, tips, stock used, rent and highlights
* Shop cabinet for inventory, upgrades, menu prices, customers and stats, plus a recipe book
* Optional recipe hints, music and sound effects, and saving in the browser (localStorage)
* Plays on desktop and on phones held sideways

---

## Controls

| Key   | Action           |
|-------|------------------|
| Space | Serve            |
| X     | Toss the cup     |
| P     | Pause            |
| M     | Cycle sound      |
| F     | Fullscreen       |

On touch screens everything is tap to play.

---

## Tech Stack

* HTML, CSS and vanilla JavaScript, no build step
* Painted art assets (see `ASSETS.md`)
* Web Audio for music and sound effects

---

## Run Locally

```
python -m http.server 8765
```

Then open http://localhost:8765.

---

## Project Structure

```
index.html        page and layout
css/style.css     all styling and animation
js/data.js        drinks, ingredients, machines, customers, dialogue
js/assets.js      art and audio manifest
js/audio.js       music and sound
js/game.js        game loop, customers, shop, day cycle
assets/           backgrounds, characters, machines, UI, audio
```
