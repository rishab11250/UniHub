import { Boxes, Sparkles, SlidersHorizontal, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ResourceList } from "@/components/resources/ResourceList";
import { ResourceService } from "@/services/resource.service";
import { IResource } from "@/types";

export const dynamic = "force-dynamic";

interface ResourcesPageProps {
  searchParams: Promise<{
    category?: string;
    search?: string;
  }>;
}

export default async function ResourcesPage({ searchParams }: ResourcesPageProps) {
  const { category: queryCategory, search: querySearch } = (await searchParams) || {};
  let resources: IResource[] = [];

  try {
    const response = await ResourceService.listResources({
      page: 1,
      limit: 100,
      category: queryCategory && queryCategory !== "all" ? queryCategory : undefined,
      search: querySearch || undefined,
    });
    resources = response.data;
  } catch {
    resources = [];
  }

  const activeCount = resources.filter((r) => r.status === "active").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="mb-8 border-b border-border/70 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <Badge
              variant="outline"
              className="gap-1.5 border-primary/20 bg-primary/5 text-primary text-xs"
            >
              <Sparkles className="h-3 w-3" />
              <span>Campus Catalog &amp; Directory</span>
            </Badge>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{activeCount} items available now</span>
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/10 to-primary/20 text-primary border border-primary/20">
              <Boxes className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Campus Resources
              </h1>
              <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
                Explore specialized hardware, production rigs, computing workstations, and lab spaces.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Filterable List */}
      <ResourceList
        initialResources={resources}
        initialCategory={queryCategory || "all"}
      />
    </div>
  );
}
