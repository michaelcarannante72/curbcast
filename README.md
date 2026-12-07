# CurbCast

A clickable web app that helps NYC drivers pick where to park in Kingsbridge, Bronx, before they circle the block.

## Stack

- Next.js 16 (App Router) + TypeScript + Tailwind CSS
- MapLibre GL with free OpenStreetMap tiles (no paid map key)
- Runs with `npm install && npm run dev`

## Data Sources

All data is a **static snapshot** for Kingsbridge and Marble Hill only. NYC publishes no live parking data.

| Dataset | Source | Notes |
|---------|--------|-------|
| On-street parking meters (Bronx) | NYC Open Data: `pp3a-9ypv` | Locations, DOT rate zones, hours, time limits |
| Parking regulation signs | NYC Open Data: `5rq2-4hqu` | Matched by street and cross street |
| Precinct 50 parking summonses | NYC Open Data: `nc67-uf89` | Recent fiscal years, ticket history |

**Fetch script:** `npm run fetch-data` pulls fresh data into `data/kingsbridge.json`. If a dataset can't be fetched (API unavailable, rate limited, or schema changed), the script falls back to illustrative sample data shaped like the real schema and labels it `illustrative: true` in the metadata.

## How the Estimate Works

Each block gets a **score (0–100)** based on:

1. **Meter count** (+5 per meter) — more meters = more spots
2. **Ticket history** — high summons count (-20), moderate (-10), low (+5), none (+10)
3. **Time of day** — peak metered hours on weekdays (-15), metered hours (-5), outside metered hours (+15)
4. **Street cleaning tickets** — frequent street cleaning violations (-10)

**Labels:**
- **Likely open** (green) — score ≥ 65
- **Usually busy** (red) — score ≤ 35
- **Mixed** (amber) — 36–64

> **Disclaimer shown on the map:** "Estimates from time of day and ticket history, not live counts."

## Click Path

1. **Map** — Kingsbridge loads with colored blocks and the disclaimer
2. **Block detail** — Tap a block; a sheet shows rate, meter hours, time limit, sign rules, and a short "why" for the estimate
3. **Destination + arrival** — Enter a destination or tap "Near me" (fixed demo pin at Broadway & W 232nd St), plus an arrival time
4. **Ranked results** — Tap "Park here"; rank 3 nearby blocks by likely-open score, cost, and walk time; highlight the top pick
5. **Top pick** — Walk time, cost for the stay, and rules to watch (street cleaning, time limit)

## Development

```bash
npm install
npm run fetch-data   # optional: refresh data/kingsbridge.json
npm run dev
```

Open http://localhost:3000

## Project Structure

```
src/
  app/
    page.tsx           # Main page with step orchestration
    layout.tsx         # Root layout
    globals.css        # Tailwind + global styles
  components/
    Map.tsx            # MapLibre GL map with colored block polygons
    BottomSheet.tsx    # Step 1-2: block details
    DestinationInput.tsx # Step 2: destination + arrival time
    ResultsSheet.tsx   # Step 3-4: ranked blocks
    TopPickSheet.tsx   # Step 5: top pick details
  lib/
    parking.ts         # Estimate logic, ranking, distance, cost
  types/
    index.ts           # TypeScript interfaces
scripts/
  fetch-data.ts        # Fetches NYC Open Data → data/kingsbridge.json
data/
  kingsbridge.json     # Committed static snapshot
```

## Screenshots

| Step | File |
|------|------|
| 1. Map | `01-map.png` |
| 2. Block detail | `02-block-detail.png` |
| 3. Destination input | `03-destination.png` |
| 4. Ranked results | `04-results.png` |
| 5. Top pick | `05-top-pick.png` |

## Demo Video

`demo.mp4` — under 60 seconds, walks through the full click path.

## License

MIT — illustrative sample data included for demo purposes.