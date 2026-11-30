"use client";

import * as React from "react";
import Link from "next/link";
import { MapPin, Box, ArrowRight, CalendarPlus, Sparkles } from "lucide-react";
import { IResource } from "@/types";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge, getCategoryIcon } from "@/components/shared/CategoryBadge";

interface ResourceCardProps {
  resource: IResource;
  bookingParams?: {
    from?: string;
    to?: string;
    quantity?: number;
  };
}

export function ResourceCard({ resource, bookingParams }: ResourceCardProps) {
  const isAvailable = resource.status === "active";
  const usable = resource.totalQuantity - (resource.maintenanceQuantity || 0);
  const [imgError, setImgError] = React.useState(false);

  const bookHref = React.useMemo(() => {
    const base = `/resources/${resource._id}/book`;
    if (!bookingParams?.from || !bookingParams?.to) return base;
    const sp = new URLSearchParams({
      from: bookingParams.from,
      to: bookingParams.to,
    });
    if (bookingParams.quantity && bookingParams.quantity > 1) {
      sp.set("quantity", String(bookingParams.quantity));
    }
    return `${base}?${sp.toString()}`;
  }, [resource._id, bookingParams]);

  return (
    <Card className="group flex flex-col justify-between overflow-hidden border border-border/80 bg-card transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg">
      <div>
        {/* Visual Asset Thumbnail Banner */}
        <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-muted/60 via-muted/30 to-muted/80 border-b border-border/60">
          {resource.images && resource.images[0] && !imgError ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resource.images[0]}
              alt={resource.name}
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground/40 group-hover:text-primary/60 transition-colors">
              {getCategoryIcon(resource.category, "h-14 w-14 stroke-[1.2]")}
            </div>
          )}

          {/* Top Overlays */}
          <div className="absolute top-3 left-3 rounded-md bg-background/90 backdrop-blur-sm shadow-xs">
            <CategoryBadge category={resource.category} />
          </div>
          <div className="absolute top-3 right-3 rounded-md bg-background/90 backdrop-blur-sm shadow-xs">
            <StatusBadge status={resource.status} />
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-3">
          <div>
            <Link href={`/resources/${resource._id}`}>
              <h3 className="text-base font-bold tracking-tight text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                {resource.name}
              </h3>
            </Link>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
              {resource.description}
            </p>
          </div>

          <div className="space-y-2 pt-1 border-t border-border/50 text-xs text-muted-foreground">
            {/* Location */}
            <div className="flex items-center gap-1.5 text-foreground/80">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span className="truncate">
                {resource.location.building}, Rm {resource.location.room}
              </span>
            </div>

            {/* Fleet Capacity Status */}
            <div className="flex items-center justify-between text-xs pt-1">
              <span className="flex items-center gap-1">
                <Box className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span>
                  {typeof resource.availableQuantity === "number"
                    ? "Available for period:"
                    : "Total Fleet:"}
                </span>
              </span>
              <span className="font-semibold text-foreground">
                {typeof resource.availableQuantity === "number"
                  ? `${resource.availableQuantity} / ${resource.totalQuantity} unit${resource.totalQuantity > 1 ? "s" : ""}`
                  : `${resource.totalQuantity} unit${resource.totalQuantity > 1 ? "s" : ""}`}
              </span>
            </div>

            {/* Progress bar visual */}
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isAvailable ? "bg-emerald-500" : "bg-amber-500"
                }`}
                style={{
                  width: `${Math.max(10, Math.min(100, (usable / resource.totalQuantity) * 100))}%`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Card Actions */}
      <CardFooter className="border-t border-border/60 bg-muted/20 p-3.5 flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 text-xs h-8 border-border/80"
          asChild
        >
          <Link href={`/resources/${resource._id}`}>
            <span>View Specs</span>
          </Link>
        </Button>

        {isAvailable ? (
          <Button
            size="sm"
            className="flex-1 gap-1 text-xs h-8 shadow-xs font-semibold"
            asChild
          >
            <Link href={bookHref}>
              <CalendarPlus className="h-3.5 w-3.5" />
              <span>Reserve</span>
            </Link>
          </Button>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            disabled
            className="flex-1 text-xs h-8 opacity-60"
          >
            <span>Unavailable</span>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
