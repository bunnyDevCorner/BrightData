import type { JobRadarResponse, JobPosting } from "./types";

export const MOCK_JOBS: JobPosting[] = [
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
];

export function buildMockResponse(query: string): JobRadarResponse {
  return {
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
      { type: "job_list", title: "Best matching jobs", jobIds: ["job_1", "job_2", "job_3"] },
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
      jobs: MOCK_JOBS,
      skills: [
        { skill: "Python", count: 3, percentage: 100 },
        { skill: "Playwright", count: 2, percentage: 67 },
        { skill: "LLM APIs", count: 2, percentage: 67 },
      ],
      companies: [
        { company: "ExampleCo", count: 1, topLocations: ["Sunnyvale, CA"], commonRoles: ["AI Automation Engineer"] },
        { company: "TestCorp", count: 1, topLocations: ["Santa Clara, CA"], commonRoles: ["QA Automation Engineer"] },
        { company: "AgentWorks", count: 1, topLocations: ["San Jose, CA"], commonRoles: ["LLM Tooling Engineer"] },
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
}
