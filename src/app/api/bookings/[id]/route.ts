import { NextRequest } from "next/server";
import { BookingService } from "@/services/booking.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id || id.trim() === "") {
      return Response.json(
        { success: false, error: "Booking identifier is required" },
        { status: 400 }
      );
    }

    const booking = await BookingService.getBookingById(id.trim());

    if (!booking) {
      return Response.json(
        { success: false, error: "Booking not found" },
        { status: 404 }
      );
    }

    return Response.json({ success: true, data: booking }, { status: 200 });
  } catch (error) {
    console.error("GET /api/bookings/[id] error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to fetch booking details",
      },
      { status: 500 }
    );
  }
}
