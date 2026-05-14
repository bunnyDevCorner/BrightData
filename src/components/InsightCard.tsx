type InsightCardProps = {
  title: string;
  body: string;
};

export function InsightCard({ title, body }: InsightCardProps) {
  return (
    <div className="rounded-2xl border border-emerald-900/50 bg-emerald-950/30 p-4">
      <div className="text-xs uppercase tracking-wide text-emerald-400">
        {title}
      </div>
      <div className="mt-1 text-sm text-gray-200">{body}</div>
    </div>
  );
}
