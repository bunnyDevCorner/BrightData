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
