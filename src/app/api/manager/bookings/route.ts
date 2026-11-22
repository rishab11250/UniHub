import { NextRequest } from "next/server";
import { BookingLifecycleService } from "@/services/booking-lifecycle.service";
import { managerBookingQuerySchema } from "@/validators/booking-lifecycle.schema";

export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = managerBookingQuerySchema.safeParse(searchParams);

    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: "Invalid query parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await BookingLifecycleService.listManagerBookings(parsed.data);
    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/manager/bookings error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to retrieve manager bookings queue",
      },
      { status: 500 }
    );
  }
}
