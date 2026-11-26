import crypto from "crypto";
import mongoose, { FilterQuery } from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Booking, { IBookingDocument } from "@/models/Booking";
import Resource from "@/models/Resource";
import ActivityLog from "@/models/ActivityLog";
import { AvailabilityService } from "@/services/availability.service";
import {
  CreateBookingInput,
  BookingQueryParamsInput,
} from "@/validators/booking.schema";
import { IBooking, PaginatedResponse } from "@/types";

export class CapacityConflictError extends Error {
  public availableQuantity: number;
  public requestedQuantity: number;

  constructor(
    message: string,
    availableQuantity: number,
    requestedQuantity: number
  ) {
    super(message);
    this.name = "CapacityConflictError";
    this.availableQuantity = availableQuantity;
    this.requestedQuantity = requestedQuantity;
  }
}

const CODE_ALPHABET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function generateBookingCode(): string {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const bytes = crypto.randomBytes(5);
  let randomChars = "";
  for (let i = 0; i < 5; i++) {
    randomChars += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `UB-${dateStr}-${randomChars}`;
}

function mapBookingDocument(doc: Record<string, any>): IBooking {
  return {
    _id: doc._id.toString(),
    bookingCode: doc.bookingCode,
    resourceId:
      doc.resourceId &&
      typeof doc.resourceId === "object" &&
      "_id" in doc.resourceId
        ? {
            ...doc.resourceId,
            _id: doc.resourceId._id.toString(),
          }
        : doc.resourceId?.toString() ?? "",
    studentName: doc.studentName,
    studentEmail: doc.studentEmail,
    studentId: doc.studentId,
    department: doc.department,
    purpose: doc.purpose,
    quantity: doc.quantity,
    startAt:
      doc.startAt instanceof Date
        ? doc.startAt.toISOString()
        : String(doc.startAt),
    endAt:
      doc.endAt instanceof Date ? doc.endAt.toISOString() : String(doc.endAt),
    status: doc.status,
    managerNotes: doc.managerNotes ?? "",
    approvedAt: doc.approvedAt
      ? doc.approvedAt instanceof Date
        ? doc.approvedAt.toISOString()
        : String(doc.approvedAt)
      : undefined,
    issuedAt: doc.issuedAt
      ? doc.issuedAt instanceof Date
        ? doc.issuedAt.toISOString()
        : String(doc.issuedAt)
      : undefined,
    returnedAt: doc.returnedAt
      ? doc.returnedAt instanceof Date
        ? doc.returnedAt.toISOString()
        : String(doc.returnedAt)
      : undefined,
    returnCondition: doc.returnCondition ?? "",
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
    updatedAt:
      doc.updatedAt instanceof Date
        ? doc.updatedAt.toISOString()
        : String(doc.updatedAt),
  };
}

export class BookingService {
  /**
   * Submit a student booking request in pending status after validating resource and capacity.
   */
  static async createBookingRequest(
    data: CreateBookingInput
  ): Promise<IBooking> {
    await connectToDatabase();

    const resource = await Resource.findById(data.resourceId).lean();
    if (!resource) {
      const notFoundErr = new Error("Resource not found");
      notFoundErr.name = "NotFoundError";
      throw notFoundErr;
    }

    if (resource.status !== "active") {
      const inactiveErr = new Error(
        `Resource is currently ${resource.status} and cannot be booked`
      );
      inactiveErr.name = "InactiveResourceError";
      throw inactiveErr;
    }

    // Check real-time availability
    const availability = await AvailabilityService.checkAvailability(
      data.resourceId,
      data.startAt,
      data.endAt,
      data.quantity
    );

    if (!availability.canRequest) {
      throw new CapacityConflictError(
        `Requested quantity (${data.quantity}) exceeds available units (${availability.availableQuantity}) for the selected time window.`,
        availability.availableQuantity,
        data.quantity
      );
    }

    // Generate unique booking code and retry on unique index collision (code 11000)
    let newBooking: IBookingDocument | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const bookingCode = generateBookingCode();
      try {
        newBooking = await Booking.create({
          bookingCode,
          resourceId: new mongoose.Types.ObjectId(data.resourceId),
          studentName: data.studentName,
          studentEmail: data.studentEmail,
          studentId: data.studentId,
          department: data.department,
          purpose: data.purpose,
          quantity: data.quantity,
          startAt: data.startAt,
          endAt: data.endAt,
          status: "pending",
        });
        break;
      } catch (err: any) {
        if (err?.code === 11000 && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    if (!newBooking) {
      throw new Error("Failed to generate a unique booking code");
    }

    await ActivityLog.create({
      bookingId: newBooking._id,
      action: "submitted",
      description: `Reservation request submitted for ${data.quantity} unit(s).`,
      actor: {
        role: "student",
        name: data.studentName,
        email: data.studentEmail,
      },
    });

    const populated = await Booking.findById(newBooking._id)
      .populate("resourceId", "name category location images totalQuantity status")
      .lean();

    return mapBookingDocument(populated ?? newBooking.toObject());
  }

  /**
   * Retrieve a booking by its Mongo ObjectId or unique reference code.
   */
  static async getBookingById(idOrCode: string): Promise<IBooking | null> {
    await connectToDatabase();

    let query: FilterQuery<IBookingDocument>;

    if (mongoose.Types.ObjectId.isValid(idOrCode)) {
      query = {
        $or: [{ _id: new mongoose.Types.ObjectId(idOrCode) }, { bookingCode: idOrCode.toUpperCase() }],
      };
    } else {
      query = { bookingCode: idOrCode.toUpperCase() };
    }

    const booking = await Booking.findOne(query)
      .populate("resourceId", "name category location images totalQuantity status instructions")
      .lean();

    if (!booking) {
      return null;
    }

    return mapBookingDocument(booking);
  }

  /**
   * Query bookings with student email filter, status filter, and pagination.
   */
  static async listBookings(
    params: BookingQueryParamsInput
  ): Promise<PaginatedResponse<IBooking>> {
    await connectToDatabase();

    const { studentEmail, status, resourceId, page, limit } = params;
    const query: FilterQuery<IBookingDocument> = {};

    if (studentEmail) {
      query.studentEmail = studentEmail.toLowerCase().trim();
    }

    if (status) {
      query.status = status;
    }

    if (resourceId && mongoose.Types.ObjectId.isValid(resourceId)) {
      query.resourceId = new mongoose.Types.ObjectId(resourceId);
    }

    const skip = (page - 1) * limit;

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("resourceId", "name category location totalQuantity")
        .lean(),
      Booking.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      success: true,
      data: bookings.map(mapBookingDocument),
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPrevPage: page > 1,
      },
    };
  }
}
