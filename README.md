# Shinobi-VS

A 1v1 rock-paper-scissors battler with the Naruto cast (the Shinobi Showdown roster, 109 shinobi). Each turn both players secretly pick **Attack**, **Counter** or **Grab**, their **Special Jutsu**, or their **Secret Technique**.

- Attack beats Grab · Grab beats Counter · Counter beats Attack. A win deals your shinobi's **ATK**. Attack vs Attack is a clash: each side takes half the other's ATK.
- **Chakra**: +1 per basic action, +1 per hit taken. Each shinobi's bar is a different size (8–14).
- **Special Jutsu** (1–3 Chakra) wins and loses like its type, beats a basic action of the same type, and adds its bonus on a win.
- **Secret Technique** (8 Chakra) lands no matter what unless the opponent **Dodges**.
- **Full Chakra**: once per battle, tick Transform with a basic action. Shinobi with a transformation get its Nature, Special Jutsu, Secret Technique and ATK for 4 turns. Everyone else gets **Chakra Charge**: ×1.3 damage for 5 turns.
- **Stars** (1–5) show how strong each shinobi is. The room host (or you, vs CPU) picks the star range allowed.
- Win screen: **Shobu Ari!** (勝負あり). Draw: **Hikiwake!**

## Run it

```bash
npm install
npm start          # http://localhost:3000
npm test           # CPU-vs-CPU smoke test for every shinobi
```

## Layout

| Path | What it is |
| --- | --- |
| `data/kits.json` | Every kit: stats, Nature, Special Jutsu, Secret Technique, full-Chakra mode (kept in sync with the kit sheet) |
| `data/art.json` | Sprite paths per shinobi (base + transformation) |
| `src/engine.js` | Rules and turn resolution (`RULES` holds the global numbers) |
| `src/parse.js` | Reads Special Jutsu / Secret Technique effect text into engine effects |
| `src/kits.js` | Builds every kit; Natures and the few unique effects are written by hand here |
| `src/ai.js` | CPU: one-turn lookahead solved as a zero-sum game |
| `src/view.js` | What each player may see, action buttons, turn reveal |
| `server.js` | Express + Socket.IO: CPU games, rooms, star-tier restrictions, rematches |
| `public/` | Client; sprites in `public/sprites/battle/` (copied from Shinobi Showdown) |

## Sprites

Sprites come from Shinobi Showdown. Two transformations don't have art yet and fall back to the base sprite:

- Naruto (Sage Mode) → Nine-Tails Cloak (Six Tails): add `public/sprites/battle/naruto-sage-mode-six-tails-cloak.png`
- Anko → Curse Mark of Heaven: add a file and set `tf` for `anko` in `data/art.json`
