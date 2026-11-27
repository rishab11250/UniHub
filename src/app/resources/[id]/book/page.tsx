import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ChevronRight, AlertTriangle, CalendarCheck, Sparkles } from "lucide-react";
import { ResourceService } from "@/services/resource.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookingForm } from "@/components/bookings/BookingForm";

interface BookPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    from?: string;
    to?: string;
    quantity?: string;
  }>;
}

export const dynamic = "force-dynamic";

export default async function BookResourcePage({ params, searchParams }: BookPageProps) {
  const { id } = await params;
  const { from, to, quantity } = (await searchParams) || {};
  const parsedQty = quantity ? Math.max(1, parseInt(quantity, 10) || 1) : undefined;

  let resource = null;
  try {
    resource = await ResourceService.getResourceById(id);
  } catch {
    resource = null;
  }

  if (!resource) {
    notFound();
  }

  if (resource.status !== "active") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">
          Resource Unavailable for Reservation
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          &quot;{resource.name}&quot; is currently marked as{" "}
          <strong className="text-foreground capitalize">{resource.status}</strong>{" "}
          and cannot accept new reservation requests at this time.
        </p>
        <div className="pt-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/resources">Return to Campus Catalog</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Breadcrumb Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/resources" className="hover:text-foreground transition-colors">
            Catalog
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
          <Link href={`/resources/${resource._id}`} className="hover:text-foreground transition-colors truncate max-w-[180px]">
            {resource.name}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
          <span className="font-semibold text-foreground">Reserve</span>
        </div>

        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs w-fit">
          <Link href={`/resources/${resource._id}`}>
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Resource Specs</span>
          </Link>
        </Button>
      </div>

      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/5 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          <Sparkles className="h-3 w-3" />
          <span>Campus Reservation Desk</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
          Book: {resource.name}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Specify your reservation time window and student credentials. The capacity engine guarantees zero double-booking.
        </p>
      </div>

      {/* Interactive Booking Form */}
      <BookingForm
        resource={resource}
        initialFrom={from}
        initialTo={to}
        initialQuantity={parsedQty}
      />
    </div>
  );
}
