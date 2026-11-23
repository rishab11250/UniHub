import Link from "next/link";
import { CalendarCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

interface BookingEmptyStateProps {
  title?: string;
  description?: string;
}

export function BookingEmptyState({
  title = "No active bookings",
  description = "You do not have any active resource reservations at this time.",
}: BookingEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-16 text-center shadow-sm">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner">
        <CalendarCheck className="h-7 w-7" />
      </div>

      <h3 className="mt-4 text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h3>

      <p className="mt-1.5 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>

      <div className="mt-6">
        <Button size="sm" asChild className="gap-2">
          <Link href="/resources">
            <span>Explore Campus Catalog</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
