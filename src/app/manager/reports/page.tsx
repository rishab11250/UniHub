import Link from "next/link";
import { ArrowLeft, Sparkles, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import connectToDatabase from "@/lib/mongodb";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { AnalyticsService } from "@/services/analytics.service";
import { ReportsDashboard } from "@/components/manager/reports/ReportsDashboard";

export const dynamic = "force-dynamic";

export default async function ManagerReportsPage() {
  await connectToDatabase();

  const { startDate, endDate } = AnalyticsService.resolveDateRange("30d");

  let initialResourceRows: any[] = [];
  let initialCategoryRows: any[] = [];

  try {
    const [resReport, catReport] = await Promise.all([
      AnalyticsService.getResourceUtilizationReport({
        startDate,
        endDate,
        page: 1,
        limit: 15,
      }),
      AnalyticsService.getCategoryUtilizationReport({
        startDate,
        endDate,
      }),
    ]);

    initialResourceRows = resReport.data;
    initialCategoryRows = catReport;
  } catch (err) {
    console.error("Failed to load initial reports data:", err);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back button */}
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href="/manager/dashboard">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Manager Portal</span>
          </Link>
        </Button>
      </div>

      <ReportsDashboard
        initialResourceRows={initialResourceRows}
        initialCategoryRows={initialCategoryRows}
        categories={Array.from(RESOURCE_CATEGORIES)}
      />
    </div>
  );
}
