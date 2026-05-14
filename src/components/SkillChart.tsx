import type { SkillSignal } from "@/lib/job-radar/types";

export function SkillChart({ skills }: { skills: SkillSignal[] }) {
  if (skills.length === 0) {
    return <div className="text-sm text-gray-500">No skill signals yet.</div>;
  }
  return (
    <div className="space-y-3">
      {skills.map((skill) => (
        <div key={skill.skill}>
          <div className="flex justify-between text-sm text-gray-300">
            <span>{skill.skill}</span>
            <span className="text-gray-500">{skill.count}</span>
          </div>
          <div className="h-2 rounded bg-gray-800">
            <div
              className="h-2 rounded bg-emerald-400"
              style={{ width: `${skill.percentage ?? 0}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
