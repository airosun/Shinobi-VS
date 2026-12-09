# Shinobi VS

A 1v1 rock-paper-scissors battler with the Naruto cast. Each turn both players secretly pick **Strike**, their **Ninja Tool**, their **Substitute**, their **Signature move** or their **Secret Technique**.

- Strike beats Ninja Tool · Ninja Tool beats Substitute · Substitute beats Strike. A winning Strike or Ninja Tool deals the shinobi's **ATK**; a winning Substitute counterattacks for **1.5× ATK**. Strike vs Strike is a clash (each side takes half the other's ATK); matching Ninja Tools or Substitutes cancel out.
- Every shinobi has their own Ninja Tool and Substitute (Kunai, Sand Shuriken, Log Substitution, Crow Clone…). Names and looks only: they all work the same.
- **Chakra**: start with 2, +1 per Strike or Ninja Tool, +1 per hit taken. **Substitute costs Chakra**: 1, then 2, then 3… for each one in a row; it resets after a turn without one. Hits taken on a turn you Substitute give no Chakra, so every Substitute costs its full price.
- **Resource**: each shinobi has their own (Shadow Clones, Tomoe, Hundred Seal, Copy Stock, Gates, Sand, Shadow, Crows, Clay, Natural Energy), filled their own way.
- **Signature move**: spends the resource. It counts as Strike, Ninja Tool or Substitute, beats a basic action of its own type, and has its own effect (some rewrite the matchup, like Chidori).
- **Passive**: powers up one basic action.
- **Secret Technique**: needs a full Chakra bar. It always hits; a Substitute halves it (Deidara's C4 Karura can't be halved). You get 1 Chakra back afterwards, so you can Substitute right after.
- Win screen: **Shobu Ari!** (勝負あり). Draw: **Hikiwake!**

Roster: Naruto, Sasuke, Sakura, Kakashi, Rock Lee, Gaara, Shikamaru, Itachi, Deidara, Jiraiya (batch 1); Might Guy, Neji, Tenten, Asuma, Choji, Ino, Kurenai, Kiba, Hinata, Shino (batch 2); Tsunade, Orochimaru, Kabuto, Kisame, Sasori, Pain, Konan, Tobi, Zetsu (batch 3); A, Mei, Ōnoki, Killer Bee, Yugito, Yagura, Rōshi, Han, Utakata, Fū, Obito (War), Madara (batch 4). The old 109-shinobi version is in the git history.

## Run it

```bash
npm install
npm start          # http://localhost:3000
npm test           # CPU-vs-CPU games for every pairing, with win rates
```

## Layout

| Path | What it is |
| --- | --- |
| `data/art.json` | Sprite paths per shinobi |
| `src/engine.js` | Rules and turn resolution (`RULES` holds the global numbers) |
| `src/kits.js` | Every kit: stats, Ninja Tool / Substitute names, resource, Signature, Passive, Secret Technique (text + effects) |
| `src/ai.js` | CPU: one-turn lookahead solved as a zero-sum game |
| `src/view.js` | What each player may see, action buttons, turn reveal |
| `server.js` | Express + Socket.IO: CPU games, rooms, rematches |
| `public/` | Client; sprites in `public/sprites/battle/` (copied from Shinobi Showdown) |

## Shinobi Dex

`/dex` shows every shinobi's art, stats and full kit, with search, filters by Signature type and Passive, and sorting (including by win rate).

## Win rates

`/winrates` is a spreadsheet of every shinobi's win rate (Overall tab) and every matchup (Matchups tab), from CPU-vs-CPU games run each time the server starts, so new shinobi appear after every deploy. **Download** gives a CSV that opens in Excel. `WINRATE_GAMES` (default 20) sets the games per ordered pair.

## Portrait Studio

`/studio` frames every portrait: zoom and focus for each shinobi, separately for each place a portrait appears (battle panel, face icon on reveal cards and the battle report, select card, confirm preview) and separately for transformations. Drag a preview to move the focus, pinch (touch screen or trackpad) or scroll to zoom, then Save. Portraits always use the full, uncropped sprite, so zooming out never hits a cut-off edge; unframed portraits get a default worked out from each sprite's face box (`data/art.json`, shared logic in `public/frame.js`).

- Reading the framing is public; saving needs the studio key (`STUDIO_KEY` env var on Render).
- Framing is stored in Postgres (`DATABASE_URL`, Neon database `shinobi_vs`, table `svs_portraits`), so it survives redeploys. Without `DATABASE_URL` it's kept in memory (local dev).

## Sprites

Sprites come from Shinobi Showdown. Anko's Curse Mark of Heaven has no separate sprite: she keeps her base art with a red-and-black aura. Shinobi in Chakra Charge glow blue.
