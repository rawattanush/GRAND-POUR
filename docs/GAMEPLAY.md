# Gameplay guide

Everything the game does, with the actual numbers from `js/data.js`.

- [The day](#the-day)
- [Making drinks](#making-drinks)
- [Drinks](#drinks)
- [Machines](#machines)
- [Customers](#customers)
- [Prices](#prices)
- [Money and stock](#money-and-stock)
- [Reputation](#reputation)
- [Daily goal](#daily-goal)
- [Shop upgrades](#shop-upgrades)
- [Closing time](#closing-time)
- [Settings and saving](#settings-and-saving)

---

## The day

- A day lasts **150 seconds** of play. The clock is at the top right.
- Customers arrive every 9 to 15 seconds or so, faster with more stars and with the Chalkboard Sign. Up to three can queue at once.
- When the clock runs out the sign flips to CLOSED. Nobody new comes in, but you finish serving whoever is in line.
- Once the last customer leaves, **rent of $15** is paid and the closing receipt appears.
- You start with **$100**, 1.5 stars, and the grinder, espresso machine and kettle.

## Making drinks

1. **Cup.** Tap a mug or an iced cup on the shelf. If you tap an ingredient first, the right cup is picked for you.
2. **Machines** on the counter turn stock into parts. Each takes a few seconds, and each can queue up to three batches. Finished parts wait on the shelf.
3. **Fill.** Tap a finished part on the shelf to pour it in. Cold milk and syrups go straight in from the shelf, with no machine needed. Order doesn't matter, and a cup holds four things.
4. **Serve** with the bell (Space). If the cup isn't the order, the customer is upset and you lose stars, so toss a wrong cup (X) instead.

With **recipe hints** on (the default), the ticket lists what's missing, and the machines and shelf items you need next glow. With hints off, you work from the Recipe Book.

## Drinks

| Drink | Fair price | Cup | What goes in | Needs |
|---|---|---|---|---|
| Espresso | $3.00 | Mug | Espresso shot | Grinder, Espresso Machine |
| Americano | $3.50 | Mug | Espresso shot, hot water | Grinder, Espresso Machine, Kettle |
| Latte | $4.50 | Mug | Espresso shot, steamed milk | Grinder, Espresso Machine, Milk Steamer |
| Cappuccino | $4.25 | Mug | Espresso shot, milk foam | Grinder, Espresso Machine, Milk Frother |
| Flat White | $4.75 | Mug | 2 espresso shots, steamed milk | Grinder, Espresso Machine, Milk Steamer |
| Mocha | $5.00 | Mug | Espresso shot, chocolate, steamed milk | Grinder, Espresso Machine, Milk Steamer, Syrup Pumps |
| Vanilla Latte | $5.00 | Mug | Espresso shot, vanilla, steamed milk | Grinder, Espresso Machine, Milk Steamer, Syrup Pumps |
| Caramel Macchiato | $5.25 | Mug | Espresso shot, caramel, milk foam | Grinder, Espresso Machine, Milk Frother, Syrup Pumps |
| Filter Coffee | $2.50 | Mug | Drip coffee | Grinder, Drip Brewer |
| Iced Coffee | $3.75 | Iced cup | Drip coffee, ice | Grinder, Drip Brewer, Ice Maker |
| Iced Latte | $5.00 | Iced cup | Espresso shot, cold milk, ice | Grinder, Espresso Machine, Ice Maker |

### Holiday specials (holiday season only)

| Drink | Price | Cup | In the cup | Machines |
|---|---|---|---|---|
| Café Viennois | $5.50 | Mug | 2× espresso shot, chocolate, milk foam | Grinder, Espresso Machine, Syrup Pumps, Milk Frother |
| Chocolat Chaud | $4.75 | Mug | Chocolate, steamed milk, milk foam | Syrup Pumps, Milk Steamer, Milk Frother |
| Iced Gingerbread Latte | $5.75 | Iced cup | Espresso shot, gingerbread syrup, cold milk, ice | Grinder, Espresso Machine, Syrup Pumps, Ice Maker |

During the season about a third of customers ask for a special (once you have the machines for one), and Gingerbread Syrup appears on the condiment rail and in the inventory.

Customers only order drinks your machines can make.

## Machines

| Machine | Makes | Uses | Time (level 1) | Cost to unlock |
|---|---|---|---|---|
| Grinder | Ground coffee | 18 g beans | 3.0 s | owned |
| Espresso Machine | Espresso shot | 1 ground coffee, 36 ml water | 5.0 s | owned |
| Kettle | Hot water | 200 ml water | 4.0 s | owned |
| Milk Steamer | Steamed milk | 150 ml milk | 4.5 s | $150 |
| Milk Frother | Milk foam | 120 ml milk | 4.0 s | $120 |
| Syrup Pumps | unlocks vanilla, caramel, chocolate | (30 ml per pump) | instant | $100 |
| Drip Brewer | Drip coffee | 1 ground coffee, 300 ml water | 8.0 s | $200 |
| Ice Maker | Ice | 100 ml water | 5.0 s | $180 |

Locked machines sit on the counter with their price tag. Tap one, or use Shop › Upgrades, to buy it.

**Levels.** Each machine goes up to level 5, and every level makes it 20% faster. Upgrades cost $60 (to level 2), $182 (to 3), $349 (to 4) and $551 (to 5).

## Customers

| Customer | Patience | Will pay | Tips | Usually orders |
|---|---|---|---|---|
| Student | 55 | up to 5% over fair | 5–30% | Latte, Americano, Iced Coffee, Filter |
| Office Worker | 40 | up to 25% over | 20–60% | Espresso, Americano, Flat White, Filter |
| Tourist | 70 | up to 35% over | 20–80% | Cappuccino, Caramel Macchiato, Mocha, Vanilla Latte |
| Retiree | 95 | fair price only | 10–50% | Filter, Espresso, Cappuccino |
| Jogger | 35 | up to 10% over | 10–40% | Iced Latte, Iced Coffee, Americano, Flat White |
| Food Critic | 80 | up to 80% over | 50–150% | anything (appears from 2.5 stars) |
| Celebrity | 60 | up to 150% over | 150–300% | anything (appears from 3.5 stars) |

- Patience counts down while a customer waits. The one at the counter loses it fastest, and people further back in line lose it more slowly.
- Customers order one of their favourites about three times in four, if you can make it.
- Each type has its own greetings, impatient lines, thank-yous and complaints.

## Prices

You set every drink's price in Shop › Menu & Prices. Each drink has a **fair price** (the table above) and each customer type has a limit (the "will pay" column).

- **At or under fair:** they're happy.
- **Over fair, within their limit:** they grumble but pay. They'll be a little less patient and less likely to tip.
- **Over their limit:** they refuse and walk out, and you lose a few stars.
- **Raised while they're waiting:** they react the moment you close the menu. A small raise gets a grumble; a big one gets "Quoi?! It was $X a minute ago!" and a walk-out. They only ever pay the price they were quoted, so a cut is passed on and a hike isn't.

## Money and stock

- **Income:** the drink's price, plus a tip. The tip chance is 30%, +25% for a perfect serve, +15% with the Tip Jar, and −25% if they grumbled.
- **A perfect serve** is a correct drink handed over before the customer's patience drops below half.
- **Stock:** restock in Shop › Inventory, one pack at a time or five.

| Stock | Pack | Price | You start with |
|---|---|---|---|
| Coffee beans | 250 g | $12.50 | 500 g |
| Water | 1000 ml | $1.00 | 5000 ml |
| Milk | 1000 ml | $5.00 | 2000 ml |
| Vanilla syrup | 250 ml | $5.00 | 250 ml |
| Caramel syrup | 250 ml | $5.00 | 250 ml |
| Chocolate syrup | 250 ml | $6.00 | 250 ml |
| Ceramic cups | 25 | $2.50 | 40 |
| Iced cups | 25 | $3.00 | 15 |

## Reputation

Stars run from 0.5 to 5 and set how often customers come, and whether the Critic and the Celebrity turn up.

| What happened | Stars |
|---|---|
| Perfect serve | +0.12 (Critic: +0.6) |
| Correct but slow | +0.06 (Critic: +0.2) |
| Wrong drink | −0.35 (Critic: −1.0) |
| Walked out waiting | −0.25 (Critic: −0.6) |
| Refused the price | −0.1, or −0.2 after a mid-order hike (Critic: −0.5) |

## Daily goal

The chalkboard in the window sets one goal each morning. Meet it before closing for a cash bonus, paid straight away. The bonus is $11 on day 1 and grows by $3 a day, up to $40.

| Goal | Example |
|---|---|
| Serve N drinks | Serve 5 drinks before closing (always the day-1 goal) |
| Take $X in sales | Take $30.00 in sales today |
| N perfect serves | 4 perfect serves |
| Collect $X in tips | Collect $9.00 in tips |
| Serve N of one drink | Serve 3 Lattes (only drinks you can make) |
| Nobody walks out | from day 3; checked at closing; +$5 extra |

Goals get bigger as the days go on, and the same kind never comes up two days running.

## Shop upgrades

| Upgrade | Cost | Effect |
|---|---|---|
| Tip Jar | $120 | +15% chance of a tip |
| Waiting Bench | $200 | people in line lose patience 35% slower |
| Cozy Decor | $250 | customers are 25% more patient |
| Chalkboard Sign | $300 | customers arrive 20% faster |

## Closing time

The closing screen shows:

- **Receipt:** drinks served, walk-outs, sales, tips, the goal bonus, money spent, rent, the stock used today with its cost, profit on drinks sold, net for the day, and cash in the till.
- **Today's highlights:** the goal, best day yet, no walk-outs, perfect serves, a full tip jar, first-time visitors, and how your stars moved.
- **Who stopped by:** each customer type and how many came.

From here you can go to the shop to restock and upgrade, see the full stats, or open the next day (Enter).

## Holiday season

From 1 to 25 December (or whenever it's set to On in Shop › Stats or with the Noël button on the title screen) the café is decorated for Christmas. Each shop day runs from 3 pm to 11 pm on the café clock: the light goes from a winter afternoon through dusk to night while you work, without making the day any longer. Snow falls outside the windows, the wood stove flickers and the fairy lights twinkle. On the title screen the street is lit for the time on your own clock. Some customers have holiday lines, and after dark they say bonsoir.

## Settings and saving

- **Recipe hints:** Shop › Stats. With hints off, the ticket shows only the order and what's in your cup, and nothing glows.
- **Replay tutorial:** Shop › Stats.
- **Sound:** the music button cycles between music and effects, effects only, and muted (M).
- **Saving** is automatic: every minute, at closing and when you leave the tab. There are also Save and Load buttons in Shop › Stats. Saves live in your browser (`localStorage`, key `grandpour_v2`), so they don't carry over to other browsers or devices.
- **Phones:** play with the phone held sideways. Held upright, the game pauses and asks you to turn it.
