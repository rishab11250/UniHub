import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Resource from "@/models/Resource";
import Booking from "@/models/Booking";
import { AvailabilityResult } from "@/types";

export interface ReservationWindowLike {
  status: string;
  startAt: Date | string;
  endAt: Date | string;
  returnedAt?: Date | string | null;
  quantity: number;
}

/**
 * Pure helper that computes peak concurrent reserved units over [windowStart, windowEnd).
 * Only approved bookings and issued bookings with no returnedAt consume inventory.
 */
export function computePeakReserved(
  bookings: ReservationWindowLike[],
  windowStart: Date,
  windowEnd: Date
): number {
  if (bookings.length === 0) return 0;

  const sReq = windowStart.getTime();
  const eReq = windowEnd.getTime();
  const checkpoints = new Set<number>([sReq]);

  for (const b of bookings) {
    const bStart = new Date(b.startAt).getTime();
    if (bStart >= sReq && bStart < eReq) {
      checkpoints.add(bStart);
    }
  }

  let peakReserved = 0;

  for (const t of Array.from(checkpoints)) {
    let currentReservedAtT = 0;

    for (const b of bookings) {
      const bStart = new Date(b.startAt).getTime();
      const isIssuedUnreturned = b.status === "issued" && !b.returnedAt;
      const bEnd = isIssuedUnreturned ? Infinity : new Date(b.endAt).getTime();

      if (bStart <= t && t < bEnd) {
        currentReservedAtT += b.quantity;
      }
    }

    if (currentReservedAtT > peakReserved) {
      peakReserved = currentReservedAtT;
    }
  }

  return peakReserved;
}

export class AvailabilityService {
  /**
   * Calculates real-time capacity and inventory availability for a given resource and time window.
   */
  static async checkAvailability(
    resourceId: string,
    requestedStart: Date,
    requestedEnd: Date,
    requestedQuantity: number = 1,
    excludeBookingId?: string,
    session?: mongoose.ClientSession
  ): Promise<AvailabilityResult> {
    if (!mongoose.Types.ObjectId.isValid(resourceId)) {
      throw new Error("Invalid resource ID format");
    }

    if (requestedEnd.getTime() <= requestedStart.getTime()) {
      throw new Error("End date must be strictly after start date");
    }

    await connectToDatabase();

    const resourceQuery = Resource.findById(resourceId);
    if (session) {
      resourceQuery.session(session);
    }
    const resource = await resourceQuery.lean();

    if (!resource) {
      throw new Error("Resource not found");
    }

    const totalQuantity = resource.totalQuantity;
    const damaged = resource.damagedQuantity ?? 0;
    const missing = resource.missingQuantity ?? 0;
    const maintenanceQuantity = Math.max(resource.maintenanceQuantity ?? 0, damaged + missing);
    // Usable inventory accounts for damaged/missing units
    const usableQuantity = Math.max(0, totalQuantity - maintenanceQuantity);

    if (resource.status !== "active") {
      return {
        resourceId,
        totalQuantity,
        reservedQuantity: totalQuantity,
        availableQuantity: 0,
        requestedQuantity,
        canRequest: false,
        startAt: requestedStart.toISOString(),
        endAt: requestedEnd.toISOString(),
      };
    }

    const sReq = requestedStart.getTime();
    const eReq = requestedEnd.getTime();

    // Query active commitments that can consume inventory:
    // 1. Approved bookings that overlap: startAt < requestedEnd && endAt > requestedStart
    // 2. Issued bookings that have not been returned: startAt < requestedEnd && returnedAt == null
    // All pending, rejected, cancelled, and returned bookings are excluded.
    const filterConditions: Record<string, unknown> = {
      resourceId: new mongoose.Types.ObjectId(resourceId),
      $or: [
        {
          status: "approved",
          startAt: { $lt: requestedEnd },
          endAt: { $gt: requestedStart },
        },
        {
          status: "issued",
          startAt: { $lt: requestedEnd },
          returnedAt: null,
        },
      ],
    };

    if (excludeBookingId && mongoose.Types.ObjectId.isValid(excludeBookingId)) {
      filterConditions._id = { $ne: new mongoose.Types.ObjectId(excludeBookingId) };
    }

    const bookingsQuery = Booking.find(filterConditions);
    if (session) {
      bookingsQuery.session(session);
    }
    const activeBookings = await bookingsQuery.lean();

    if (activeBookings.length === 0) {
      return {
        resourceId,
        totalQuantity,
        reservedQuantity: 0,
        availableQuantity: usableQuantity,
        requestedQuantity,
        canRequest: usableQuantity >= requestedQuantity,
        startAt: requestedStart.toISOString(),
        endAt: requestedEnd.toISOString(),
      };
    }

    const peakReserved = computePeakReserved(
      activeBookings,
      requestedStart,
      requestedEnd
    );

    // Clamp reserved quantity to usable capacity
    const reservedQuantity = Math.min(peakReserved, usableQuantity);
    const availableQuantity = Math.max(0, usableQuantity - reservedQuantity);
    const canRequest = availableQuantity >= requestedQuantity;

    return {
      resourceId,
      totalQuantity,
      reservedQuantity,
      availableQuantity,
      requestedQuantity,
      canRequest,
      startAt: requestedStart.toISOString(),
      endAt: requestedEnd.toISOString(),
    };
  }

