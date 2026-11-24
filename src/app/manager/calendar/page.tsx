import Link from "next/link";
import { ArrowLeft, Sparkles, Calendar as CalendarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import connectToDatabase from "@/lib/mongodb";
import Resource from "@/models/Resource";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { AnalyticsService } from "@/services/analytics.service";
import { BookingCalendar } from "@/components/manager/calendar/BookingCalendar";

export const dynamic = "force-dynamic";

export default async function ManagerCalendarPage() {
  await connectToDatabase();

  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1 - 7);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 14);

  let initialEvents: any[] = [];
  let resources: any[] = [];

  try {
    const [eventsRes, dbResources] = await Promise.all([
      AnalyticsService.getCalendarBookings({ start, end }),
      Resource.find({}).select("_id name category").sort({ name: 1 }).lean(),
    ]);

    initialEvents = eventsRes;
    resources = dbResources.map((r) => ({
      _id: r._id.toString(),
      name: r.name,
      category: r.category,
    }));
  } catch (err) {
    console.error("Failed to load initial calendar data:", err);
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back button */}
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href="/manager/dashboard">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Manager Portal</span>
          </Link>
        </Button>
      </div>

      <BookingCalendar
        initialEvents={initialEvents}
        categories={Array.from(RESOURCE_CATEGORIES)}
        resources={resources}
      />
    </div>
  );
}
