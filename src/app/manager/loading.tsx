export default function ManagerLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 animate-pulse space-y-6">
      <div className="h-10 w-64 rounded-lg bg-muted" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl border border-border/60 bg-muted/30" />
        ))}
      </div>
      <div className="h-96 rounded-xl border border-border/60 bg-muted/20" />
    </div>
  );
}
