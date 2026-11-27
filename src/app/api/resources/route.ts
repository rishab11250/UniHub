import { NextRequest } from "next/server";
import { ResourceService } from "@/services/resource.service";
import {
  createResourceSchema,
  resourceQuerySchema,
} from "@/validators/resource.schema";

export async function GET(request: NextRequest) {
  try {
    const searchParams = Object.fromEntries(request.nextUrl.searchParams);
    const parsedQuery = resourceQuerySchema.safeParse(searchParams);

    if (!parsedQuery.success) {
      const firstIssue = parsedQuery.error.issues[0]?.message || "Invalid query parameters";
      return Response.json(
        {
          success: false,
          error: firstIssue,
          details: parsedQuery.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = await ResourceService.listResources(parsedQuery.data);
    return Response.json(result, { status: 200 });
  } catch (error) {
    console.error("GET /api/resources error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to retrieve resources. Please try again later.",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    if (!body) {
      return Response.json(
        {
          success: false,
          error: "Request body is required and must be valid JSON",
        },
        { status: 400 }
      );
    }

    const parsed = createResourceSchema.safeParse(body);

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

    const created = await ResourceService.createResource(parsed.data);

    return Response.json(
      {
        success: true,
        data: created,
        message: "Resource created successfully",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/resources error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to create resource. Please try again later.",
      },
      { status: 500 }
    );
  }
}
