export default function RootLoading() {
  return (
    <div className="mx-auto flex min-h-[50vh] max-w-7xl flex-col items-center justify-center px-4 py-16">
      <div className="relative flex items-center justify-center">
        <div className="h-12 w-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
      </div>
      <p className="mt-4 text-xs font-medium text-muted-foreground animate-pulse">
        Loading UniHub campus resources...
      </p>
    </div>
  );
}
