import { NextResponse } from "next/server";
import type { JobRadarResponse } from "@/lib/job-radar/types";
import { buildMockResponse } from "@/lib/job-radar/mock";
import { runJobAgent } from "@/lib/agent/runJobAgent";
import { normalizeAgentJobs } from "@/lib/job-radar/normalize";
import {
  buildSkillSignals,
  buildCompanySignals,
  buildLocationSignals,
} from "@/lib/job-radar/aggregate";
import { generateInsightSummary } from "@/lib/job-radar/summary";
import { buildBlocks } from "@/lib/job-radar/buildBlocks";

export const runtime = "nodejs";
export const maxDuration = 120;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const userQuery: string = body.query || "AI automation jobs near San Jose";
  const useMock = body.mock === true;

  if (useMock) {
    return NextResponse.json(buildMockResponse(userQuery));
  }

  try {
    const agent = await runJobAgent(userQuery);
    console.log(
      `[job-radar] agent finished: ${agent.iterations} iterations, ${agent.toolCallsMade.length} tool calls, ${agent.rawJobs.length} jobs`
    );
    console.log(
      "[job-radar] tools used:",
      agent.toolCallsMade.map((t) => t.name).join(", ")
    );

    const jobs = normalizeAgentJobs(agent.rawJobs);

    if (jobs.length === 0) {
      console.warn("[job-radar] agent returned 0 jobs, falling back to mock");
      const mock = buildMockResponse(userQuery);
      mock.meta.liveDataUsed = false;
      mock.meta.sources = ["mock (agent returned 0 jobs)"];
      return NextResponse.json(mock);
    }

    const skills = buildSkillSignals(jobs);
    const companies = buildCompanySignals(jobs);
    const locations = buildLocationSignals(jobs);

    const summary = await generateInsightSummary({
      parsedQuery: agent.parsedQuery,
      jobCount: jobs.length,
      skills,
      companies,
      locations,
    });

    const blocks = buildBlocks({
      parsedQuery: agent.parsedQuery,
      jobs,
      skills,
      companies,
      locations,
      summary,
    });

    const response: JobRadarResponse = {
      query: agent.parsedQuery,
      summary,
      blocks,
      data: { jobs, skills, companies, locations },
      meta: {
        liveDataUsed: true,
        sources: Array.from(
          new Set(["brightdata", ...jobs.map((j) => j.source)])
        ),
        generatedAt: new Date().toISOString(),
      },
    };
    return NextResponse.json(response);
  } catch (err) {
    console.error("[job-radar] agent failed, using mock fallback:", err);
    const mock = buildMockResponse(userQuery);
    mock.meta.liveDataUsed = false;
    mock.meta.sources = [
      `mock (agent error: ${err instanceof Error ? err.message : "unknown"})`,
    ];
    return NextResponse.json(mock);
  }
}
