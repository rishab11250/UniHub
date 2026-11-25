import { NextRequest } from "next/server";
import mongoose from "mongoose";
import {
  BookingLifecycleService,
  InvalidStateTransitionError,
  BookingExpiredError,
  TransactionConflictError,
  TransactionsUnsupportedError,
} from "@/services/booking-lifecycle.service";
import { CapacityConflictError } from "@/services/booking.service";
import { approveBookingSchema } from "@/validators/booking-lifecycle.schema";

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
    const parsed = approveBookingSchema.safeParse(body);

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
      const updated = await BookingLifecycleService.approveBooking(
        id,
        parsed.data.managerNotes
      );

      return Response.json(
        {
          success: true,
          data: updated,
          message: "Booking request approved successfully",
        },
        { status: 200 }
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

      if (
        err instanceof InvalidStateTransitionError ||
        err instanceof BookingExpiredError ||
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

      if (err instanceof Error) {
        if (err.name === "NotFoundError") {
          return Response.json(
            { success: false, error: err.message },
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
    console.error("POST /api/bookings/[id]/approve error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to approve booking request",
      },
      { status: 500 }
    );
  }
}
