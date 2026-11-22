import { NextRequest } from "next/server";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "30d";
    const startStr = searchParams.get("startDate");
    const endStr = searchParams.get("endDate");

    const { startDate, endDate } = AnalyticsService.resolveDateRange(
      range,
      startStr ? new Date(startStr) : undefined,
      endStr ? new Date(endStr) : undefined
    );

    const categories = await AnalyticsService.getCategoryUtilizationReport({
      startDate,
      endDate,
    });

    return Response.json(
      {
        success: true,
        data: categories,
        timeframe: {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/manager/reports/categories error:", error);
    return Response.json(
      { success: false, error: "Failed to generate category utilization report" },
      { status: 500 }
    );
  }
}
