import { NextRequest } from "next/server";
import mongoose from "mongoose";
import { ResourceService } from "@/services/resource.service";
import { updateResourceSchema } from "@/validators/resource.schema";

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
        { success: false, error: "Invalid resource ID format" },
        { status: 400 }
      );
    }

    const resource = await ResourceService.getResourceById(id);

    if (!resource) {
      return Response.json(
        { success: false, error: "Resource not found" },
        { status: 404 }
      );
    }

    return Response.json({ success: true, data: resource }, { status: 200 });
  } catch (error) {
    console.error("GET /api/resources/[id] error:", error);
    return Response.json(
      { success: false, error: "Failed to fetch resource" },
      { status: 500 }
    );
  }
}

export async function PATCH(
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

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return Response.json(
        { success: false, error: "Update payload must be valid JSON object" },
        { status: 400 }
      );
    }

    const parsed = updateResourceSchema.safeParse(body);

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

    const updated = await ResourceService.updateResource(id, parsed.data);

    if (!updated) {
      return Response.json(
        { success: false, error: "Resource not found" },
        { status: 404 }
      );
    }

    return Response.json(
      {
        success: true,
        data: updated,
        message: "Resource updated successfully",
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error?.name === "CommitmentViolationError") {
      return Response.json(
        { success: false, error: error.message },
        { status: 409 }
      );
    }
    console.error("PATCH /api/resources/[id] error:", error);
    return Response.json(
      { success: false, error: "Failed to update resource" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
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

    const { resource, alreadyInactive } =
      await ResourceService.deactivateResource(id);

    if (!resource) {
      return Response.json(
        { success: false, error: "Resource not found" },
        { status: 404 }
      );
    }

    if (alreadyInactive) {
      return Response.json(
        {
          success: true,
          data: resource,
          message: "Resource is already inactive",
        },
        { status: 200 }
      );
    }

    return Response.json(
      {
        success: true,
        data: resource,
        message: "Resource deactivated safely",
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error?.name === "CommitmentViolationError") {
      return Response.json(
        { success: false, error: error.message },
        { status: 409 }
      );
    }
    console.error("DELETE /api/resources/[id] error:", error);
    return Response.json(
      { success: false, error: "Failed to deactivate resource" },
      { status: 500 }
    );
  }
}
