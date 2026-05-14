import "server-only";
import OpenAI from "openai";
import type { ChatCompletionMessageParam, ChatCompletionTool } from "openai/resources/chat/completions";
import { openMcpSession, callMcpTool, type McpTool } from "./mcpClient";
import type { ParsedQuery } from "@/lib/job-radar/types";

const MAX_ITERATIONS = 8;
const MAX_TOOL_RESULT_CHARS = 20_000;
const DEFAULT_MODEL = process.env.OPENROUTER_MODEL || "anthropic/claude-sonnet-4";

export type AgentResult = {
  parsedQuery: ParsedQuery;
  rawJobs: RawAgentJob[];
  toolCallsMade: { name: string; args: unknown }[];
  iterations: number;
};

export type RawAgentJob = {
  title: string;
  company: string;
  location: string;
  url: string;
  source: string;
  salaryText?: string;
  workMode?: "remote" | "hybrid" | "onsite";
  postedDate?: string;
  description?: string;
  skills?: string[];
};

type AgentFinalOutput = {
  intent?: ParsedQuery["intent"];
  role?: string;
  keywords?: string[];
  location?: string;
  jobs?: RawAgentJob[];
};

const SYSTEM_PROMPT = `You are JobPulse, a live job-market research agent.

You can call Bright Data MCP tools to search the public web and scrape fresh public job postings.

Efficient plan (DO THIS — minimize tool calls):
1. Call search_engine_batch ONCE with 2-4 targeted queries that include site filters, e.g.:
   - "site:linkedin.com/jobs <role> <location>"
   - "site:indeed.com <role> <location>"
   - "site:glassdoor.com/Job <role> <location>"
   - "<role> jobs <location> remote"
2. From the SERP results, pick 6-12 promising job-posting URLs (individual postings, not category pages).
3. Call scrape_batch ONCE with those URLs.
4. Extract structured job data from the markdown.
5. Return ONLY the final JSON object — no prose, no markdown fences, no commentary.

If a batch call partially fails, use the rest. Do not loop more than twice through search→scrape.

Final JSON shape (return EXACTLY this, no extra keys):
{
  "intent": "find_jobs" | "skill_trends" | "company_momentum" | "location_heatmap" | "salary_comparison" | "resume_match" | "general_job_market_query",
  "role": string,
  "keywords": string[],
  "location": string,
  "jobs": [
    {
      "title": string,
      "company": string,
      "location": string,
      "url": string,
      "source": string,
      "salaryText"?: string,
      "workMode"?: "remote" | "hybrid" | "onsite",
      "postedDate"?: string,
      "description"?: string,
      "skills"?: string[]
    }
  ]
}

Hard rules:
- Do NOT invent jobs. If a tool fails or returns nothing, try a different tool or return jobs:[].
- "url" must be a real link from tool output.
- Keep descriptions under 400 chars each.
- After tool use, your final assistant message must be ONLY the JSON object.`;

function truncate(s: string, n: number): string {
  if (s.length <= n) return s;
  return s.slice(0, n) + `\n…[truncated ${s.length - n} chars]`;
}

function toolsForOpenAI(mcpTools: McpTool[]): ChatCompletionTool[] {
  return mcpTools.map((t) => ({
    type: "function" as const,
    function: {
      name: t.name,
      description: t.description?.slice(0, 1024),
      parameters: (t.inputSchema as Record<string, unknown>) ?? {
        type: "object",
        properties: {},
      },
    },
  })) as ChatCompletionTool[];
}

function extractJson(s: string): unknown {
  const trimmed = s.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    /* fall through */
  }
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]+?)\s*```/);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch {
      /* fall through */
    }
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    try {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    } catch {
      /* fall through */
    }
  }
  throw new Error("Agent did not return parseable JSON");
}

function normalizeParsedQuery(
  raw: AgentFinalOutput,
  originalQuery: string
): ParsedQuery {
  return {
    intent: raw.intent ?? "find_jobs",
    originalQuery,
    role: raw.role,
    keywords: Array.isArray(raw.keywords) ? raw.keywords.filter((k) => typeof k === "string") : [],
    location: raw.location,
    radiusMiles: 40,
    workMode: "any",
    seniority: "any",
    freshness: "last_30_days",
  };
}

export async function runJobAgent(userQuery: string): Promise<AgentResult> {
  const mcpUrl = process.env.BRIGHTDATA_MCP_URL;
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!mcpUrl) throw new Error("BRIGHTDATA_MCP_URL not set");
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not set");

  const session = await openMcpSession(mcpUrl);

  const openai = new OpenAI({
    apiKey,
    baseURL: "https://openrouter.ai/api/v1",
    defaultHeaders: {
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
      "X-Title": "JobPulse",
    },
  });

  const messages: ChatCompletionMessageParam[] = [
    { role: "system", content: SYSTEM_PROMPT },
    { role: "user", content: userQuery },
  ];

  const usefulTools = session.tools.filter(
    (t) => t.name !== "ask_brightdata_assistant"
  );
  const tools = toolsForOpenAI(usefulTools);
  const toolCallsMade: { name: string; args: unknown }[] = [];

  try {
    for (let iter = 1; iter <= MAX_ITERATIONS; iter++) {
      const completion = await openai.chat.completions.create({
        model: DEFAULT_MODEL,
        messages,
        tools,
        tool_choice: "auto",
      });

      const choice = completion.choices[0];
      const msg = choice.message;
      messages.push(msg);

      if (msg.tool_calls && msg.tool_calls.length > 0) {
        for (const tc of msg.tool_calls) {
          if (tc.type !== "function") continue;
          let args: Record<string, unknown> = {};
          try {
            args = tc.function.arguments ? JSON.parse(tc.function.arguments) : {};
          } catch {
            args = {};
          }
          toolCallsMade.push({ name: tc.function.name, args });

          let resultText: string;
          try {
            const r = await callMcpTool(session, tc.function.name, args);
            resultText = r.isError
              ? `Tool error: ${r.text}`
              : r.text || "(empty result)";
          } catch (err) {
            resultText = `Tool exception: ${err instanceof Error ? err.message : String(err)}`;
          }
          messages.push({
            role: "tool",
            tool_call_id: tc.id,
            content: truncate(resultText, MAX_TOOL_RESULT_CHARS),
          });
        }
        continue;
      }

      const finalText = typeof msg.content === "string" ? msg.content : "";
      const parsed = extractJson(finalText) as AgentFinalOutput;
      const rawJobs = Array.isArray(parsed.jobs) ? parsed.jobs : [];
      return {
        parsedQuery: normalizeParsedQuery(parsed, userQuery),
        rawJobs,
        toolCallsMade,
        iterations: iter,
      };
    }
    throw new Error(`Agent did not finish within ${MAX_ITERATIONS} iterations`);
  } finally {
    await session.close();
  }
}
