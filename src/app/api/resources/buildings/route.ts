import { ResourceService } from "@/services/resource.service";

export async function GET() {
  try {
    const buildings = await ResourceService.listBuildings();
    return Response.json({ success: true, data: buildings }, { status: 200 });
  } catch (error) {
    console.error("GET /api/resources/buildings error:", error);
    return Response.json(
      {
        success: false,
        error: "Failed to retrieve buildings list.",
      },
      { status: 500 }
    );
  }
}
