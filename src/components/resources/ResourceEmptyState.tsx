import Link from "next/link";
import { PackageSearch, PlusCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ResourceEmptyStateProps {
  title?: string;
  description?: string;
  hasFilter?: boolean;
  onResetFilters?: () => void;
}

export function ResourceEmptyState({
  title = "No campus resources found",
  description = "No resources match your current search or filter criteria. Try adjusting your query or explore other campus categories.",
  hasFilter = false,
  onResetFilters,
}: ResourceEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner">
        <PackageSearch className="h-7 w-7" />
      </div>

      <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h3>

      <p className="mt-1.5 max-w-md text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {hasFilter && onResetFilters && (
          <Button
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="gap-2"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Filters</span>
          </Button>
        )}

        <Button variant="default" size="sm" asChild className="gap-2">
          <Link href="/manager/resources">
            <PlusCircle className="h-3.5 w-3.5" />
            <span>Register New Resource</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
