import { CalendarCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { StudentBookingsView } from "@/components/bookings/StudentBookingsView";

export default function MyBookingsPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-8 border-b border-border/60 pb-6">
        <Badge
          variant="outline"
          className="mb-2 inline-flex items-center gap-1.5 border-primary/20 bg-primary/5 text-primary text-xs"
        >
          <Sparkles className="h-3 w-3" />
          <span>Student Portal</span>
        </Badge>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <CalendarCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              My Resource Reservations
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Track approval status, scheduled pickup times, and equipment return logs.
            </p>
          </div>
        </div>
      </div>

      <StudentBookingsView />
    </div>
  );
}
