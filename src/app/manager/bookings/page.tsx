import Link from "next/link";
import { CalendarDays, ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookingLifecycleService } from "@/services/booking-lifecycle.service";
import { ManagerBookingsQueue } from "@/components/manager/ManagerBookingsQueue";
import { IBooking } from "@/types";

export const dynamic = "force-dynamic";

type DashboardStats = Awaited<ReturnType<typeof BookingLifecycleService.getManagerDashboardStats>>;

export default async function ManagerBookingsPage() {
  let bookings: IBooking[] = [];
  let stats: DashboardStats = {
    totalBookings: 0,
    pendingCount: 0,
    approvedCount: 0,
    issuedCount: 0,
    overdueCount: 0,
    overdueBookings: [],
    recentActivity: [],
  };

  try {
    const [bookingsRes, statsRes] = await Promise.all([
      BookingLifecycleService.listManagerBookings({ page: 1, limit: 50 }),
      BookingLifecycleService.getManagerDashboardStats(),
    ]);

    bookings = bookingsRes.data;
    stats = statsRes;
  } catch (err) {
    console.error("Failed to load manager bookings:", err);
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

      {/* Header */}
      <div className="mb-8 border-b border-border/60 pb-6">
        <Badge
          variant="outline"
          className="mb-2 inline-flex items-center gap-1.5 border-primary/20 bg-primary/5 text-primary text-xs"
        >
          <Sparkles className="h-3 w-3" />
          <span>Operational Queue</span>
        </Badge>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CalendarDays className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Reservation Approvals &amp; Equipment Lifecycle
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Review student requests, check out hardware, and log returned condition.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Queue */}
      <ManagerBookingsQueue
        initialBookings={bookings}
        initialStats={stats}
      />
    </div>
  );
}
