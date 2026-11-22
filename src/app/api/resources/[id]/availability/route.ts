import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { AvailabilityService } from "@/services/availability.service";
import { availabilityQuerySchema } from "@/validators/booking.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { id } = await context.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return Response.json(
        { success: false, error: "Invalid resource ID format" },
        { status: 400 }
      );
    }

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = availabilityQuerySchema.safeParse(searchParams);

    if (!parsed.success) {
      return Response.json(
        {
          success: false,
          error: "Invalid availability query parameters",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { startAt, endAt, quantity } = parsed.data;

    try {
      const result = await AvailabilityService.checkAvailability(
        id,
        startAt,
        endAt,
        quantity
      );

      return Response.json({ success: true, data: result }, { status: 200 });
    } catch (serviceErr: unknown) {
      if (serviceErr instanceof Error && serviceErr.message === "Resource not found") {
        return Response.json(
          { success: false, error: "Resource not found" },
          { status: 404 }
        );
      }
      throw serviceErr;
    }
  } catch (error) {
    console.error("GET /api/resources/[id]/availability error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to calculate resource availability",
      },
      { status: 500 }
    );
  }
}
