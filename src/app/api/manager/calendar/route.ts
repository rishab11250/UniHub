import { NextRequest } from "next/server";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const startParam = searchParams.get("start");
    const endParam = searchParams.get("end");
    const resourceId = searchParams.get("resourceId") || undefined;
    const category = searchParams.get("category") || undefined;
    const status = searchParams.get("status") || undefined;

    const now = new Date();
    // Default to a 6-week window covering previous and next weeks
    const start = startParam
      ? new Date(startParam)
      : new Date(now.getFullYear(), now.getMonth(), 1 - 7);
    const end = endParam
      ? new Date(endParam)
      : new Date(now.getFullYear(), now.getMonth() + 1, 14);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return Response.json(
        { success: false, error: "Invalid date format for start or end" },
        { status: 400 }
      );
    }

    const events = await AnalyticsService.getCalendarBookings({
      start,
      end,
      resourceId,
      category,
      status,
    });

    return Response.json({ success: true, data: events }, { status: 200 });
  } catch (error) {
    console.error("GET /api/manager/calendar error:", error);
    return Response.json(
      { success: false, error: "Failed to retrieve calendar events" },
      { status: 500 }
    );
  }
}
