import { AnalyticsService } from "@/services/analytics.service";
import { ManagerAnalyticsDashboard } from "@/components/manager/analytics/ManagerAnalyticsDashboard";

export const dynamic = "force-dynamic";

export default async function ManagerDashboardPage() {
  let initialData = null;

  try {
    initialData = await AnalyticsService.getDashboardAnalytics({ range: "30d" });
  } catch (err) {
    console.error("Failed to load dashboard analytics:", err);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <ManagerAnalyticsDashboard initialData={initialData} />
    </div>
  );
}
