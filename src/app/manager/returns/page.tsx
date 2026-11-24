import Link from "next/link";
import { ArrowLeft, Sparkles, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookingLifecycleService } from "@/services/booking-lifecycle.service";
import { InventoryManagerView } from "@/components/manager/inventory/InventoryManagerView";

export const dynamic = "force-dynamic";

export default async function ManagerReturnsPage() {
  let inventory: any[] = [];
  let checkouts: any[] = [];

  try {
    const [invData, bookingsRes] = await Promise.all([
      BookingLifecycleService.getManagerInventorySummary(),
      BookingLifecycleService.listManagerBookings({ status: "issued", limit: 100 }),
    ]);
    inventory = invData;
    checkouts = bookingsRes.data;
  } catch (err) {
    console.error("Failed to load checkouts for returns desk:", err);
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
          <span>Active Check-in &amp; Physical Inspection</span>
        </Badge>
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <RotateCcw className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Equipment Returns &amp; Check-in Desk
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Process equipment check-ins, record physical wear conditions, and release units back into circulation.
            </p>
          </div>
        </div>
      </div>

      <InventoryManagerView
        initialInventory={inventory}
        initialCheckouts={checkouts}
        defaultTab="returns"
      />
    </div>
  );
}
