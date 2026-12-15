# Buckillion

A fan-made daily Ohio State word game. Seven prompts, 25 seconds each, the same set for everyone. Rarer answers sink you deeper, from the top of Ohio Stadium down into the steam tunnels.

Fan-made. Not affiliated with The Ohio State University, and not affiliated with krillion.io.

## Play locally

```bash
npm install
npm run dev
```

Open the printed localhost URL. One scored descent is stored in this browser under `localStorage` key `buck:v1`. The day rolls over at midnight in `America/New_York`.

```bash
npm test          # matcher, scoring, schedule, content rules
npm run build     # production build, no env vars
npm run test:e2e  # Playwright, desktop and mobile (needs the build, and Chrome locally)
```

Vercel Hobby can deploy this with the default Next.js settings: `next build`, no environment variables.

## Live facts

Heisman winners, the current head coach, and the latest season record are refreshed from Wikipedia. `data/live.json` is the last good copy, including an `updatedAsOf` date. The game always starts from that file.

- `GET /api/facts` tries Wikipedia again and falls back to `data/live.json` if the fetch fails or fails validation. Vercel caches it for a day. A Hobby cron in `vercel.json` calls that route daily at 13:00 UTC.
- `.github/workflows/refresh.yml` runs the same fetch daily and commits `data/live.json` when it changes, which redeploys the site. A bad fetch does not commit.

```bash
npx tsx scripts/refresh-live.ts
```

Evergreen prompts stay in `scripts/build_content.py`. CollegeFootballData needs an API key, so it is not used.

## Add a prompt

Prompts live in `scripts/build_content.py`. That file is the editable source. `data/prompts.json` and `data/schedule.json` are generated from it.

1. Add a `P(...)` entry. Give it a unique `id`, a `Name ...` question a typical student can answer, a short hint, an `https` source, and exactly one 100-point answer whose first name equals `golden`.
2. Keep points to 10, 15, 30, 60, 85, and 100. Use 15 only for a "Too Clever" answer, the obvious-obscure pick.
3. `names[0]` is the canonical name. The rest are aliases. `scripts/fan_phrases.py` adds the ways fans actually type an answer (`keywords`). Matching strips punctuation and apostrophes, stems simple plurals (`crossing` → `cross`, `ms` → `m`), drops filler words (`the`, `a`, `of`, `out`, `on`, `do`, `we`), and accepts a keyword set when it points at one answer. A near-miss still asks you to confirm. Within one prompt, aliases must not collide after normalization.
4. Put the id in exactly one day inside `SCHEDULE`. Each day is 7 ids, and a prompt should not repeat inside a 6-day cycle.
5. Run `npm run content`, then `npm test`.

Do not add deaths, crimes, or the Mirror Lake jump. Ghost prompts use the building or the legend name.

### Answer shape

```json
{
  "id": "heisman",
  "text": "Name an Ohio State Heisman Trophy winner",
  "hint": "The player. Seven Buckeyes have won it, Archie twice.",
  "source": "https://ohiostatebuckeyes.com",
  "tags": ["football"],
  "golden": "Les Horvath",
  "goldenWhy": "The first Buckeye Heisman, in 1944.",
  "decoys": [{ "names": ["Orlando Pace"], "why": "Two Lombardi trophies. No Heisman." }],
  "answers": [
    { "names": ["Archie Griffin", "Archie"], "points": 10, "sharePct": 22, "note": "" }
  ]
}
```

`sharePct` values are seeded estimates. They are labeled as estimates in The Catch. A later leaderboard can replace them with real counts without changing the match or score types: store `{ puzzleNo, promptId, canonical }` only.

`data/schedule.json` holds `startDate`, `timeZone`, and `sets`. Puzzle 1 is `2026-12-14`. Puzzle number is the count of New York midnights since that date, minimum 1.

## Layout

- `app/` the single-page game, plus the Open Graph image
- `components/` the descent scene and the game state machine
- `lib/` matching, scoring, the New York clock, share text, and `localStorage`
- `data/` generated prompts and the 6-day schedule
- `e2e/` Playwright dives
- `docs/DESIGN.md` theme, tiers, zones, and the prompt list
