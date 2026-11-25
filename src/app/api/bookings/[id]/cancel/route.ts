import { NextRequest } from "next/server";
import mongoose from "mongoose";
import {
  BookingLifecycleService,
  InvalidStateTransitionError,
  ForbiddenActionError,
  TransactionConflictError,
  TransactionsUnsupportedError,
} from "@/services/booking-lifecycle.service";
import { cancelBookingSchema } from "@/validators/booking-lifecycle.schema";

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

    const body = await request.json().catch(() => ({}));
    const parsed = cancelBookingSchema.safeParse(body);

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
      const updated = await BookingLifecycleService.cancelBooking(
        id,
        parsed.data.studentEmail,
        parsed.data.cancellationReason,
        !parsed.data.studentEmail // If no studentEmail passed, treat as manager action
      );

      return Response.json(
        {
          success: true,
          data: updated,
          message: "Reservation cancelled successfully",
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

      if (err instanceof ForbiddenActionError) {
        return Response.json(
          { success: false, error: err.message },
          { status: 403 }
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
    console.error("POST /api/bookings/[id]/cancel error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to cancel reservation",
      },
      { status: 500 }
    );
  }
}
