import "server-only";
import OpenAI from "openai";
import type { ParsedQuery, SkillSignal, CompanySignal, LocationSignal } from "./types";

const MODEL = process.env.OPENROUTER_MODEL || "anthropic/claude-sonnet-4";

type SummaryInput = {
  parsedQuery: ParsedQuery;
  jobCount: number;
  skills: SkillSignal[];
  companies: CompanySignal[];
  locations: LocationSignal[];
};

function fallbackSummary({
  jobCount,
  skills,
  locations,
}: SummaryInput): string {
  const topLocs = locations
    .slice(0, 3)
    .map((l) => `${l.location} (${l.count})`)
    .join(", ");
  const topSkills = skills
    .slice(0, 3)
    .map((s) => `${s.skill} (${s.count})`)
    .join(", ");
  return `Found ${jobCount} relevant postings. Top locations: ${topLocs || "n/a"}. Top skills: ${topSkills || "n/a"}.`;
}

export async function generateInsightSummary(input: SummaryInput): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) return fallbackSummary(input);

  const openai = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      "X-Title": "JobPulse",
    },
  });

  const compact = {
    query: {
      intent: input.parsedQuery.intent,
      role: input.parsedQuery.role,
      location: input.parsedQuery.location,
    },
    stats: {
      jobCount: input.jobCount,
      topLocations: input.locations.slice(0, 5).map((l) => ({
        location: l.location,
        count: l.count,
      })),
      topSkills: input.skills.slice(0, 5).map((s) => ({
        skill: s.skill,
        count: s.count,
      })),
      topCompanies: input.companies.slice(0, 5).map((c) => ({
        company: c.company,
        count: c.count,
      })),
    },
  };

  const system = `You are a job-market intelligence analyst.

Write a concise summary of the live job-market data.

Rules:
- Do not invent companies, locations, salaries, or counts.
- Mention the strongest hiring-location signal.
- Mention the strongest skill signal.
- Keep it under 4 sentences.
- Be specific. Use exact numbers from the stats.`;

  try {
    const completion = await openai.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: system },
        { role: "user", content: JSON.stringify(compact) },
      ],
    });
    const text = completion.choices[0]?.message?.content?.trim();
    return text || fallbackSummary(input);
  } catch (err) {
    console.error("[summary] OpenRouter failed, using fallback", err);
    return fallbackSummary(input);
  }
}
