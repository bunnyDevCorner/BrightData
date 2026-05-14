import type { JobPosting } from "./types";
import type { RawAgentJob } from "@/lib/agent/runJobAgent";
import { geocodeJobLocation, jitterCoordinate } from "./geocode";

const SKILL_DICT = [
  "Python", "TypeScript", "JavaScript", "Go", "Rust", "Java", "C++", "Ruby",
  "React", "Next.js", "Node.js", "Vue", "Angular",
  "Playwright", "Selenium", "Cypress", "Appium", "Puppeteer",
  "LLM", "OpenAI", "Anthropic", "LangChain", "RAG", "Vector DB", "Embeddings",
  "PyTorch", "TensorFlow", "Hugging Face", "scikit-learn",
  "AWS", "GCP", "Azure", "Terraform", "Docker", "Kubernetes",
  "CI/CD", "GitHub Actions", "Jenkins",
  "SQL", "Postgres", "MySQL", "MongoDB", "Supabase", "Redis", "Snowflake", "BigQuery",
  "Spark", "Kafka", "Airflow",
  "REST", "GraphQL", "gRPC",
];

function detectSkills(text: string): string[] {
  const found = new Set<string>();
  const lower = text.toLowerCase();
  for (const s of SKILL_DICT) {
    if (lower.includes(s.toLowerCase())) found.add(s);
  }
  return Array.from(found);
}

function detectWorkMode(
  raw: RawAgentJob
): "remote" | "hybrid" | "onsite" | "unknown" {
  if (raw.workMode) return raw.workMode;
  const blob = `${raw.title} ${raw.location} ${raw.description ?? ""}`.toLowerCase();
  if (/\bremote\b/.test(blob)) return "remote";
  if (/\bhybrid\b/.test(blob)) return "hybrid";
  if (/\b(on-?site|in[- ]office)\b/.test(blob)) return "onsite";
  return "unknown";
}

export function normalizeAgentJobs(raw: RawAgentJob[]): JobPosting[] {
  const out: JobPosting[] = [];
  raw.forEach((r, i) => {
    if (!r || typeof r !== "object") return;
    if (!r.title || !r.company) return;
    const coords = geocodeJobLocation(r.location);
    const textForSkills = `${r.title} ${r.description ?? ""} ${(r.skills ?? []).join(" ")}`;
    const skills =
      r.skills && r.skills.length > 0
        ? r.skills.slice(0, 8)
        : detectSkills(textForSkills);
    out.push({
      id: `job_${i + 1}`,
      title: String(r.title).slice(0, 200),
      company: String(r.company).slice(0, 120),
      location: String(r.location ?? "").slice(0, 120),
      lat: coords ? jitterCoordinate(coords.lat) : undefined,
      lng: coords ? jitterCoordinate(coords.lng) : undefined,
      salaryText: r.salaryText,
      workMode: detectWorkMode(r),
      postedDate: r.postedDate,
      description: r.description ? String(r.description).slice(0, 600) : undefined,
      skills,
      url: r.url || "#",
      source: r.source || "brightdata",
    });
  });
  return out;
}
