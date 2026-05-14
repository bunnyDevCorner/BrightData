# JobRadar Hackathon MVP Plan for Claude Code

You are building a 1-hour hackathon MVP called JobRadar / JobPulse.

The product: a live job-market radar that takes a natural-language job query, fetches current public job data through Bright Data, uses OpenRouter for parsing/synthesis, and renders jobs/signals on a map.

Do not build a generic job board. Build a live hiring-demand visualizer.

## Core architecture

User enters query in frontend
→ POST /api/job-radar
→ Backend starts a short-lived workflow/agent run
→ OpenRouter parses the natural-language query into structured search params
→ Backend calls Bright Data MCP/API to fetch live public job data
→ Backend normalizes/dedupes/geocodes/enriches data
→ OpenRouter generates concise insights
→ Backend returns a stable JSON response contract
→ Frontend renders map pins, job cards, skill signals, company/location insights

Important: frontend must never call Bright Data or OpenRouter directly. Backend owns all secrets.

Correct:
Browser → Backend → OpenRouter / Bright Data

Wrong:
Browser → OpenRouter
Browser → Bright Data

## Non-negotiable response contract

User queries can vary, so do not make frontend depend on only jobs: Job[].

Always return this stable envelope:

    type JobRadarResponse = {
      query: ParsedQuery;
      summary: string;
      blocks: RenderBlock[];
      data: {
        jobs: JobPosting[];
        skills: SkillSignal[];
        companies: CompanySignal[];
        locations: LocationSignal[];
      };
      meta: {
        liveDataUsed: boolean;
        sources: string[];
        generatedAt: string;
      };
    };

Why: different queries require different UI blocks.

Examples:
- “Show me AI jobs near San Jose” → map + job list
- “What skills are trending?” → skill chart + insight
- “Which companies are hiring most?” → company ranking + locations
- “Where are jobs concentrated?” → location heatmap + map

The frontend renders known block types. The backend can be flexible internally, but the HTTP contract stays stable.

## Shared types

Create:
lib/job-radar/types.ts

Use these types:

    export type JobRadarIntent =
      | "find_jobs"
      | "skill_trends"
      | "company_momentum"
      | "location_heatmap"
      | "salary_comparison"
      | "resume_match"
      | "general_job_market_query";

    export type ParsedQuery = {
      intent: JobRadarIntent;
      originalQuery: string;
      role?: string;
      keywords: string[];
      location?: string;
      radiusMiles?: number;
      seniority?: "intern" | "junior" | "mid" | "senior" | "staff" | "manager" | "any";
      workMode?: "remote" | "hybrid" | "onsite" | "any";
      freshness?: "today" | "last_7_days" | "last_30_days" | "any";
    };

    export type JobPosting = {
      id: string;
      title: string;
      company: string;
      location: string;
      lat?: number;
      lng?: number;
      salaryText?: string;
      salaryMin?: number;
      salaryMax?: number;
      workMode?: "remote" | "hybrid" | "onsite" | "unknown";
      seniority?: string;
      postedDate?: string;
      description?: string;
      skills: string[];
      url: string;
      source: string;
      matchScore?: number;
      freshnessScore?: number;
    };

    export type SkillSignal = {
      skill: string;
      count: number;
      percentage?: number;
    };

    export type CompanySignal = {
      company: string;
      count: number;
      topLocations: string[];
      commonRoles: string[];
    };

    export type LocationSignal = {
      location: string;
      count: number;
      lat?: number;
      lng?: number;
    };

    export type MapBlock = {
      type: "map";
      title: string;
      items: {
        id: string;
        label: string;
        subtitle?: string;
        lat: number;
        lng: number;
        kind: "job" | "company" | "location";
        refId?: string;
      }[];
    };

    export type JobListBlock = {
      type: "job_list";
      title: string;
      jobIds: string[];
    };

    export type SkillChartBlock = {
      type: "skill_chart";
      title: string;
      items: SkillSignal[];
    };

    export type CompanyRankingBlock = {
      type: "company_ranking";
      title: string;
      items: CompanySignal[];
    };

    export type LocationHeatmapBlock = {
      type: "location_heatmap";
      title: string;
      items: LocationSignal[];
    };

    export type InsightBlock = {
      type: "insight";
      title: string;
      body: string;
    };

    export type RenderBlock =
      | MapBlock
      | JobListBlock
      | SkillChartBlock
      | CompanyRankingBlock
      | LocationHeatmapBlock
      | InsightBlock;

    export type JobRadarResponse = {
      query: ParsedQuery;
      summary: string;
      blocks: RenderBlock[];
      data: {
        jobs: JobPosting[];
        skills: SkillSignal[];
        companies: CompanySignal[];
        locations: LocationSignal[];
      };
      meta: {
        liveDataUsed: boolean;
        sources: string[];
        generatedAt: string;
      };
    };

