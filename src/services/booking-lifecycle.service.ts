import mongoose, { FilterQuery } from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Booking, { IBookingDocument } from "@/models/Booking";
import Resource from "@/models/Resource";
import ActivityLog, { IActivityLogDocument } from "@/models/ActivityLog";
import { AvailabilityService } from "@/services/availability.service";
import { CapacityConflictError } from "@/services/booking.service";
import { ManagerBookingQueryParamsInput } from "@/validators/booking-lifecycle.schema";
import { IBooking, PaginatedResponse } from "@/types";

export class InvalidStateTransitionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidStateTransitionError";
  }
}

export class BookingExpiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BookingExpiredError";
  }
}

export class ForbiddenActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ForbiddenActionError";
  }
}

function mapBookingDoc(doc: Record<string, any>): IBooking {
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

class KeyedMutex {
  private chains = new Map<string, Promise<unknown>>();

  runExclusive<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.chains.get(key) || Promise.resolve();
    const next = prev.catch(() => {}).then(fn);
    this.chains.set(key, next);
    next.finally(() => {
      if (this.chains.get(key) === next) {
        this.chains.delete(key);
      }
    });
    return next;
  }
}

const resourceMutex = new KeyedMutex();

export class BookingLifecycleService {
  private static txSupportedCache: boolean | null = null;

  /**
   * Detects if transactions can be used on the current MongoDB connection.
   */
  private static async canUseTransactions(): Promise<boolean> {
    if (this.txSupportedCache !== null) return this.txSupportedCache;
    try {
      if (!mongoose.connection.db) return false;
      const hello = await mongoose.connection.db.admin().command({ hello: 1 });
      this.txSupportedCache = Boolean(hello.setName || hello.msg === "isdbgrid");
      return this.txSupportedCache;
    } catch {
      this.txSupportedCache = false;
      return false;
    }
  }

  /**
   * Helper to execute a callback within a MongoDB transaction if sessions are supported.
   */
  private static async withTransaction<T>(
    fn: (session: mongoose.ClientSession | undefined) => Promise<T>
  ): Promise<T> {
    await connectToDatabase();
    const canTransact = await this.canUseTransactions();

    if (!canTransact) {
      return fn(undefined);
    }

    let session: mongoose.ClientSession | undefined = undefined;

    try {
      session = await mongoose.startSession();
      session.startTransaction();
    } catch {
      // Session/transactions not supported
      session = undefined;
      return fn(undefined);
    }

    try {
      const result = await fn(session);
      if (session && session.inTransaction()) {
        await session.commitTransaction();
      }
      return result;
    } catch (error) {
      if (session && session.inTransaction()) {
        await session.abortTransaction();
      }
      throw error;
    } finally {
      if (session) {
        await session.endSession();
      }
    }
  }

  /**
   * Approves a pending booking request with atomic write protection and real-time availability check.
   */
  static async approveBooking(
    bookingId: string,
    managerNotes?: string
  ): Promise<IBooking> {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking ID format");
    }

    await connectToDatabase();
    const initialBooking = await Booking.findById(bookingId).select("resourceId").lean();
    if (!initialBooking) {
      const err = new Error("Booking not found");
      err.name = "NotFoundError";
      throw err;
    }

    const resKey = initialBooking.resourceId.toString();

