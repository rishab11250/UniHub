import { NextRequest } from "next/server";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(_request: NextRequest) {
  try {
    const overdueReport = await AnalyticsService.getOverdueReport();
    return Response.json(
      {
        success: true,
        data: overdueReport,
        total: overdueReport.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/manager/reports/overdue error:", error);
    return Response.json(
      { success: false, error: "Failed to generate overdue equipment report" },
      { status: 500 }
    );
  }
}