## Phase 0: Health check and environment

Goal: confirm the app runs and backend route works.

Create:
app/api/health/route.ts

Implementation:

    import { NextResponse } from "next/server";

    export async function GET() {
      return NextResponse.json({ ok: true });
    }

Environment variables in .env.local:

    OPENROUTER_API_KEY=your_openrouter_key
    BRIGHTDATA_API_KEY=your_brightdata_key
    BRIGHTDATA_MCP_URL=your_brightdata_mcp_url_if_needed
    NEXT_PUBLIC_APP_URL=http://localhost:3000

Test cases:
1. Run pnpm dev. App loads at http://localhost:3000.
2. Visit /api/health. Response is { ok: true }.
3. Confirm no client component references OPENROUTER_API_KEY or BRIGHTDATA_API_KEY.

## Phase 1: Mock backend vertical slice

Goal: POST /api/job-radar returns a valid mock JobRadarResponse.

Create:
app/api/job-radar/route.ts

Implementation:

    import { NextResponse } from "next/server";
    import type { JobRadarResponse } from "@/lib/job-radar/types";

    export async function POST(req: Request) {
      const body = await req.json().catch(() => ({}));
      const query = body.query || "AI automation jobs near San Jose";

      const response: JobRadarResponse = {
        query: {
          intent: "find_jobs",
          originalQuery: query,
          role: "AI Automation Engineer",
          keywords: ["AI automation", "QA automation", "LLM", "Python"],
          location: "San Jose, CA",
          radiusMiles: 40,
          workMode: "any",
          seniority: "any",
          freshness: "last_30_days",
        },
        summary:
          "Found example AI automation jobs clustered around San Jose, Santa Clara, and Sunnyvale. Live data integration will replace this mock response.",
        blocks: [
          {
            type: "map",
            title: "AI automation jobs near San Jose",
            items: [
              {
                id: "job_1_marker",
                label: "AI Automation Engineer",
                subtitle: "ExampleCo · Sunnyvale, CA",
                lat: 37.3688,
                lng: -122.0363,
                kind: "job",
                refId: "job_1",
              },
              {
                id: "job_2_marker",
                label: "QA Automation Engineer",
                subtitle: "TestCorp · Santa Clara, CA",
                lat: 37.3541,
                lng: -121.9552,
                kind: "job",
                refId: "job_2",
              },
              {
                id: "job_3_marker",
                label: "LLM Tooling Engineer",
                subtitle: "AgentWorks · San Jose, CA",
                lat: 37.3382,
                lng: -121.8863,
                kind: "job",
                refId: "job_3",
              },
            ],
          },
          {
            type: "job_list",
            title: "Best matching jobs",
            jobIds: ["job_1", "job_2", "job_3"],
          },
          {
            type: "skill_chart",
            title: "Top requested skills",
            items: [
              { skill: "Python", count: 3, percentage: 100 },
              { skill: "Playwright", count: 2, percentage: 67 },
              { skill: "LLM APIs", count: 2, percentage: 67 },
              { skill: "TypeScript", count: 1, percentage: 33 },
            ],
          },
          {
            type: "insight",
            title: "Main takeaway",
            body:
              "The strongest early signal is that AI automation roles cluster around Sunnyvale and Santa Clara more than downtown San Jose.",
          },
        ],
        data: {
          jobs: [
            {
              id: "job_1",
              title: "AI Automation Engineer",
              company: "ExampleCo",
              location: "Sunnyvale, CA",
              lat: 37.3688,
              lng: -122.0363,
              salaryText: "$140k–$180k",
              workMode: "hybrid",
              postedDate: "2026-05-13",
              skills: ["Python", "Playwright", "LLM APIs"],
              url: "#",
              source: "mock",
              matchScore: 87,
            },
            {
              id: "job_2",
              title: "QA Automation Engineer",
              company: "TestCorp",
              location: "Santa Clara, CA",
              lat: 37.3541,
              lng: -121.9552,
              salaryText: "$120k–$160k",
              workMode: "onsite",
              postedDate: "2026-05-12",
              skills: ["Python", "Selenium", "CI/CD"],
              url: "#",
              source: "mock",
              matchScore: 81,
            },
            {
              id: "job_3",
              title: "LLM Tooling Engineer",
              company: "AgentWorks",
              location: "San Jose, CA",
              lat: 37.3382,
              lng: -121.8863,
              salaryText: "$150k–$210k",
              workMode: "hybrid",
              postedDate: "2026-05-11",
              skills: ["TypeScript", "LLM APIs", "OpenAI"],
              url: "#",
              source: "mock",
              matchScore: 78,
            },
          ],
          skills: [
            { skill: "Python", count: 3, percentage: 100 },
            { skill: "Playwright", count: 2, percentage: 67 },
            { skill: "LLM APIs", count: 2, percentage: 67 },
          ],
          companies: [
            {
              company: "ExampleCo",
              count: 1,
              topLocations: ["Sunnyvale, CA"],
              commonRoles: ["AI Automation Engineer"],
            },
            {
              company: "TestCorp",
              count: 1,
              topLocations: ["Santa Clara, CA"],
              commonRoles: ["QA Automation Engineer"],
            },
            {
              company: "AgentWorks",
              count: 1,
              topLocations: ["San Jose, CA"],
              commonRoles: ["LLM Tooling Engineer"],
            },
          ],
          locations: [
            { location: "Sunnyvale, CA", count: 1, lat: 37.3688, lng: -122.0363 },
            { location: "Santa Clara, CA", count: 1, lat: 37.3541, lng: -121.9552 },
            { location: "San Jose, CA", count: 1, lat: 37.3382, lng: -121.8863 },
          ],
        },
        meta: {
          liveDataUsed: false,
          sources: ["mock"],
          generatedAt: new Date().toISOString(),
        },
      };

      return NextResponse.json(response);
    }

