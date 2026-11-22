import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { BookingLifecycleService } from "@/services/booking-lifecycle.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return Response.json(
        { success: false, error: "Invalid booking ID format" },
        { status: 400 }
      );
    }

    const activity = await BookingLifecycleService.getBookingActivity(id);
    return Response.json({ success: true, data: activity }, { status: 200 });
  } catch (error) {
    console.error("GET /api/bookings/[id]/activity error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to load booking activity log",
      },
      { status: 500 }
    );
  }
}
