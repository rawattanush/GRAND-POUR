# Changelog

What changed in The Grand Pour, newest first. Dates are when each change shipped to https://grand-pour.vercel.app.

## 8 December 2026 — Guided tour

The first-shift tutorial is now a full guided tour for players who've never played a game like this:

- **Look around:** 14 notes, each spotlighting one part of the screen: the till, stars, drinks served, clock, daily goal, door sign, the customer and their bubble, the machines, the shelf, the order ticket, Serve and Toss, Shop and Recipes, and Sound, Pause and Full screen.
- **Your first drink:** the espresso made by hand, one tap at a time, with the note following along.
- **Good to know:** getting paid, setting prices, closing time and following the glow.
- Next, Back and Skip on every reading note (Enter, ← and → on a keyboard), a step counter with the part's name, and a progress line.
- Notes stay on screen on phones held sideways.

## 6 December 2026 — No dead ends

A save can no longer get stuck, whether the player steps away or has a bad run. Details in [Gameplay › No dead ends](docs/GAMEPLAY.md#no-dead-ends).

- Rent is waived on a day with no sales, shown on the receipt as "Rent · waived, no sales" with a "Shop closed — no operating charges" highlight.
- Rent never takes more than half the till, so it can't put the shop in debt.
- Three walk-outs in a row with no input stop the clock behind a "Café paused — are you still there?" note.
- If the shop can't make an espresso and can't afford single servings of what's missing, the boulangerie next door leaves a starter crate (5 cups, 90 g beans, 1 L water), once a day at most.
- Every inventory card has a "just one" link for a single serving at a 50% mark-up.
- When prices drive customers away, the closing screen pins a red warning slip, and the shop button opens Menu & Prices with the refused prices pulsing.

## 6 December 2026 — Café decor

- The Cozy Decor plant sits on the window bar.
- The Chalkboard Sign stands on the pavement right outside the door, seen through the glass, and darkens with the street at night.
- The Waiting Bench (a park bench inside the café) is now **Window Bar Stools**, with the same effect and no sprite. Existing saves keep it.

## 6 December 2026 — Holiday closing screen and dialogue

- The closing screen, in season, is a garland frame around a late-night café with a snowy window, a holly plaque, candy-cane receipt paper and festive buttons.
- Every customer type except the jogger has its own holiday lines: greetings, waiting, perfect and wrong serves, and holiday grumbles and walk-outs over prices. Greetings follow the time of day (Bonjour in the afternoon, Bonsoir after dark).
- The title menu board, normal and holiday, stands on the pavement beside the door instead of covering it or floating above the cobbles.

## 6 December 2026 — Holiday season

- From 1 to 25 December (or set On/Off by hand) the café and the storefront dress for Christmas.
- Each shop day goes from a winter afternoon through dusk to night on a 3 pm–11 pm café clock, without making the day longer. Snow falls outside, the stove flickers and the fairy lights twinkle.
- The title street follows the player's own clock.
- Holiday drinks: Café Viennois, Chocolat Chaud and the Iced Gingerbread Latte, with Gingerbread Syrup.
- Holiday music: a choir on the title screen, jingles by day and a night track after dark.
- The title menu sits on a garland chalkboard.

## 6 December 2026 — Tutorial and documentation

- A first-shift tutorial walks through the first drink, holding the clock until it's done.
- New gameplay gif, README, gameplay guide and architecture guide.
- A tab icon: a cappuccino on the wooden medallion.

## 6 December 2026 — The revamp

The game was rebuilt as a painted Paris café:

- storefront title screen with a walk-in through the door
- 11 drinks, 8 machines on the counter, 7 customer types with their own dialogue
- price reactions: grumble and pay, or refuse and walk out, including mid-order price hikes
- daily goals, a closing-day receipt, and the shop cabinet for inventory, upgrades, menu, customers and stats
- desktop and phone (landscape) support, music and sound, automatic saving

## March 2026 and earlier

The first version of the game: a single `index.html` with uploads and README updates.
