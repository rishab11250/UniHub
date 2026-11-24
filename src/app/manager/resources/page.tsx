import { Boxes } from "lucide-react";
import { ResourceService } from "@/services/resource.service";
import { ManagerResourceTable } from "@/components/resources/ManagerResourceTable";
import { IResource } from "@/types";

export const dynamic = "force-dynamic";

export default async function ManagerResourcesPage() {
  let resources: IResource[] = [];

  try {
    const response = await ResourceService.listResources({
      page: 1,
      limit: 50,
    });
    resources = response.data;
  } catch {
    resources = [];
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 min-w-0 max-w-full">
      {/* Header */}
      <div className="mb-8 border-b border-border/60 pb-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Resource Management
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Register facilities, update status flags, and safely manage campus resources.
            </p>
          </div>
        </div>
      </div>

      <ManagerResourceTable initialResources={resources} />
    </div>
  );
}
