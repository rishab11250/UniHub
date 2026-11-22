import { NextRequest } from "next/server";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const range = searchParams.get("range") || "30d";
    const startStr = searchParams.get("startDate");
    const endStr = searchParams.get("endDate");

    const startDate = startStr ? new Date(startStr) : undefined;
    const endDate = endStr ? new Date(endStr) : undefined;

    const analytics = await AnalyticsService.getDashboardAnalytics({
      range,
      startDate,
      endDate,
    });

    // Provide both flat summary properties for backwards compatibility and nested structures
    const responseData = {
      ...analytics.summary,
      ...analytics,
    };

    return Response.json({ success: true, data: responseData }, { status: 200 });
  } catch (error) {
    console.error("GET /api/manager/dashboard error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to load manager dashboard statistics",
      },
      { status: 500 }
    );
  }
}
