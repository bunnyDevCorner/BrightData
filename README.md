# JobPulse — Live Job-Market Radar

A hackathon MVP built for the **Bright Data** challenge. JobPulse turns a plain-English question about the job market into a live, geocoded view of what's hiring right now — map pins, skill trends, company momentum, and location heatmaps — powered by Bright Data's MCP server and an OpenAI-compatible agent loop.

> "AI automation jobs near San Jose" → live map + skill chart + AI-written insight, in ~60–90s.

---

## What it does

JobPulse is **not** a job board. It's a live hiring-demand visualizer. The user asks a natural-language question; the backend spins up a short-lived agent that decides which Bright Data tools to call, scrapes/searches public job listings in real time, normalizes and geocodes the results, and renders the right UI blocks for the question being asked.

Example queries:

- `AI automation jobs near San Jose` → map + job cards
- `What skills are trending for AI jobs in the Bay Area?` → skill chart + insight
- `Which companies are hiring ML engineers right now?` → company ranking
- `Where are QA automation jobs concentrated?` → location heatmap + map

The frontend renders **blocks** returned by the backend (`map`, `skill_chart`, `company_ranking`, `location_heatmap`, `insight`), so the layout adapts to the question instead of forcing every query into the same job-list template.

---

## Architecture

```
Browser
   │  POST /api/job-radar  { query }
   ▼
Next.js API route  (src/app/api/job-radar/route.ts)
   │
   ▼
runJobAgent  (src/lib/agent/runJobAgent.ts)
   │   ├─ OpenRouter / OpenAI-compatible LLM  →  parse query, pick tools, draft insight
   │   └─ Bright Data MCP client  (src/lib/agent/mcpClient.ts)
   │         └─ search_engine, scrape_as_markdown, web_data_*  (live job data)
   ▼
Normalize → Geocode → Aggregate (skills / companies / locations)
   │
   ▼
buildBlocks  →  stable JobRadarResponse envelope
   ▼
Frontend renders map / cards / charts / insights
```

**Hard rule:** the browser never talks to Bright Data or the LLM directly. All secrets live on the server, and the response contract (`JobRadarResponse`) is stable regardless of which tools the agent picked.

### Response envelope

```ts
type JobRadarResponse = {
  query: ParsedQuery;
  summary: string;
  blocks: RenderBlock[];                  // what to render
  data: {
    jobs: JobPosting[];
    skills: SkillSignal[];
    companies: CompanySignal[];
    locations: LocationSignal[];
  };
  meta: {
    liveDataUsed: boolean;                // false = mock fallback
    sources: string[];
    generatedAt: string;
  };
};
```

If the agent fails or returns zero jobs, the route falls back to a mock response and sets `liveDataUsed: false` so the UI can flag "Demo fallback data" honestly instead of pretending.

---

## Project layout

```
src/
├── app/
│   ├── page.tsx                   # JobPulse UI (search, loading steps, block renderer)
│   ├── layout.tsx
│   ├── globals.css
│   └── api/
│       ├── job-radar/route.ts     # main agent endpoint
│       ├── debug-mcp/route.ts     # Bright Data MCP connectivity probe
│       └── health/route.ts
├── components/
│   ├── JobMap.tsx                 # Leaflet map of geocoded job pins
│   ├── JobCards.tsx
│   ├── SkillChart.tsx
│   └── InsightCard.tsx
└── lib/
    ├── agent/
    │   ├── runJobAgent.ts         # tool-using agent loop
    │   └── mcpClient.ts           # Bright Data MCP transport
    └── job-radar/
        ├── types.ts               # shared contract (frontend + backend)
        ├── normalize.ts           # dedupe + clean agent output
        ├── geocode.ts             # location → lat/lng
        ├── aggregate.ts           # skill / company / location signals
        ├── summary.ts             # LLM-written insight paragraph
        ├── buildBlocks.ts         # intent → which UI blocks to return
        └── mock.ts                # offline / fallback fixture
```

---

## Tech stack

- **Next.js 16** (App Router, Node runtime, `maxDuration = 120s`)
- **React 19** + **Tailwind CSS 4**
- **react-leaflet** for the map
- **@modelcontextprotocol/sdk** — Bright Data MCP client
- **openai** SDK pointed at an OpenAI-compatible endpoint (OpenRouter)
- **zod** for runtime validation of agent output
- **TypeScript** end-to-end

---

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy the example file and fill in real credentials:

```bash
cp .env.local.example .env.local
```

Required variables:

| Variable | Purpose |
| --- | --- |
| `BRIGHTDATA_API_KEY` | Bright Data API token used by the MCP client |
| `BRIGHTDATA_ZONE` | Bright Data zone (web unlocker / SERP) |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Map tiles for the frontend |

You will also need an OpenRouter / OpenAI-compatible API key configured for the agent (`runJobAgent.ts`).

### 3. Run

```bash
npm run dev
```

Open <http://localhost:3000>, pick an example query or type your own, and hit **Search**. Live runs typically take 60–90 seconds — the UI streams a step indicator (`Connecting to Bright Data MCP… → Scraping job postings… → Geocoding, aggregating signals…`) so it never looks frozen.

### 4. Useful endpoints

- `POST /api/job-radar` — main endpoint. Body: `{ "query": "...", "mock": false }`. Pass `"mock": true` to force the fixture response without hitting Bright Data.
- `GET /api/debug-mcp` — sanity-check the Bright Data MCP connection.
- `GET /api/health` — liveness probe.

---

## Design decisions worth knowing

- **Stable HTTP contract, flexible internals.** The agent can pick whatever tools it wants; the frontend only knows about block types. Adding a new visualization means adding a new block type, not refactoring the API.
- **Honest fallback.** A failing agent run never silently shows fake data — `meta.liveDataUsed` flips to `false` and the badge in the UI changes from "Live data" to "Demo fallback data".
- **Backend owns all secrets.** No Bright Data or LLM key is ever shipped to the browser.
- **Geocoding is best-effort.** Postings without a resolvable lat/lng still show up in the job list and aggregate signals — they're just absent from the map.

---

## Status

This is the hackathon MVP build (see `jobradar_claude_code_plan.md` for the original plan). It's intentionally small: one route, one agent loop, one set of blocks, one demo. Polish, auth, persistence, and richer tool selection are out of scope.