    return resourceMutex.runExclusive(resKey, async () => {
      let retries = 3;
      while (retries > 0) {
        try {
          return await this.withTransaction(async (session) => {
            const bookingQuery = Booking.findById(bookingId);
            if (session) bookingQuery.session(session);
            const booking = await bookingQuery;

            if (!booking) {
              const err = new Error("Booking not found");
              err.name = "NotFoundError";
              throw err;
            }

            if (booking.status !== "pending") {
              throw new InvalidStateTransitionError(
                `Only pending bookings can be approved. Current status: ${booking.status}`
              );
            }

            // Check if scheduled booking window has already expired
            if (new Date(booking.endAt).getTime() <= Date.now()) {
              throw new BookingExpiredError(
                "Cannot approve an expired booking request whose end time has already elapsed."
              );
            }

            const resourceQuery = Resource.findById(booking.resourceId);
            if (session) resourceQuery.session(session);
            const resource = await resourceQuery;

            if (!resource) {
              const err = new Error("Associated resource not found");
              err.name = "NotFoundError";
              throw err;
            }

            if (resource.status !== "active") {
              const err = new Error(
                `Cannot approve booking: resource is currently ${resource.status}`
              );
              err.name = "InactiveResourceError";
              throw err;
            }

            // Database-level write conflict protection across distributed serverless instances:
            // Touch/increment the resource lockVersion inside the transaction.
            if (session) {
              await Resource.updateOne(
                { _id: booking.resourceId },
                { $inc: { lockVersion: 1 } },
                { session }
              );
            }

            // Recheck availability with latest database state within the transaction
            const availability = await AvailabilityService.checkAvailability(
              booking.resourceId.toString(),
              booking.startAt,
              booking.endAt,
              booking.quantity,
              booking._id.toString(),
              session
            );

            if (!availability.canRequest) {
              throw new CapacityConflictError(
                `Cannot approve: Insufficient available units. Available: ${availability.availableQuantity}, required: ${booking.quantity}.`,
                availability.availableQuantity,
                booking.quantity
              );
            }

            booking.status = "approved";
            booking.approvedAt = new Date();
            if (managerNotes && managerNotes.trim()) {
              booking.managerNotes = managerNotes.trim();
            }
            await booking.save({ session });

            const activityData = {
              bookingId: booking._id,
              action: "approved" as const,
              description: `Booking request approved by facility manager for ${booking.quantity} unit(s).`,
              actor: { role: "manager" as const },
              metadata: {
                approvedAt: booking.approvedAt,
                managerNotes: booking.managerNotes,
              },
            };

            if (session) {
              await ActivityLog.create([activityData], { session });
            } else {
              await ActivityLog.create(activityData);
            }

            const populated = await Booking.findById(booking._id)
              .populate("resourceId", "name category location images totalQuantity status")
              .lean();

            return mapBookingDoc(populated ?? booking.toObject());
          });
        } catch (error: any) {
          retries--;
          const isTransient =
            error?.hasErrorLabel?.("TransientTransactionError") ||
            error?.code === 112 ||
            error?.errorLabels?.includes?.("TransientTransactionError");
          if (isTransient && retries > 0) {
            await new Promise((r) => setTimeout(r, Math.random() * 50 + 20));
            continue;
          }
          throw error;
        }
      }
      throw new Error("Approval transaction failed after maximum retries");
    });
  }

  /**
   * Rejects a pending booking request with a mandatory reason.
   */
  static async rejectBooking(
    bookingId: string,
    reason: string,
    managerNotes?: string
  ): Promise<IBooking> {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking ID format");
    }

    return this.withTransaction(async (session) => {
      const bookingQuery = Booking.findById(bookingId);
      if (session) bookingQuery.session(session);
      const booking = await bookingQuery;

      if (!booking) {
        const err = new Error("Booking not found");
        err.name = "NotFoundError";
        throw err;
      }

      if (booking.status !== "pending") {
        throw new InvalidStateTransitionError(
          `Only pending bookings can be rejected. Current status: ${booking.status}`
        );
      }

      booking.status = "rejected";
      const notesCombined = [reason.trim(), managerNotes?.trim()]
        .filter(Boolean)
        .join(" — ");
      booking.managerNotes = notesCombined;
      await booking.save({ session });

      const activityData = {
        bookingId: booking._id,
        action: "rejected" as const,
        description: `Booking request rejected. Reason: ${reason.trim()}`,
        actor: { role: "manager" as const },
        metadata: { reason: reason.trim(), managerNotes },
      };

      if (session) {
        await ActivityLog.create([activityData], { session });
      } else {
        await ActivityLog.create(activityData);
      }

      const populated = await Booking.findById(booking._id)
        .populate("resourceId", "name category location images totalQuantity status")
        .lean();

      return mapBookingDoc(populated ?? booking.toObject());
    });
  }

  /**
   * Issues physical equipment for an approved booking.
   */
  static async issueBooking(
    bookingId: string,
    managerNotes?: string
  ): Promise<IBooking> {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking ID format");
    }

    return this.withTransaction(async (session) => {
      const bookingQuery = Booking.findById(bookingId);
      if (session) bookingQuery.session(session);
      const booking = await bookingQuery;

      if (!booking) {
        const err = new Error("Booking not found");
        err.name = "NotFoundError";
        throw err;
      }

      if (booking.status !== "approved") {
        throw new InvalidStateTransitionError(
          `Only approved bookings can be issued. Current status: ${booking.status}`
        );
      }

      // Timing rule: cannot issue if expected return time has already passed
      if (new Date(booking.endAt).getTime() <= Date.now()) {
        throw new BookingExpiredError(
          "Cannot issue equipment: The reservation window has already expired."
        );
      }

      const resourceQuery = Resource.findById(booking.resourceId);
      if (session) resourceQuery.session(session);
      const resource = await resourceQuery;

      if (!resource) {
        const err = new Error("Associated resource not found");
        err.name = "NotFoundError";
        throw err;
      }

      if (resource.status !== "active") {
        const err = new Error(
          `Cannot issue equipment: Resource is currently ${resource.status}`
        );
        err.name = "InactiveResourceError";
        throw err;
      }

      booking.status = "issued";
      booking.issuedAt = new Date();
      if (managerNotes && managerNotes.trim()) {
        booking.managerNotes = managerNotes.trim();
      }
      await booking.save({ session });

      const activityData = {
        bookingId: booking._id,
        action: "issued" as const,
        description: `Equipment issued and checked out (${booking.quantity} unit(s)).`,
        actor: { role: "manager" as const },
        metadata: { issuedAt: booking.issuedAt, managerNotes },
      };

      if (session) {
        await ActivityLog.create([activityData], { session });
      } else {
        await ActivityLog.create(activityData);
      }

      const populated = await Booking.findById(booking._id)
        .populate("resourceId", "name category location images totalQuantity status")
        .lean();

      return mapBookingDoc(populated ?? booking.toObject());
    });
  }

  /**
   * Processes equipment return, recording condition and adjusting maintenance inventory if damaged/missing.
   */
  static async returnBooking(
    bookingId: string,
    returnCondition: "good" | "damaged" | "missing",
    managerNotes?: string
  ): Promise<IBooking> {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking ID format");
    }

    return this.withTransaction(async (session) => {
      const bookingQuery = Booking.findById(bookingId);
      if (session) bookingQuery.session(session);
      const booking = await bookingQuery;

      if (!booking) {
        const err = new Error("Booking not found");
        err.name = "NotFoundError";
        throw err;
      }

      if (booking.status !== "issued") {
        throw new InvalidStateTransitionError(
          `Only issued bookings can be returned. Current status: ${booking.status}`
        );
      }

      booking.status = "returned";
      booking.returnedAt = new Date();
      booking.returnCondition = returnCondition;
      if (managerNotes && managerNotes.trim()) {
        booking.managerNotes = managerNotes.trim();
      }
      await booking.save({ session });

      // If returned damaged or missing, increment maintenanceQuantity, damagedQuantity, or missingQuantity
      if (returnCondition === "damaged" || returnCondition === "missing") {
        const incFields: Record<string, number> = {
          maintenanceQuantity: booking.quantity,
        };
        if (returnCondition === "damaged") {
          incFields.damagedQuantity = booking.quantity;
        } else if (returnCondition === "missing") {
          incFields.missingQuantity = booking.quantity;
        }

        const resUpdate = Resource.findByIdAndUpdate(
          booking.resourceId,
          { $inc: incFields },
          { new: true }
        );
        if (session) resUpdate.session(session);
        await resUpdate;
      }

      const activityData = {
        bookingId: booking._id,
        action: "returned" as const,
        description: `Equipment returned in ${returnCondition} condition.`,
        actor: { role: "manager" as const },
        metadata: {
          returnCondition,
          returnedAt: booking.returnedAt,
          managerNotes,
          quantity: booking.quantity,
        },
      };

      if (session) {
        await ActivityLog.create([activityData], { session });
      } else {
        await ActivityLog.create(activityData);
      }

      const populated = await Booking.findById(booking._id)
        .populate("resourceId", "name category location images totalQuantity status maintenanceQuantity")
        .lean();

      return mapBookingDoc(populated ?? booking.toObject());
    });
  }

  /**
   * Cancels a pending booking or an approved booking before its start time.
   */
  static async cancelBooking(
    bookingId: string,
    actorEmail?: string,
    cancellationReason?: string,
    isManager: boolean = false
  ): Promise<IBooking> {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking ID format");
    }

    return this.withTransaction(async (session) => {
      const bookingQuery = Booking.findById(bookingId);
      if (session) bookingQuery.session(session);
      const booking = await bookingQuery;

      if (!booking) {
        const err = new Error("Booking not found");
        err.name = "NotFoundError";
        throw err;
      }

      // Terminal status check
      if (
        booking.status === "cancelled" ||
        booking.status === "rejected" ||
        booking.status === "returned"
      ) {
        throw new InvalidStateTransitionError(
          `Booking is already in terminal status: ${booking.status}`
        );
      }

      // Issued equipment cannot be cancelled
      if (booking.status === "issued") {
        throw new InvalidStateTransitionError(
          "Checked-out equipment cannot be cancelled. Equipment must be processed via the return workflow."
        );
      }

      // Approved bookings can only be cancelled before their scheduled start time
      if (
        booking.status === "approved" &&
        new Date().getTime() >= new Date(booking.startAt).getTime()
      ) {
        throw new InvalidStateTransitionError(
          "Approved reservations cannot be cancelled after the scheduled start time has begun."
        );
      }

      // Verify student identity if not cancelled by a manager
      if (!isManager && actorEmail) {
        if (booking.studentEmail.toLowerCase() !== actorEmail.toLowerCase().trim()) {
          throw new ForbiddenActionError(
            "Student email does not match the reservation record."
          );
        }
      }

      booking.status = "cancelled";
      if (cancellationReason && cancellationReason.trim()) {
        booking.managerNotes = [booking.managerNotes, `Cancelled: ${cancellationReason.trim()}`]
          .filter(Boolean)
          .join(" — ");
      }
      await booking.save({ session });

      const activityData = {
        bookingId: booking._id,
        action: "cancelled" as const,
        description: `Reservation cancelled by ${isManager ? "manager" : "student"}${
          cancellationReason ? ` (Reason: ${cancellationReason.trim()})` : ""
        }.`,
        actor: {
          role: isManager ? ("manager" as const) : ("student" as const),
          email: actorEmail || booking.studentEmail,
        },
        metadata: { cancellationReason },
      };

      if (session) {
        await ActivityLog.create([activityData], { session });
      } else {
        await ActivityLog.create(activityData);
      }

      const populated = await Booking.findById(booking._id)
        .populate("resourceId", "name category location images totalQuantity status")
        .lean();

      return mapBookingDoc(populated ?? booking.toObject());
    });
  }

  /**
   * Retrieves chronological audit history for a booking.
   */
  static async getBookingActivity(bookingId: string) {
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      throw new Error("Invalid booking ID format");
    }

    await connectToDatabase();
    const logs = await ActivityLog.find({
      bookingId: new mongoose.Types.ObjectId(bookingId),
    })
      .sort({ createdAt: 1 })
      .lean();

    return logs.map((log) => ({
      _id: log._id.toString(),
      bookingId: log.bookingId.toString(),
      action: log.action,
      description: log.description,
      actor: log.actor,
      metadata: log.metadata,
      createdAt: log.createdAt instanceof Date ? log.createdAt.toISOString() : String(log.createdAt),
    }));
  }

  /**
   * Calculates dashboard summary metrics and lists overdue returns.
   */
  static async getManagerDashboardStats() {
    await connectToDatabase();

    const now = new Date();

    const [
      totalBookings,
      pendingCount,
      approvedCount,
      issuedCount,
      overdueBookings,
      recentActivity,
    ] = await Promise.all([
      Booking.countDocuments({}),
      Booking.countDocuments({ status: "pending" }),
      Booking.countDocuments({ status: "approved" }),
      Booking.countDocuments({ status: "issued" }),
      Booking.find({
        status: "issued",
        returnedAt: null,
        endAt: { $lt: now },
      })
        .populate("resourceId", "name category location")
        .sort({ endAt: 1 })
        .lean(),
      ActivityLog.find({})
        .populate("bookingId", "bookingCode studentName")
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    const formattedOverdue = overdueBookings.map((b) => {
      const endMs = new Date(b.endAt).getTime();
      const diffMs = now.getTime() - endMs;
      const daysOverdue = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

      const resObj = (b.resourceId && typeof b.resourceId === "object") ? (b.resourceId as any) : null;

      return {
        _id: b._id.toString(),
        bookingCode: b.bookingCode,
        studentName: b.studentName,
        studentEmail: b.studentEmail,
        studentId: b.studentId,
        resourceName: resObj?.name || "Campus Resource",
        quantity: b.quantity,
        endAt: b.endAt instanceof Date ? b.endAt.toISOString() : String(b.endAt),
        daysOverdue,
      };
    });

    return {
      totalBookings,
      pendingCount,
      approvedCount,
      issuedCount,
      overdueCount: formattedOverdue.length,
      overdueBookings: formattedOverdue,
      recentActivity: recentActivity.map((a) => ({
        _id: a._id.toString(),
        bookingId: a.bookingId?._id?.toString() || a.bookingId?.toString(),
        bookingCode: (a.bookingId as any)?.bookingCode || "",
        studentName: (a.bookingId as any)?.studentName || "",
        action: a.action,
        description: a.description,
        createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
      })),
    };
  }

  /**
   * Retrieves manager booking list with advanced search, category filter, and date boundaries.
   */
  static async listManagerBookings(
    params: Partial<ManagerBookingQueryParamsInput> = {}
  ): Promise<PaginatedResponse<IBooking>> {
    await connectToDatabase();

    const page = Math.max(1, params.page ?? 1);
    const limit = Math.max(1, Math.min(100, params.limit ?? 20));
    const { search, status, category, startDate, endDate } = params;
    const query: FilterQuery<IBookingDocument> = {};

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.startAt = {};
      if (startDate) query.startAt.$gte = startDate;
      if (endDate) query.startAt.$lte = endDate;
    }

    if (search && search.trim()) {
      const sanitized = search.trim();
      query.$or = [
        { bookingCode: { $regex: sanitized, $options: "i" } },
        { studentName: { $regex: sanitized, $options: "i" } },
        { studentId: { $regex: sanitized, $options: "i" } },
        { studentEmail: { $regex: sanitized, $options: "i" } },
      ];
    }

    // Category filter requires matching resource IDs
    if (category && category !== "all") {
      const matchingResources = await Resource.find({ category }).select("_id").lean();
      const ids = matchingResources.map((r) => r._id);
      query.resourceId = { $in: ids };
    }

    const skip = (page - 1) * limit;

    const [bookings, total] = await Promise.all([
      Booking.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate("resourceId", "name category location totalQuantity status maintenanceQuantity")
        .lean(),
      Booking.countDocuments(query),
    ]);

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      success: true,
      data: bookings.map(mapBookingDoc),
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

  /**
   * Calculates comprehensive inventory levels for all catalog resources.
   */
  static async getManagerInventorySummary() {
    await connectToDatabase();
    const resources = await Resource.find({}).sort({ name: 1 }).lean();
    const now = new Date();

    return Promise.all(
      resources.map(async (res) => {
        const [issuedDocs, approvedDocs] = await Promise.all([
          Booking.find({
            resourceId: res._id,
            status: "issued",
            returnedAt: null,
          })
            .select("quantity")
            .lean(),
          Booking.find({
            resourceId: res._id,
            status: "approved",
            startAt: { $lte: now },
            endAt: { $gt: now },
          })
            .select("quantity")
            .lean(),
        ]);

        const checkedOutQuantity = issuedDocs.reduce((acc, b) => acc + b.quantity, 0);
        const reservedQuantity = approvedDocs.reduce((acc, b) => acc + b.quantity, 0);
        const damagedQuantity = res.damagedQuantity || 0;
        const missingQuantity = res.missingQuantity || 0;
        const maintenanceQuantity = res.maintenanceQuantity || (damagedQuantity + missingQuantity);
        
        // Available = Owned - Reserved - Checked Out - Damaged - Missing
        const availableQuantity = Math.max(
          0,
          res.totalQuantity - reservedQuantity - checkedOutQuantity - damagedQuantity - missingQuantity
        );

        return {
          _id: res._id.toString(),
          name: res.name,
          category: res.category,
          building: res.location.building,
          room: res.location.room,
          status: res.status,
          totalQuantity: res.totalQuantity,
          maintenanceQuantity,
          damagedQuantity,
          missingQuantity,
          checkedOutQuantity,
          reservedQuantity,
          availableQuantity,
        };
      })
    );
  }
}
