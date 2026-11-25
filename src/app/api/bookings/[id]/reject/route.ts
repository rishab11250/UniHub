import { NextRequest } from "next/server";
import mongoose from "mongoose";
import {
  BookingLifecycleService,
  InvalidStateTransitionError,
  TransactionConflictError,
  TransactionsUnsupportedError,
} from "@/services/booking-lifecycle.service";
import { rejectBookingSchema } from "@/validators/booking-lifecycle.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(
  request: NextRequest,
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

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return Response.json(
        {
          success: false,
          error: "Request body must be a valid JSON object containing a reason",
        },
        { status: 400 }
      );
    }

    const parsed = rejectBookingSchema.safeParse(body);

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
      const updated = await BookingLifecycleService.rejectBooking(
        id,
        parsed.data.reason,
        parsed.data.managerNotes
      );

      return Response.json(
        {
          success: true,
          data: updated,
          message: "Booking request rejected successfully",
        },
        { status: 200 }
      );
    } catch (err: unknown) {
      if (
        err instanceof InvalidStateTransitionError ||
        err instanceof TransactionConflictError
      ) {
        return Response.json(
          { success: false, error: err.message },
          { status: 409 }
        );
      }

      if (err instanceof TransactionsUnsupportedError) {
        return Response.json(
          { success: false, error: err.message },
          { status: 503 }
        );
      }

      if (err instanceof Error && err.name === "NotFoundError") {
        return Response.json(
          { success: false, error: err.message },
          { status: 404 }
        );
      }

      throw err;
    }
  } catch (error) {
    console.error("POST /api/bookings/[id]/reject error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to reject booking request",
      },
      { status: 500 }
    );
  }
}
