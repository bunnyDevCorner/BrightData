import type {
  JobPosting,
  ParsedQuery,
  RenderBlock,
  SkillSignal,
  CompanySignal,
  LocationSignal,
} from "./types";

type BuildBlocksInput = {
  parsedQuery: ParsedQuery;
  jobs: JobPosting[];
  skills: SkillSignal[];
  companies: CompanySignal[];
  locations: LocationSignal[];
  summary: string;
};

export function buildBlocks(input: BuildBlocksInput): RenderBlock[] {
  const { parsedQuery, jobs, skills, companies, locations, summary } = input;

  const mappable = jobs.filter(
    (j) => typeof j.lat === "number" && typeof j.lng === "number"
  );

  const mapBlock: RenderBlock = {
    type: "map",
    title: parsedQuery.location
      ? `Jobs near ${parsedQuery.location}`
      : "Job locations",
    items: mappable.map((j) => ({
      id: `${j.id}_marker`,
      label: j.title,
      subtitle: `${j.company} · ${j.location}`,
      lat: j.lat as number,
      lng: j.lng as number,
      kind: "job",
      refId: j.id,
    })),
  };

  const jobListBlock: RenderBlock = {
    type: "job_list",
    title: "Top matching jobs",
    jobIds: jobs.slice(0, 10).map((j) => j.id),
  };

  const skillChartBlock: RenderBlock = {
    type: "skill_chart",
    title: "Top requested skills",
    items: skills.slice(0, 10),
  };

  const companyRankingBlock: RenderBlock = {
    type: "company_ranking",
    title: "Top hiring companies",
    items: companies.slice(0, 10),
  };

  const locationHeatmapBlock: RenderBlock = {
    type: "location_heatmap",
    title: "Hiring locations",
    items: locations.slice(0, 10),
  };

  const insightBlock: RenderBlock = {
    type: "insight",
    title: "Main takeaway",
    body: summary,
  };

  const hasMap = mappable.length > 0;

  switch (parsedQuery.intent) {
    case "skill_trends":
      return [
        ...(hasMap ? [mapBlock] : []),
        skillChartBlock,
        jobListBlock,
        insightBlock,
      ];
    case "company_momentum":
      return [
        ...(hasMap ? [mapBlock] : []),
        companyRankingBlock,
        locationHeatmapBlock,
        jobListBlock,
        insightBlock,
      ];
    case "location_heatmap":
      return [
        ...(hasMap ? [mapBlock] : []),
        locationHeatmapBlock,
        jobListBlock,
        insightBlock,
      ];
    case "find_jobs":
    default:
      return [
        ...(hasMap ? [mapBlock] : []),
        jobListBlock,
        skillChartBlock,
        insightBlock,
      ];
  }
}
