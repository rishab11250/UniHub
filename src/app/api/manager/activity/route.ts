import { NextRequest } from "next/server";
import connectToDatabase from "@/lib/mongodb";
import ActivityLog from "@/models/ActivityLog";
import Booking from "@/models/Booking";

export async function GET(request: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.max(1, Math.min(100, parseInt(searchParams.get("limit") || "20", 10)));
    const action = searchParams.get("action") || undefined;

    const query: Record<string, unknown> = {};
    if (action && action !== "all") {
      query.action = action;
    }

    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      ActivityLog.find(query)
        .populate({
          path: "bookingId",
          select: "bookingCode studentName studentEmail quantity resourceId status",
          populate: {
            path: "resourceId",
            select: "name category location",
          },
        })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      ActivityLog.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    const formattedLogs = logs.map((log) => {
      const bObj = log.bookingId && typeof log.bookingId === "object" ? (log.bookingId as any) : null;
      const resObj = bObj?.resourceId && typeof bObj.resourceId === "object" ? (bObj.resourceId as any) : null;

      return {
        _id: log._id.toString(),
        bookingId: bObj?._id?.toString() || log.bookingId?.toString() || "",
        bookingCode: bObj?.bookingCode || "",
        resourceName: resObj?.name || "Campus Resource",
        category: resObj?.category || "Equipment",
        studentName: bObj?.studentName || "",
        studentEmail: bObj?.studentEmail || "",
        action: log.action,
        description: log.description,
        actor: log.actor,
        metadata: log.metadata,
        createdAt: log.createdAt instanceof Date ? log.createdAt.toISOString() : String(log.createdAt),
      };
    });

    return Response.json(
      {
        success: true,
        data: formattedLogs,
        pagination: {
          total,
          page,
          limit,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/manager/activity error:", error);
    return Response.json(
      { success: false, error: "Failed to load activity logs" },
      { status: 500 }
    );
  }
}
