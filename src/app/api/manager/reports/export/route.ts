import { NextRequest } from "next/server";
import { AnalyticsService } from "@/services/analytics.service";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const type = (searchParams.get("type") || "resources") as
      | "resources"
      | "bookings"
      | "utilization"
      | "overdue";

    if (!["resources", "bookings", "utilization", "overdue"].includes(type)) {
      return Response.json(
        {
          success: false,
          error: "Invalid export type. Must be resources, bookings, utilization, or overdue.",
        },
        { status: 400 }
      );
    }

    const range = searchParams.get("range") || "30d";
    const startStr = searchParams.get("startDate");
    const endStr = searchParams.get("endDate");
    const category = searchParams.get("category") || undefined;
    const search = searchParams.get("search") || undefined;

    const startDate = startStr ? new Date(startStr) : undefined;
    const endDate = endStr ? new Date(endStr) : undefined;

    const { filename, csv } = await AnalyticsService.generateCSV(type, {
      range,
      startDate,
      endDate,
      category,
      search,
    });

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("GET /api/manager/reports/export error:", error);
    return Response.json(
      { success: false, error: "Failed to export CSV report" },
      { status: 500 }
    );
  }
}
