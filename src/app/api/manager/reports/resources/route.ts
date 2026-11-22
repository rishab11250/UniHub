import { NextRequest } from "next/server";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "30d";
    const startStr = searchParams.get("startDate");
    const endStr = searchParams.get("endDate");
    const category = searchParams.get("category") || undefined;
    const search = searchParams.get("search") || undefined;
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "20", 10)));

    const { startDate, endDate } = AnalyticsService.resolveDateRange(
      range,
      startStr ? new Date(startStr) : undefined,
      endStr ? new Date(endStr) : undefined
    );

    const report = await AnalyticsService.getResourceUtilizationReport({
      startDate,
      endDate,
      category,
      search,
      page,
      limit,
    });

    return Response.json(
      {
        success: true,
        data: report.data,
        pagination: report.pagination,
        timeframe: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/manager/reports/resources error:", error);
    return Response.json(
      { success: false, error: "Failed to generate resource utilization report" },
      { status: 500 }
    );
  }
}
