import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { AvailabilityService } from "@/services/availability.service";
import { unavailableQuerySchema } from "@/validators/resource.schema";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return Response.json(
        { success: false, error: "Invalid resource ID format" },
        { status: 400 }
      );
    }

    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsed = unavailableQuerySchema.safeParse(searchParams);

    if (!parsed.success) {
      const firstIssue =
        parsed.error.issues[0]?.message || "Invalid query parameters";
      return Response.json(
        {
          success: false,
          error: firstIssue,
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { from, to, quantity } = parsed.data;

    try {
      const result = await AvailabilityService.getUnavailableWindows(
        id,
        from,
        to,
        quantity
      );
      return Response.json({ success: true, data: result }, { status: 200 });
    } catch (serviceErr: unknown) {
      if (
        serviceErr instanceof Error &&
        serviceErr.message === "Resource not found"
      ) {
        return Response.json(
          { success: false, error: "Resource not found" },
          { status: 404 }
        );
      }
      throw serviceErr;
    }
  } catch (error) {
    console.error("GET /api/resources/[id]/unavailable error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to calculate unavailable windows",
      },
      { status: 500 }
    );
  }
}
