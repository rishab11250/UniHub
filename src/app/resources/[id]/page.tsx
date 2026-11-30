import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building,
  Layers,
  DoorClosed,
  Box,
  FileText,
  Calendar,
  AlertCircle,
  CalendarPlus,
  ShieldCheck,
  MapPin,
  Clock,
  Sparkles,
  ArrowRight,
  ChevronRight,
} from "lucide-react";
import { ResourceService } from "@/services/resource.service";
import { BookingLifecycleService } from "@/services/booking-lifecycle.service";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge, getCategoryIcon } from "@/components/shared/CategoryBadge";
import { ResourceCard } from "@/components/resources/ResourceCard";
import { UnavailableTimesPanel } from "@/components/resources/UnavailableTimesPanel";

interface ResourceDetailPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function ResourceDetailPage({
  params,
}: ResourceDetailPageProps) {
  const { id } = await params;

  let resource = null;
  let relatedResources: any[] = [];
  let inventorySummaryItem = null;

  try {
    resource = await ResourceService.getResourceById(id);
    if (resource) {
      // Fetch related items in same category
      const relatedRes = await ResourceService.listResources({
        category: resource.category,
        page: 1,
        limit: 3,
        status: "active",
      });
      relatedResources = relatedRes.data.filter((r) => r._id !== id).slice(0, 2);

      // Fetch live inventory snapshot
      const invSummary = await BookingLifecycleService.getManagerInventorySummary();
      inventorySummaryItem = invSummary.find((i) => i._id === id);
    }
  } catch {
    resource = null;
  }

  if (!resource) {
    notFound();
  }

  const isAvailable = resource.status === "active";
  const liveAvailable = inventorySummaryItem ? inventorySummaryItem.availableQuantity : resource.totalQuantity;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Breadcrumb & Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground min-w-0">
          <Link href="/resources" className="hover:text-foreground transition-colors shrink-0">
            Catalog
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
          <Link
            href={`/resources?category=${encodeURIComponent(resource.category)}`}
            className="hover:text-foreground transition-colors shrink-0"
          >
            {resource.category}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
          <span className="font-semibold text-foreground truncate max-w-[180px] sm:max-w-[260px]">
            {resource.name}
          </span>
        </div>

        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs w-fit shrink-0">
          <Link href="/resources">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Catalog</span>
          </Link>
        </Button>
      </div>

      {/* Main 2-Col Content */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3 items-start min-w-0">
        {/* Left Column: Media & Specifications (2 cols) */}
        <div className="space-y-6 lg:col-span-2 min-w-0">
          {/* Visual Asset Showcase Banner */}
          <div className="relative h-56 sm:h-80 w-full overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-br from-muted/60 via-muted/30 to-muted/80 shadow-xs max-w-full">
            {resource.images && resource.images[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={resource.images[0]}
                alt={resource.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center text-muted-foreground/30 gap-3">
                {getCategoryIcon(resource.category, "h-16 w-16 sm:h-20 sm:w-20 stroke-[1]")}
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/50">
                  {resource.category}
                </span>
              </div>
            )}

            <div className="absolute top-3 left-3 max-w-[60%] rounded-md bg-background/90 backdrop-blur-sm shadow-xs">
              <CategoryBadge category={resource.category} />
            </div>
            <div className="absolute top-3 right-3 rounded-md bg-background/90 backdrop-blur-sm shadow-xs">
              <StatusBadge status={resource.status} />
            </div>
          </div>

          {/* Title & Description Card */}
          <Card className="border border-border/80 bg-card p-5 sm:p-8 space-y-5 min-w-0">
            <div>
              <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-foreground break-words">
                {resource.name}
              </h1>
              <p className="mt-3 text-xs sm:text-sm text-muted-foreground leading-relaxed whitespace-pre-line break-words">
                {resource.description}
              </p>
            </div>

            {/* Specifications Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-border/60">
              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                  <Box className="h-3.5 w-3.5 text-primary" />
                  <span>Fleet Size</span>
                </span>
                <p className="text-sm font-bold text-foreground">
                  {resource.totalQuantity} units
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                  <Building className="h-3.5 w-3.5 text-primary" />
                  <span>Building</span>
                </span>
                <p className="text-sm font-bold text-foreground">
                  {resource.location.building}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  <span>Floor</span>
                </span>
                <p className="text-sm font-bold text-foreground">
                  Floor {resource.location.floor}
                </p>
              </div>

              <div className="space-y-1">
                <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                  <DoorClosed className="h-3.5 w-3.5 text-primary" />
                  <span>Room / Lab</span>
                </span>
                <p className="text-sm font-bold text-foreground">
                  Rm {resource.location.room}
                </p>
              </div>
            </div>

            {/* Guidelines & Safety Instructions */}
            {resource.instructions && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-primary">
                  <FileText className="h-4 w-4" />
                  <span>Handling Instructions &amp; Campus Policy</span>
                </div>
                <p className="text-xs text-foreground/80 whitespace-pre-wrap leading-relaxed">
                  {resource.instructions}
                </p>
              </div>
            )}
          </Card>

          {/* Unavailable Times Panel (Next 14 Days, IST) */}
          <UnavailableTimesPanel
            resourceId={resource._id}
            resourceStatus={resource.status}
          />

          {/* Related Campus Resources */}
          {relatedResources.length > 0 && (
            <div className="space-y-4 pt-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-foreground">
                  Related in {resource.category}
                </h3>
                <Link
                  href={`/resources?category=${encodeURIComponent(resource.category)}`}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  View all &rarr;
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {relatedResources.map((rel) => (
                  <ResourceCard key={rel._id} resource={rel} />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Sticky Reservation Action Panel */}
        <div className="space-y-6 lg:sticky lg:top-24">
          <Card className="border border-border/80 bg-card p-6 shadow-sm space-y-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Reservation Status
              </span>
              <div className="mt-2 flex items-center justify-between">
                <StatusBadge status={resource.status} />
                <span className="text-xs text-muted-foreground">
                  ID: <span className="font-mono text-foreground">{resource._id.slice(-6)}</span>
                </span>
              </div>
            </div>

            {/* Live Capacity Metric */}
            <div className="rounded-xl border border-border/80 bg-muted/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Available Capacity Now:</span>
                <span className="text-base font-bold text-emerald-600 dark:text-emerald-400">
                  {liveAvailable} / {resource.totalQuantity} units
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{
                    width: `${Math.max(5, Math.min(100, (liveAvailable / resource.totalQuantity) * 100))}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground leading-tight">
                Live availability is calculated continuously across scheduled bookings.
              </p>
            </div>

            {/* Primary Action Button */}
            {isAvailable ? (
              <div className="space-y-2.5">
                <Button size="lg" className="w-full gap-2 font-semibold shadow-md shadow-primary/15" asChild>
                  <Link href={`/resources/${resource._id}/book`}>
                    <CalendarPlus className="h-4 w-4" />
                    <span>Reserve This Resource</span>
                  </Link>
                </Button>
                <p className="text-center text-[11px] text-muted-foreground">
                  Requests are verified against active campus schedules.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-amber-800 dark:text-amber-300">
                <AlertCircle className="h-4 w-4 mb-1 text-amber-600" />
                This resource is currently marked as {resource.status} and cannot accept new bookings.
              </div>
            )}

            {/* Pickup & Verification Checklist */}
            <div className="space-y-3 pt-3 border-t border-border/60 text-xs">
              <h4 className="font-semibold text-foreground">Reservation Terms</h4>
              <ul className="space-y-2 text-muted-foreground text-[11px]">
                <li className="flex items-start gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>Zero-conflict guarantee ensures your time slot is preserved.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Clock className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>Free cancellation allowed prior to reservation start time.</span>
                </li>
                <li className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>Check-in desk located at {resource.location.building}, Rm {resource.location.room}.</span>
                </li>
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
