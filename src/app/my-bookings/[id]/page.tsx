import { notFound } from "next/navigation";
import { BookingService } from "@/services/booking.service";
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
      <StudentBookingDetailsView initialBooking={booking} />
    </div>
  );
}
