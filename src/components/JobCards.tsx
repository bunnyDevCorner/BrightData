import type { JobPosting } from "@/lib/job-radar/types";

export function JobCards({ jobs }: { jobs: JobPosting[] }) {
  if (jobs.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-800 p-6 text-gray-400">
        No jobs found.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      {jobs.map((job) => (
        <div
          key={job.id}
          className="rounded-2xl border border-gray-800 bg-gray-900/50 p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="font-semibold text-white">{job.title}</div>
              <div className="text-sm text-gray-400">
                {job.company} · {job.location}
              </div>
            </div>
            {typeof job.matchScore === "number" && (
              <span className="rounded-full bg-emerald-900/50 px-2 py-0.5 text-xs text-emerald-300">
                {job.matchScore}% match
              </span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-400">
            {job.salaryText && <span>{job.salaryText}</span>}
            {job.workMode && <span>· {job.workMode}</span>}
            {job.postedDate && <span>· Posted {job.postedDate}</span>}
          </div>
          {job.skills.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {job.skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-gray-800 px-2 py-0.5 text-xs text-gray-200"
                >
                  {s}
                </span>
              ))}
            </div>
          )}
          {job.url && job.url !== "#" && (
            <a
              href={job.url}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-block text-sm text-blue-400 underline"
            >
              View job →
            </a>
          )}
        </div>
      ))}
    </div>
  );
}