Test command:

    curl -X POST http://localhost:3000/api/job-radar -H "Content-Type: application/json" -d '{"query":"AI automation jobs near San Jose"}'

Test cases:
1. Response status is 200.
2. Response includes query, summary, blocks, data, meta.
3. blocks includes one map block.
4. data.jobs includes at least 3 jobs.
5. Map block items all have lat/lng.

## Phase 2: Frontend search page

Goal: frontend calls /api/job-radar and renders summary.

Create/update:
app/page.tsx

Required UI:
- Product title
- Search input
- Search button
- Example query buttons
- Loading state
- Error state
- Summary text
- Live data status badge

Initial query:
AI automation jobs near San Jose

Example queries:
- AI automation jobs near San Jose
- What skills are trending for AI jobs in the Bay Area?
- Which companies are hiring ML engineers right now?
- Where are QA automation jobs concentrated?

Test cases:
1. User can type a query and submit.
2. Frontend sends POST /api/job-radar with { query }.
3. Loading state appears while request is in flight.
4. Summary renders after response.
5. Error state renders if request fails.

## Phase 3: Add Leaflet map

Goal: render map pins from the map block.

Use Leaflet, not Google Maps, for this 1-hour MVP.

Reason:
Leaflet has no Google Cloud/billing/API-key setup. It is faster and good enough for markers/popups.

Install:

    pnpm add leaflet react-leaflet

Breakdown:
pnpm → package manager
add → install packages
leaflet → browser map engine
react-leaflet → React wrapper for Leaflet

Create:
components/JobMap.tsx

