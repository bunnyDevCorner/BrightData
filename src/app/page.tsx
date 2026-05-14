"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import type { JobRadarResponse, MapBlock } from "@/lib/job-radar/types";
import { JobCards } from "@/components/JobCards";
import { SkillChart } from "@/components/SkillChart";
import { InsightCard } from "@/components/InsightCard";

const JobMap = dynamic(() => import("@/components/JobMap"), { ssr: false });

const EXAMPLES = [
  "AI automation jobs near San Jose",
  "What skills are trending for AI jobs in the Bay Area?",
  "Which companies are hiring ML engineers right now?",
  "Where are QA automation jobs concentrated?",
];

const LOADING_STEPS = [
  { at: 0, text: "Spinning up agent runtime…" },
  { at: 3, text: "Connecting to Bright Data MCP…" },
  { at: 6, text: "Agent deciding which tools to call…" },
  { at: 12, text: "Searching Google / LinkedIn / Indeed via Bright Data…" },
  { at: 30, text: "Scraping job postings through Bright Data unlocker…" },
  { at: 60, text: "Extracting structured data from pages…" },
  { at: 75, text: "Geocoding, aggregating signals, drafting insight…" },
];

export default function Home() {
  const [query, setQuery] = useState(EXAMPLES[0]);
  const [loading, setLoading] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<JobRadarResponse | null>(null);

  useEffect(() => {
    if (!loading) return;
    setElapsed(0);
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [loading]);

  const currentStep =
    [...LOADING_STEPS].reverse().find((s) => elapsed >= s.at)?.text ??
    LOADING_STEPS[0].text;

  async function runSearch(q: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/job-radar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const json = (await res.json()) as JobRadarResponse;
      setResponse(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  const mapBlock = response?.blocks.find(
    (b): b is MapBlock => b.type === "map"
  );
  const skillBlock = response?.blocks.find((b) => b.type === "skill_chart");
  const insightBlock = response?.blocks.find((b) => b.type === "insight");
  const companyBlock = response?.blocks.find((b) => b.type === "company_ranking");
  const locationBlock = response?.blocks.find((b) => b.type === "location_heatmap");

  return (
    <main className="min-h-screen bg-gray-950 text-white">
      <div className="mx-auto max-w-7xl px-6 py-10">
        <header className="mb-6">
          <div className="flex items-baseline gap-3">
            <h1 className="text-3xl font-bold">JobPulse</h1>
            <span className="text-sm text-gray-400">
              Live job-market radar — Bright Data + OpenRouter
            </span>
          </div>
        </header>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch(query);
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ask about the live job market…"
            className="flex-1 rounded-xl border border-gray-800 bg-gray-900 px-4 py-3 text-white placeholder:text-gray-500 focus:border-emerald-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-emerald-500 px-5 py-3 font-semibold text-black hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? "Searching…" : "Search"}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => {
                setQuery(ex);
                runSearch(ex);
              }}
              className="rounded-full border border-gray-800 px-3 py-1 text-xs text-gray-300 hover:border-emerald-500 hover:text-emerald-300"
            >
              {ex}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-6 rounded-xl border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {loading && (
          <div className="mt-6 rounded-2xl border border-emerald-900/50 bg-emerald-950/20 p-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                <span className="text-sm text-emerald-200">{currentStep}</span>
              </div>
              <span className="text-xs text-gray-400">
                {elapsed}s elapsed · typically 60–90s for live data
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded bg-gray-800">
              <div
                className="h-full bg-emerald-500 transition-all duration-1000"
                style={{ width: `${Math.min(95, (elapsed / 90) * 100)}%` }}
              />
            </div>
          </div>
        )}

        {response && !loading && (
          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {mapBlock && (
                <JobMap mapBlock={mapBlock} jobs={response.data.jobs} />
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-4">
                <div className="flex items-center justify-between">
                  <div className="text-xs uppercase tracking-wide text-gray-400">
                    Summary
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      response.meta.liveDataUsed
                        ? "bg-emerald-900/50 text-emerald-300"
                        : "bg-amber-900/50 text-amber-300"
                    }`}
                  >
                    {response.meta.liveDataUsed
                      ? "Live data"
                      : "Demo fallback data"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-gray-200">{response.summary}</p>
                <div className="mt-2 text-xs text-gray-500">
                  Sources: {response.meta.sources.join(", ")}
                </div>
              </div>

              {insightBlock && insightBlock.type === "insight" && (
                <InsightCard
                  title={insightBlock.title}
                  body={insightBlock.body}
                />
              )}

              {skillBlock && skillBlock.type === "skill_chart" && (
                <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-4">
                  <div className="mb-3 text-xs uppercase tracking-wide text-gray-400">
                    {skillBlock.title}
                  </div>
                  <SkillChart skills={skillBlock.items} />
                </div>
              )}

              {companyBlock && companyBlock.type === "company_ranking" && (
                <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-4">
                  <div className="mb-3 text-xs uppercase tracking-wide text-gray-400">
                    {companyBlock.title}
                  </div>
                  <div className="space-y-2">
                    {companyBlock.items.slice(0, 8).map((c) => (
                      <div
                        key={c.company}
                        className="flex items-center justify-between rounded-lg bg-gray-900 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">
                            {c.company}
                          </div>
                          <div className="truncate text-xs text-gray-500">
                            {c.commonRoles.slice(0, 2).join(" · ")}
                          </div>
                        </div>
                        <span className="ml-2 rounded-full bg-emerald-900/40 px-2 py-0.5 text-xs text-emerald-300">
                          {c.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {locationBlock && locationBlock.type === "location_heatmap" && (
                <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-4">
                  <div className="mb-3 text-xs uppercase tracking-wide text-gray-400">
                    {locationBlock.title}
                  </div>
                  <div className="space-y-2">
                    {locationBlock.items.slice(0, 8).map((l) => (
                      <div
                        key={l.location}
                        className="flex items-center justify-between text-sm"
                      >
                        <span className="truncate text-gray-200">{l.location}</span>
                        <span className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-300">
                          {l.count}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-3">
              <div className="mb-3 text-xs uppercase tracking-wide text-gray-400">
                Jobs
              </div>
              <JobCards jobs={response.data.jobs} />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
