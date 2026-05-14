import type {
  JobPosting,
  SkillSignal,
  CompanySignal,
  LocationSignal,
} from "./types";
import { geocodeJobLocation } from "./geocode";

export function buildSkillSignals(jobs: JobPosting[]): SkillSignal[] {
  const counts = new Map<string, number>();
  for (const job of jobs) {
    for (const s of job.skills) {
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
  }
  const max = Math.max(1, ...counts.values());
  return Array.from(counts.entries())
    .map(([skill, count]) => ({
      skill,
      count,
      percentage: Math.round((count / max) * 100),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
}

export function buildCompanySignals(jobs: JobPosting[]): CompanySignal[] {
  const byCompany = new Map<
    string,
    { count: number; locations: Set<string>; roles: Set<string> }
  >();
  for (const job of jobs) {
    const entry = byCompany.get(job.company) ?? {
      count: 0,
      locations: new Set<string>(),
      roles: new Set<string>(),
    };
    entry.count++;
    if (job.location) entry.locations.add(job.location);
    if (job.title) entry.roles.add(job.title);
    byCompany.set(job.company, entry);
  }
  return Array.from(byCompany.entries())
    .map(([company, v]) => ({
      company,
      count: v.count,
      topLocations: Array.from(v.locations).slice(0, 3),
      commonRoles: Array.from(v.roles).slice(0, 3),
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
}

export function buildLocationSignals(jobs: JobPosting[]): LocationSignal[] {
  const byLoc = new Map<string, number>();
  for (const job of jobs) {
    if (!job.location) continue;
    byLoc.set(job.location, (byLoc.get(job.location) ?? 0) + 1);
  }
  return Array.from(byLoc.entries())
    .map(([location, count]) => {
      const coords = geocodeJobLocation(location);
      return { location, count, lat: coords?.lat, lng: coords?.lng };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
}
