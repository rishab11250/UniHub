import { NextRequest } from "next/server";
import {
  BookingService,
  CapacityConflictError,
} from "@/services/booking.service";
import {
  createBookingSchema,
  bookingQuerySchema,
} from "@/validators/booking.schema";

export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = bookingQuerySchema.safeParse(searchParams);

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

    const result = await BookingService.listBookings(parsed.data);
    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to retrieve bookings",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return Response.json(
        {
          success: false,
          error: "Request body must be a valid JSON object",
        },
        { status: 400 }
      );
    }

    const parsed = createBookingSchema.safeParse(body);

    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: "Validation failed",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    try {
      const created = await BookingService.createBookingRequest(parsed.data);

      return Response.json(
        {
          success: true,
          data: created,
          message:
            "Booking request submitted successfully. Your request is pending manager approval and is not yet confirmed.",
        },
        { status: 201 }
      );
    } catch (err: unknown) {
      if (err instanceof CapacityConflictError) {
        return Response.json(
          {
            success: false,
            error: err.message,
            availableQuantity: err.availableQuantity,
            requestedQuantity: err.requestedQuantity,
          },
          { status: 409 }
        );
      }

      if (err instanceof Error) {
        if (err.name === "NotFoundError") {
          return Response.json(
            { success: false, error: "Resource not found" },
            { status: 404 }
          );
        }
        if (err.name === "InactiveResourceError") {
          return Response.json(
            { success: false, error: err.message },
            { status: 400 }
          );
        }
      }

      throw err;
    }
  } catch (error) {
    console.error("POST /api/bookings error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to process booking request. Please try again later.",
      },
      { status: 500 }
    );
  }
}
