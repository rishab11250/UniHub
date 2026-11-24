import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BookingService } from "@/services/booking.service";
import { Button } from "@/components/ui/button";
import { StudentBookingDetailsView } from "@/components/bookings/StudentBookingDetailsView";

interface BookingDetailPageProps {
  params: Promise<{ id: string }>;
}

export const dynamic = "force-dynamic";

export default async function BookingDetailPage({
  params,
}: BookingDetailPageProps) {
  const { id } = await params;

  let booking = null;
  try {
    booking = await BookingService.getBookingById(id);
  } catch {
    booking = null;
  }

  if (!booking) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back button */}
      <div className="mb-6">
        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs">
          <Link href="/my-bookings">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to My Bookings</span>
          </Link>
        </Button>
      </div>

      <StudentBookingDetailsView initialBooking={booking} />
    </div>
  );
}