Implementation:

    "use client";

    import "leaflet/dist/leaflet.css";
    import L from "leaflet";
    import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
    import type { JobPosting, MapBlock } from "@/lib/job-radar/types";

    const markerIcon = new L.Icon({
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      iconSize: [25, 41],
      iconAnchor: [12, 41],
    });

    type JobMapProps = {
      mapBlock: MapBlock;
      jobs: JobPosting[];
    };

    export default function JobMap({ mapBlock, jobs }: JobMapProps) {
      const firstItem = mapBlock.items[0];
      const center: [number, number] = firstItem
        ? [firstItem.lat, firstItem.lng]
        : [37.3382, -121.8863];

      const jobsById = new Map(jobs.map((job) => [job.id, job]));

      return (
        <div className="h-[600px] w-full overflow-hidden rounded-2xl border">
          <MapContainer
            center={center}
            zoom={10}
            scrollWheelZoom={true}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {mapBlock.items.map((item) => {
              const job = item.refId ? jobsById.get(item.refId) : undefined;

              return (
                <Marker
                  key={item.id}
                  position={[item.lat, item.lng]}
                  icon={markerIcon}
                >
                  <Popup>
                    <div className="space-y-1">
                      <div className="font-semibold">{item.label}</div>
                      {item.subtitle && <div>{item.subtitle}</div>}
                      {job?.salaryText && <div>{job.salaryText}</div>}
                      {job?.workMode && <div>{job.workMode}</div>}
                      {job?.postedDate && <div>Posted: {job.postedDate}</div>}
                      {job?.url && job.url !== "#" && (
                        <a
                          href={job.url}
                          target="_blank"
                          rel="noreferrer"
                          className="underline"
                        >
                          View job
                        </a>
                      )}
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>
      );
    }

In app/page.tsx, dynamically import the map:

    import dynamic from "next/dynamic";

    const JobMap = dynamic(() => import("@/components/JobMap"), {
      ssr: false,
    });

Why:
ssr: false prevents server rendering because Leaflet uses browser APIs like window/document.

Render:

    const mapBlock = response?.blocks.find((block) => block.type === "map");

    {mapBlock && mapBlock.type === "map" && (
      <JobMap mapBlock={mapBlock} jobs={response.data.jobs} />
    )}

Test cases:
1. Map appears after search.
2. At least 3 markers render.
3. Clicking marker opens popup.
4. Refreshing page does not cause SSR window/document errors.

## Phase 4: Render job cards and insights

Goal: make it feel like a useful product.

Create:
components/JobCards.tsx
components/InsightBlocks.tsx
components/SkillChart.tsx

Job cards should render:
- title
- company
- location
- salaryText
- workMode
- postedDate
- skills
- matchScore
- job link

Skill chart can be simple div bars. No chart library needed.

Example SkillChart logic:

    export function SkillChart({ skills }: { skills: SkillSignal[] }) {
      return (
        <div className="space-y-3">
          {skills.map((skill) => (
            <div key={skill.skill}>
              <div className="flex justify-between text-sm">
                <span>{skill.skill}</span>
                <span>{skill.count}</span>
              </div>
              <div className="h-2 rounded bg-gray-200">
                <div
                  className="h-2 rounded bg-black"
                  style={{ width: `${skill.percentage ?? 0}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      );
    }

Test cases:
1. All data.jobs render as cards.
2. Skill chart renders counts/percentages.
3. Insight block renders main takeaway.
4. Empty jobs array does not crash; show “No jobs found.”

## Phase 5: Add OpenRouter query parser

Goal: use OpenRouter to convert natural-language query into ParsedQuery.

Create:
lib/openrouter/parseJobQuery.ts

Flow:
User query → OpenRouter parser → ParsedQuery → Bright Data search params

Prompt:

    You are a job-market query parser.

    Convert the user's natural-language query into strict JSON.

    Rules:
    - Do not invent job data.
    - If location is missing, default to "San Jose, CA".
    - If radius is missing, default to 40.
    - If intent is unclear but job-related, use "find_jobs".
    - Extract useful keywords.
    - Output only valid JSON.

    Allowed intents:
    - find_jobs
    - skill_trends
    - company_momentum
    - location_heatmap
    - salary_comparison
    - resume_match
    - general_job_market_query

Example input:
Which Bay Area cities have the most AI automation jobs?

Expected output:

    {
      "intent": "location_heatmap",
      "originalQuery": "Which Bay Area cities have the most AI automation jobs?",
      "role": "AI automation",
      "keywords": ["AI automation", "automation engineer", "LLM", "QA automation"],
      "location": "Bay Area, CA",
      "radiusMiles": 60,
      "seniority": "any",
      "workMode": "any",
      "freshness": "last_30_days"
    }

Important fallback:
If OpenRouter fails, return:

    {
      intent: "find_jobs",
      originalQuery: userQuery,
      role: userQuery,
      location: "San Jose, CA",
      radiusMiles: 40,
      workMode: "any",
      seniority: "any",
      freshness: "last_30_days",
      keywords: [userQuery]
    }

Test cases:
1. “AI automation jobs near San Jose” → intent find_jobs, location San Jose, keywords include AI automation.
2. “remote Python jobs” → workMode remote, keywords include Python.
3. “Which companies are hiring ML engineers?” → intent company_momentum.
4. Empty query uses safe default.
5. OpenRouter failure does not break endpoint.

## Phase 6: Add Bright Data fetcher

Goal: replace mock jobs with live public job data fetched through Bright Data.

Create:
lib/brightdata/fetchJobs.ts

Keep it behind an interface:

    import type { ParsedQuery, JobPosting } from "@/lib/job-radar/types";

    export async function fetchJobsFromBrightData(
      query: ParsedQuery
    ): Promise<JobPosting[]> {
      // Call Bright Data MCP/API here.
      // Normalize returned results into JobPosting[].
      return [];
    }

Desired raw fields:
- title
- company
- location
- salary
- posted date
- description
- job url
- source

Every normalized job must have:
- id
- title
- company
- location
- skills array
- url
- source

Fallback rule:
If Bright Data fails:
- log the error
- return mock jobs
- set meta.liveDataUsed = false
- keep the UI working

Test cases:
1. fetchJobsFromBrightData(parsedQuery) returns JobPosting[].
2. Each returned job has title, company, location, url, source.
3. Bright Data failure falls back to mock data.
4. meta.liveDataUsed is true only when Bright Data succeeds.

## Phase 7: Geocoding

Goal: make sure jobs have lat/lng for map pins.

Fast MVP approach: static city coordinate map.

Create:
lib/job-radar/geocode.ts

Implementation:

    const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
      "san jose": { lat: 37.3382, lng: -121.8863 },
      "santa clara": { lat: 37.3541, lng: -121.9552 },
      "sunnyvale": { lat: 37.3688, lng: -122.0363 },
      "mountain view": { lat: 37.3861, lng: -122.0839 },
      "palo alto": { lat: 37.4419, lng: -122.143 },
      "cupertino": { lat: 37.323, lng: -122.0322 },
      "milpitas": { lat: 37.4323, lng: -121.8996 },
      "fremont": { lat: 37.5485, lng: -121.9886 },
      "redwood city": { lat: 37.4852, lng: -122.2364 },
      "san francisco": { lat: 37.7749, lng: -122.4194 },
      "oakland": { lat: 37.8044, lng: -122.2712 },
    };

    export function geocodeJobLocation(location: string) {
      const normalized = location.toLowerCase();

      for (const [city, coords] of Object.entries(CITY_COORDS)) {
        if (normalized.includes(city)) {
          return coords;
        }
      }

      return undefined;
    }

Optional: add slight jitter so city-level pins do not fully overlap.

    export function jitterCoordinate(value: number) {
      return value + (Math.random() - 0.5) * 0.02;
    }

Test cases:
1. “Sunnyvale, CA” returns Sunnyvale coordinates.
2. Unknown location does not crash.
3. Map block only includes items with valid lat/lng.

## Phase 8: Aggregations and signals

Goal: convert raw jobs into useful market signals.

Create:
lib/job-radar/aggregate.ts

Functions:

    export function buildSkillSignals(jobs: JobPosting[]): SkillSignal[] {}
    export function buildCompanySignals(jobs: JobPosting[]): CompanySignal[] {}
    export function buildLocationSignals(jobs: JobPosting[]): LocationSignal[] {}

Skill extraction MVP:
Use simple keyword matching from title + description + existing skills.

Skill dictionary:

    const SKILLS = [
      "Python",
      "TypeScript",
      "JavaScript",
      "React",
      "Node.js",
      "Playwright",
      "Selenium",
      "Appium",
      "LLM",
      "OpenAI",
      "Anthropic",
      "LangChain",
      "AWS",
      "GCP",
      "Azure",
      "Docker",
      "Kubernetes",
      "CI/CD",
      "SQL",
      "Postgres",
      "Supabase",
    ];

Company signals group by company:
- company
- count
- topLocations
- commonRoles

Location signals group by location:
- location
- count
- lat
- lng

Test cases:
1. 3 jobs mentioning Python → Python count = 3.
2. 2 NVIDIA jobs and 1 Apple job → NVIDIA ranks above Apple.
3. 3 Sunnyvale jobs and 1 San Jose job → Sunnyvale ranks above San Jose.

## Phase 9: Build render blocks

Goal: choose UI blocks based on query intent.

Create:
lib/job-radar/buildBlocks.ts

Rules:

For find_jobs:
- map
- job_list
- skill_chart
- insight

For skill_trends:
- skill_chart
- job_list
- insight

For company_momentum:
- company_ranking
- location_heatmap
- job_list
- insight

For location_heatmap:
- map
- location_heatmap
- job_list
- insight

For unknown/general:
- map
- job_list
- skill_chart
- insight

Test cases:
1. find_jobs returns map and job_list.
2. skill_trends returns skill_chart.
3. company_momentum returns company_ranking.
4. No unknown block types returned.

## Phase 10: OpenRouter insight summary

Goal: generate concise human-readable summary from normalized stats.

Create:
lib/openrouter/generateInsightSummary.ts

Input to model should be compact, not full raw job descriptions.

Example input:

    {
      "query": {
        "intent": "find_jobs",
        "role": "AI automation",
        "location": "San Jose, CA"
      },
      "stats": {
        "jobCount": 42,
        "topLocations": [
          { "location": "Sunnyvale, CA", "count": 12 },
          { "location": "Santa Clara, CA", "count": 10 },
          { "location": "San Jose, CA", "count": 8 }
        ],
        "topSkills": [
          { "skill": "Python", "count": 31 },
          { "skill": "Playwright", "count": 18 },
          { "skill": "LLM APIs", "count": 12 }
        ],
        "topCompanies": [
          { "company": "NVIDIA", "count": 5 },
          { "company": "Apple", "count": 4 }
        ]
      }
    }

Prompt:

    You are a job-market intelligence analyst.

    Write a concise summary of the live job-market data.

    Rules:
    - Do not invent companies, locations, salaries, or counts.
    - Mention the strongest hiring-location signal.
    - Mention the strongest skill signal.
    - Keep it under 4 sentences.
    - Be specific.

Fallback summary if OpenRouter fails:

    Found {jobCount} relevant postings. Top locations include {topLocations}. Top skills include {topSkills}.

Test cases:
1. Summary is under 4 sentences.
2. Summary only mentions actual data from stats.
3. OpenRouter failure returns fallback summary.

## Phase 11: Wire final backend flow

Goal: /api/job-radar runs the complete workflow.

Final flow:
1. Read user query.
2. Parse query with OpenRouter.
3. Fetch jobs with Bright Data.
4. If Bright Data fails, use mock jobs.
5. Normalize jobs.
6. Geocode jobs.
7. Aggregate skills, companies, locations.
8. Generate insight summary with OpenRouter.
9. Build render blocks.
10. Return JobRadarResponse.

Pseudocode:

    export async function POST(req: Request) {
      const body = await req.json().catch(() => ({}));
      const originalQuery = body.query || "AI automation jobs near San Jose";

      const parsedQuery = await parseJobQuery(originalQuery);

      let liveDataUsed = false;
      let jobs: JobPosting[] = [];

      try {
        jobs = await fetchJobsFromBrightData(parsedQuery);
        liveDataUsed = jobs.length > 0;
      } catch (error) {
        console.error("Bright Data failed, using mock fallback", error);
        jobs = getMockJobs();
        liveDataUsed = false;
      }

      if (jobs.length === 0) {
        jobs = getMockJobs();
        liveDataUsed = false;
      }

      const enrichedJobs = enrichJobsWithCoordinatesAndSkills(jobs);
      const skills = buildSkillSignals(enrichedJobs);
      const companies = buildCompanySignals(enrichedJobs);
      const locations = buildLocationSignals(enrichedJobs);

      const summary = await generateInsightSummary({
        parsedQuery,
        jobCount: enrichedJobs.length,
        skills,
        companies,
        locations,
      });

      const blocks = buildBlocks({
        parsedQuery,
        jobs: enrichedJobs,
        skills,
        companies,
        locations,
        summary,
      });

      return NextResponse.json({
        query: parsedQuery,
        summary,
        blocks,
        data: {
          jobs: enrichedJobs,
          skills,
          companies,
          locations,
        },
        meta: {
          liveDataUsed,
          sources: liveDataUsed ? ["brightdata"] : ["mock"],
          generatedAt: new Date().toISOString(),
        },
      });
    }

Test cases:
1. “AI automation jobs near San Jose” returns jobs, map block, skills, summary.
2. Bright Data failure still returns valid mock response.
3. “What skills are trending for AI jobs in the Bay Area?” returns skill_chart block.
4. “Which companies are hiring ML engineers?” returns company_ranking block.
5. Response always includes query, summary, blocks, data, meta.

## Phase 12: Demo polish

Goal: make the app look intentional and easy to explain.

Product name:
JobPulse

Tagline:
Live job-market radar powered by public web data.

Recommended layout:
Top:
- Product name
- Tagline
- Search bar
- Example query chips

Main:
- Left: map
- Right: summary, insight, top jobs

Bottom:
- skills
- companies
- locations
- live data status

Badges:
- Live data: Bright Data
- Reasoning: OpenRouter
- Map: OpenStreetMap

If fallback is active, show:
Demo fallback data active

Test cases:
1. Judge can understand app in 10 seconds.
2. Example query works with one click.
3. App still works if Bright Data fails.
4. App still works if OpenRouter fails.
5. The app does not look like only a generic job board.

## Final acceptance checklist

Backend:
- /api/health works
- /api/job-radar accepts POST
- Response matches JobRadarResponse
- Mock fallback works
- OpenRouter parser works or falls back
- Bright Data fetch works or falls back
- Summary generation works or falls back
- No secrets exposed to browser

Frontend:
- Search input works
- Loading state works
- Error state works
- Summary renders
- Map renders
- Markers render
- Marker popups render
- Job cards render
- Skill chart renders
- Insight block renders
- Example queries work

Demo:
- Default demo query works
- External-service failure does not kill demo
- Product framing is clear
- Bright Data value is visible
- OpenRouter value is visible
- Map is the hook
- Insight is the product

## Recommended build order if time is tight

1. Mock endpoint returns valid JobRadarResponse.
2. Frontend search calls endpoint and renders summary.
3. Leaflet map renders mock pins.
4. Job cards and skill bars render.
5. Bright Data fetcher replaces mock jobs if possible.
6. OpenRouter parser/summarizer improves query handling and insights.
7. Polish layout, badges, example queries, pitch text.

## Pitch script

30-second version:

Job boards show listings. JobPulse shows live hiring demand.

A user asks a natural-language job-market question like “Where are AI automation jobs near San Jose?” Our backend runs a short-lived workflow using OpenRouter for reasoning and Bright Data for live public web data. Bright Data fetches current job postings, we normalize and geocode them, then the frontend renders jobs and hiring clusters on a map.

The useful part is not just the pins. The system also extracts skill trends, company momentum, and location hotspots, so users can see where opportunity is moving in real time.

60-second version:

Most LLM job assistants are stale because they rely on training data or manually uploaded datasets. JobPulse connects an LLM workflow to live public web data.

The user enters a query, our backend parses it with OpenRouter, fetches fresh job postings through Bright Data, normalizes them into a shared schema, geocodes the locations, and returns renderable blocks to the frontend. That lets us support different query types — job search, skill trends, company momentum, and location heatmaps — while keeping one stable API contract.

The map is the visual hook, but the product is the live labor-market intelligence layer: top skills, strongest hiring cities, companies posting repeatedly, and best-matching opportunities.

Best one-liner:
We turn live public job postings into a map of hiring demand.

Do not pitch it as:
We built a job board.

## Definition of done

The MVP is done when a user can enter:
AI automation jobs near San Jose

And the app returns:
- A map with job pins
- Job cards
- Top skills
- A concise AI-generated insight
- Source/live-data status

Product story:
JobPulse uses Bright Data to fetch fresh public job postings and OpenRouter to turn them into a live hiring-demand map.