  /**
   * Returns merged ISO datetime windows within [from, to] where fewer than `quantity` units are free.
   */
  static async getUnavailableWindows(
    resourceId: string,
    from: Date,
    to: Date,
    quantity: number = 1
  ): Promise<{
    resourceId: string;
    status: string;
    usableQuantity: number;
    quantity: number;
    unavailableWindows: { startAt: string; endAt: string }[];
  }> {
    if (!mongoose.Types.ObjectId.isValid(resourceId)) {
      throw new Error("Invalid resource ID format");
    }

    const fromMs = from.getTime();
    const toMs = to.getTime();
    if (toMs <= fromMs) {
      throw new Error("End date must be strictly after start date");
    }

    await connectToDatabase();

    const resource = await Resource.findById(resourceId).lean();
    if (!resource) {
      throw new Error("Resource not found");
    }

    const damaged = resource.damagedQuantity ?? 0;
    const missing = resource.missingQuantity ?? 0;
    const maintenanceQuantity = Math.max(
      resource.maintenanceQuantity ?? 0,
      damaged + missing
    );
    const usableQuantity = Math.max(0, resource.totalQuantity - maintenanceQuantity);

    if (resource.status !== "active" || usableQuantity < quantity) {
      return {
        resourceId,
        status: resource.status,
        usableQuantity,
        quantity,
        unavailableWindows: [
          { startAt: from.toISOString(), endAt: to.toISOString() },
        ],
      };
    }

    const activeBookings = await Booking.find({
      resourceId: new mongoose.Types.ObjectId(resourceId),
      $or: [
        {
          status: "approved",
          startAt: { $lt: to },
          endAt: { $gt: from },
        },
        {
          status: "issued",
          startAt: { $lt: to },
          returnedAt: null,
        },
      ],
    })
      .select("status startAt endAt returnedAt quantity")
      .lean();

    if (activeBookings.length === 0) {
      return {
        resourceId,
        status: resource.status,
        usableQuantity,
        quantity,
        unavailableWindows: [],
      };
    }

    const events: { time: number; delta: number }[] = [];
    for (const b of activeBookings) {
      const s = Math.max(fromMs, new Date(b.startAt).getTime());
      const isIssuedUnreturned = b.status === "issued" && !b.returnedAt;
      const e = isIssuedUnreturned
        ? toMs
        : Math.min(toMs, new Date(b.endAt).getTime());
      if (s < e) {
        events.push({ time: s, delta: b.quantity });
        events.push({ time: e, delta: -b.quantity });
      }
    }

    if (events.length === 0) {
      return {
        resourceId,
        status: resource.status,
        usableQuantity,
        quantity,
        unavailableWindows: [],
      };
    }

    events.sort((a, b) => a.time - b.time || a.delta - b.delta);

    const blocked: { start: number; end: number }[] = [];
    let runningReserved = 0;
    let i = 0;

    while (i < events.length) {
      const t = events[i].time;
      while (i < events.length && events[i].time === t) {
        runningReserved += events[i].delta;
        i++;
      }
      const nextT = i < events.length ? events[i].time : toMs;
      if (t < nextT) {
        const free = Math.max(0, usableQuantity - Math.min(runningReserved, usableQuantity));
        if (free < quantity) {
          const prev = blocked[blocked.length - 1];
          if (prev && prev.end === t) {
            prev.end = nextT;
          } else {
            blocked.push({ start: t, end: nextT });
          }
        }
      }
    }

    return {
      resourceId,
      status: resource.status,
      usableQuantity,
      quantity,
      unavailableWindows: blocked.map((w) => ({
        startAt: new Date(w.start).toISOString(),
        endAt: new Date(w.end).toISOString(),
      })),
    };
  }
}
