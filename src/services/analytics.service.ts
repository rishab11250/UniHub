import mongoose from "mongoose";
import connectToDatabase from "@/lib/mongodb";
import Resource, { IResourceDocument } from "@/models/Resource";
import Booking, { IBookingDocument } from "@/models/Booking";
import ActivityLog from "@/models/ActivityLog";
import { BookingLifecycleService } from "./booking-lifecycle.service";

/**
 * Formats a Date object or ISO string in Asia/Kolkata (IST) timezone.
 */
export function formatIST(dateInput: Date | string, options?: Intl.DateTimeFormatOptions): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "";

  const defaultOptions: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  };

  return new Intl.DateTimeFormat("en-IN", options || defaultOptions).format(date);
}

/**
 * Formats a Date as YYYY-MM-DD in Asia/Kolkata timezone.
 */
export function formatDateKeyIST(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

/**
 * Escapes a CSV field per RFC 4180 rules with defense against spreadsheet formula injection.
 */
function escapeCSV(val: unknown): string {
  if (val === null || val === undefined) return "";
  let str = String(val);
  // Protect against spreadsheet formula injection (=, +, -, @, \t, \r)
  if (typeof val === "string" && /^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export class AnalyticsService {
  /**
   * Resolves date boundaries based on predefined range or custom dates.
   */
  static resolveDateRange(range?: string, customStart?: Date, customEnd?: Date): { startDate: Date; endDate: Date } {
    const now = new Date();
    const end = customEnd ? new Date(customEnd) : now;
    let start = new Date(now);

    switch (range) {
      case "7d":
        start.setDate(now.getDate() - 7);
        break;
      case "90d":
        start.setDate(now.getDate() - 90);
        break;
      case "1y":
        start.setFullYear(now.getFullYear() - 1);
        break;
      case "custom":
        if (customStart) {
          start = new Date(customStart);
        } else {
          start.setDate(now.getDate() - 30);
        }
        break;
      case "30d":
      default:
        start.setDate(now.getDate() - 30);
        break;
    }

    return { startDate: start, endDate: end };
  }

  /**
   * Retrieves high-level analytics dashboard metrics and charts data.
   */
  static async getDashboardAnalytics(params: {
    range?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    await connectToDatabase();
    const { startDate, endDate } = this.resolveDateRange(params.range, params.startDate, params.endDate);
    const now = new Date();

    // 1. Fetch real-time resources and inventory summary
    const inventorySummary = await BookingLifecycleService.getManagerInventorySummary();
    const totalResources = inventorySummary.length;
    const totalUnitsOwned = inventorySummary.reduce((acc, r) => acc + r.totalQuantity, 0);
    const availableUnits = inventorySummary.reduce((acc, r) => acc + r.availableQuantity, 0);
    const reservedUnits = inventorySummary.reduce((acc, r) => acc + r.reservedQuantity, 0);
    const checkedOutUnits = inventorySummary.reduce((acc, r) => acc + r.checkedOutQuantity, 0);
    const damagedUnits = inventorySummary.reduce((acc, r) => acc + (r.damagedQuantity || 0), 0);
    const missingUnits = inventorySummary.reduce((acc, r) => acc + (r.missingQuantity || 0), 0);

    // 2. Fetch booking counts and status distribution
    const [
      pendingRequests,
      approvedBookings,
      rejectedBookings,
      cancelledBookings,
      issuedBookings,
      returnedBookings,
      totalBookingsAllTime,
    ] = await Promise.all([
      Booking.countDocuments({ status: "pending" }),
      Booking.countDocuments({ status: "approved" }),
      Booking.countDocuments({ status: "rejected" }),
      Booking.countDocuments({ status: "cancelled" }),
      Booking.countDocuments({ status: "issued" }),
      Booking.countDocuments({ status: "returned" }),
      Booking.countDocuments({}),
    ]);

    // 3. Overdue calculations
    const overdueDocs = await Booking.find({
      status: "issued",
      returnedAt: null,
      endAt: { $lt: now },
    })
      .populate("resourceId", "name category location")
      .sort({ endAt: 1 })
      .lean();

    const overdueBookings = overdueDocs.map((b) => {
      const endMs = new Date(b.endAt).getTime();
      const diffMs = now.getTime() - endMs;
      const daysOverdue = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      const resObj = b.resourceId && typeof b.resourceId === "object" ? (b.resourceId as any) : null;

      return {
        _id: b._id.toString(),
        bookingCode: b.bookingCode,
        studentName: b.studentName,
        studentEmail: b.studentEmail,
        studentId: b.studentId,
        department: b.department,
        resourceName: resObj?.name || "Campus Resource",
        category: resObj?.category || "Equipment",
        quantity: b.quantity,
        endAt: b.endAt instanceof Date ? b.endAt.toISOString() : String(b.endAt),
        daysOverdue,
      };
    });

    const overdueUnits = overdueBookings.reduce((acc, b) => acc + b.quantity, 0);

    // 4. Overdue days distribution (for Overdue Analysis chart)
    const overdueDistribution = [
      { range: "1-2 days", count: overdueBookings.filter((b) => b.daysOverdue <= 2).length },
      { range: "3-5 days", count: overdueBookings.filter((b) => b.daysOverdue >= 3 && b.daysOverdue <= 5).length },
      { range: "6-10 days", count: overdueBookings.filter((b) => b.daysOverdue >= 6 && b.daysOverdue <= 10).length },
      { range: "10+ days", count: overdueBookings.filter((b) => b.daysOverdue > 10).length },
    ];

    // 5. Daily booking trends over the selected range
    const windowBookings = await Booking.find({
      createdAt: { $gte: startDate, $lte: endDate },
    }).lean();

    // Group bookings by date (Asia/Kolkata)
    const dailyMap = new Map<string, { date: string; total: number; approved: number; rejected: number; cancelled: number; pending: number }>();

    // Pre-populate all days in range to avoid gaps
    const cursorDate = new Date(startDate);
    while (cursorDate <= endDate) {
      const key = formatDateKeyIST(cursorDate);
      if (!dailyMap.has(key)) {
        dailyMap.set(key, { date: key, total: 0, approved: 0, rejected: 0, cancelled: 0, pending: 0 });
      }
      cursorDate.setDate(cursorDate.getDate() + 1);
    }

    for (const b of windowBookings) {
      const key = formatDateKeyIST(b.createdAt);
      const entry = dailyMap.get(key) || { date: key, total: 0, approved: 0, rejected: 0, cancelled: 0, pending: 0 };
      entry.total += 1;
      if (b.status === "approved" || b.status === "issued" || b.status === "returned") entry.approved += 1;
      else if (b.status === "rejected") entry.rejected += 1;
      else if (b.status === "cancelled") entry.cancelled += 1;
      else if (b.status === "pending") entry.pending += 1;
      dailyMap.set(key, entry);
    }

    const bookingTrendsDaily = Array.from(dailyMap.values()).sort((a, b) => a.date.localeCompare(b.date));

    // 6. Monthly booking trends (last 6 months)
    const sixMonthsAgo = new Date(now);
    sixMonthsAgo.setMonth(now.getMonth() - 5);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const monthlyBookings = await Booking.find({
      createdAt: { $gte: sixMonthsAgo },
    }).lean();

    const monthlyMap = new Map<string, { month: string; bookings: number; approved: number }>();
    const monthCursor = new Date(sixMonthsAgo);
    while (monthCursor <= now) {
      const mKey = `${monthCursor.getFullYear()}-${String(monthCursor.getMonth() + 1).padStart(2, "0")}`;
      const mLabel = monthCursor.toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
      monthlyMap.set(mKey, { month: mLabel, bookings: 0, approved: 0 });
      monthCursor.setMonth(monthCursor.getMonth() + 1);
    }

    for (const b of monthlyBookings) {
      const d = new Date(b.createdAt);
      const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const mEntry = monthlyMap.get(mKey);
      if (mEntry) {
        mEntry.bookings += 1;
        if (["approved", "issued", "returned"].includes(b.status)) {
          mEntry.approved += 1;
        }
      }
    }

    const bookingTrendsMonthly = Array.from(monthlyMap.values());

    // 7. Resource Utilization Calculations
    // Query bookings that had confirmed usage in the period
    const confirmedPeriodBookings = await Booking.find({
      status: { $in: ["approved", "issued", "returned"] },
      startAt: { $lt: endDate },
      endAt: { $gt: startDate },
    }).lean();

    const windowDurationHours = Math.max(1, (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60));

    // Accumulate duration per resource
    const resourceUsageMap = new Map<string, { bookingCount: number; confirmedHours: number }>();
    for (const b of confirmedPeriodBookings) {
      const rId = b.resourceId.toString();
      const current = resourceUsageMap.get(rId) || { bookingCount: 0, confirmedHours: 0 };
      current.bookingCount += 1;

      // Overlap duration in hours
      const overlapStart = Math.max(new Date(b.startAt).getTime(), startDate.getTime());
      const overlapEnd = Math.min(new Date(b.endAt).getTime(), endDate.getTime());
      const overlapHours = Math.max(0, (overlapEnd - overlapStart) / (1000 * 60 * 60));
      current.confirmedHours += overlapHours * b.quantity;

      resourceUsageMap.set(rId, current);
    }

    const resourceUtilizationList = inventorySummary.map((res) => {
      const usage = resourceUsageMap.get(res._id) || { bookingCount: 0, confirmedHours: 0 };
      const capacityHours = Math.max(1, res.totalQuantity * windowDurationHours);
      const utilizationPercent = Math.min(100, Math.round((usage.confirmedHours / capacityHours) * 1000) / 10);

      return {
        _id: res._id,
        name: res.name,
        category: res.category,
        totalQuantity: res.totalQuantity,
        availableQuantity: res.availableQuantity,
        bookingCount: usage.bookingCount,
        confirmedHours: Math.round(usage.confirmedHours * 10) / 10,
        utilizationPercent,
      };
    });

    // Most frequently booked (Top 5)
    const mostBookedResources = [...resourceUtilizationList]
      .sort((a, b) => b.bookingCount - a.bookingCount || b.utilizationPercent - a.utilizationPercent)
      .slice(0, 5);

    // Frequently used equipment (Top 5 by usage hours)
    const frequentlyUsedEquipment = [...resourceUtilizationList]
      .sort((a, b) => b.confirmedHours - a.confirmedHours)
      .slice(0, 5);

    // Underutilized resources (Lowest utilization %)
    const underutilizedResources = [...resourceUtilizationList]
      .sort((a, b) => a.utilizationPercent - b.utilizationPercent || a.bookingCount - b.bookingCount)
      .slice(0, 5);

    // Category-wise utilization aggregation
    const categoryStatsMap = new Map<string, { category: string; resourceCount: number; totalQuantity: number; confirmedHours: number; capacityHours: number }>();
    for (const res of resourceUtilizationList) {
      const cat = res.category || "Uncategorized";
      const existing = categoryStatsMap.get(cat) || { category: cat, resourceCount: 0, totalQuantity: 0, confirmedHours: 0, capacityHours: 0 };
      existing.resourceCount += 1;
      existing.totalQuantity += res.totalQuantity;
      existing.confirmedHours += res.confirmedHours;
      existing.capacityHours += Math.max(1, res.totalQuantity * windowDurationHours);
      categoryStatsMap.set(cat, existing);
    }

    const categoryUtilization = Array.from(categoryStatsMap.values()).map((c) => ({
      category: c.category,
      resourceCount: c.resourceCount,
      totalQuantity: c.totalQuantity,
      utilizationPercent: Math.min(100, Math.round((c.confirmedHours / c.capacityHours) * 1000) / 10),
    }));

    // 8. Inventory Distribution Dataset
    const inventoryDistribution = [
      { name: "Available", value: availableUnits, color: "#10b981" },
      { name: "Reserved", value: reservedUnits, color: "#3b82f6" },
      { name: "Checked Out", value: checkedOutUnits, color: "#8b5cf6" },
      { name: "Damaged", value: damagedUnits, color: "#f59e0b" },
      { name: "Missing", value: missingUnits, color: "#ef4444" },
    ];

    // 9. Recent Activity Feed (Latest 15 logs)
    const recentActivity = await ActivityLog.find({})
      .populate("bookingId", "bookingCode studentName")
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();

    return {
      dateRange: {
        range: params.range || "30d",
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
      summary: {
        totalResources,
        totalUnitsOwned,
        availableUnits,
        reservedUnits,
        checkedOutUnits,
        pendingRequests,
        approvedBookings,
        rejectedBookings,
        cancelledBookings,
        overdueCount: overdueBookings.length,
        overdueUnits,
        damagedUnits,
        missingUnits,
        totalBookingsAllTime,
      },
      charts: {
        bookingTrendsDaily,
        bookingTrendsMonthly,
        statusBreakdown: [
          { name: "Approved", value: approvedBookings, color: "#10b981" },
          { name: "Pending", value: pendingRequests, color: "#f59e0b" },
          { name: "Issued", value: issuedBookings, color: "#8b5cf6" },
          { name: "Returned", value: returnedBookings, color: "#3b82f6" },
          { name: "Rejected", value: rejectedBookings, color: "#ef4444" },
          { name: "Cancelled", value: cancelledBookings, color: "#6b7280" },
        ],
        inventoryDistribution,
        mostBookedResources,
        frequentlyUsedEquipment,
        underutilizedResources,
        categoryUtilization,
        overdueDistribution,
      },
      overdueBookings,
      recentActivity: recentActivity.map((a) => ({
        _id: a._id.toString(),
        bookingId: a.bookingId?._id?.toString() || a.bookingId?.toString() || "",
        bookingCode: (a.bookingId as any)?.bookingCode || "",
        studentName: (a.bookingId as any)?.studentName || "",
        action: a.action,
        description: a.description,
        actor: a.actor,
        createdAt: a.createdAt instanceof Date ? a.createdAt.toISOString() : String(a.createdAt),
      })),
    };
  }

  /**
   * Retrieves booking events formatted for the interactive calendar.
   */
  static async getCalendarBookings(params: {
    start: Date;
    end: Date;
    resourceId?: string;
    category?: string;
    status?: string;
  }) {
    await connectToDatabase();
    const { start, end, resourceId, category, status } = params;

    const query: Record<string, unknown> = {
      startAt: { $lt: end },
      endAt: { $gt: start },
    };

    if (status && status !== "all") {
      query.status = status;
    }

    if (resourceId && resourceId !== "all" && mongoose.Types.ObjectId.isValid(resourceId)) {
      query.resourceId = new mongoose.Types.ObjectId(resourceId);
    } else if (category && category !== "all") {
      const catResources = await Resource.find({ category }).select("_id").lean();
      const ids = catResources.map((r) => r._id);
      query.resourceId = { $in: ids };
    }

    const bookings = await Booking.find(query)
      .populate("resourceId", "name category location")
      .sort({ startAt: 1 })
      .lean();

    return bookings.map((b) => {
      const resObj = b.resourceId && typeof b.resourceId === "object" ? (b.resourceId as any) : null;
      const resourceName = resObj?.name || "Campus Resource";

      return {
        id: b._id.toString(),
        bookingCode: b.bookingCode,
        title: `${resourceName} (${b.quantity}) — ${b.studentName}`,
        resourceId: resObj?._id?.toString() || (b.resourceId ? b.resourceId.toString() : ""),
        resourceName,
        category: resObj?.category || "Equipment",
        location: resObj?.location
          ? `${resObj.location.building}, Room ${resObj.location.room}`
          : "Campus Location",
        studentName: b.studentName,
        studentEmail: b.studentEmail,
        studentId: b.studentId,
        department: b.department,
        purpose: b.purpose,
        quantity: b.quantity,
        status: b.status,
        startAt: b.startAt instanceof Date ? b.startAt.toISOString() : String(b.startAt),
        endAt: b.endAt instanceof Date ? b.endAt.toISOString() : String(b.endAt),
        issuedAt: b.issuedAt instanceof Date ? b.issuedAt.toISOString() : b.issuedAt ? String(b.issuedAt) : undefined,
        returnedAt: b.returnedAt instanceof Date ? b.returnedAt.toISOString() : b.returnedAt ? String(b.returnedAt) : undefined,
        returnCondition: b.returnCondition,
        managerNotes: b.managerNotes,
      };
    });
  }

  /**
   * Generates resource-wise utilization report data.
   */
  static async getResourceUtilizationReport(params: {
    startDate: Date;
    endDate: Date;
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    await connectToDatabase();
    const { startDate, endDate, category, search, page = 1, limit = 20 } = params;

    const resFilter: Record<string, unknown> = {};
    if (category && category !== "all") {
      resFilter.category = category;
    }
    if (search && search.trim()) {
      resFilter.name = { $regex: search.trim(), $options: "i" };
    }

    const resources = await Resource.find(resFilter).sort({ name: 1 }).lean();
    const windowDurationHours = Math.max(1, (endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60));

    // Get current inventory summary for current availability
    const inventorySummary = await BookingLifecycleService.getManagerInventorySummary();
    const inventoryMap = new Map(inventorySummary.map((item) => [item._id, item]));

    // Query confirmed bookings overlapping window
    const confirmedBookings = await Booking.find({
      status: { $in: ["approved", "issued", "returned"] },
      startAt: { $lt: endDate },
      endAt: { $gt: startDate },
    }).lean();

    // Map bookings by resource
    const resourceBookingsMap = new Map<string, { count: number; reservedHours: number; issuedHours: number }>();
    for (const b of confirmedBookings) {
      const rId = b.resourceId.toString();
      const curr = resourceBookingsMap.get(rId) || { count: 0, reservedHours: 0, issuedHours: 0 };
      curr.count += 1;

      const overlapStart = Math.max(new Date(b.startAt).getTime(), startDate.getTime());
      const overlapEnd = Math.min(new Date(b.endAt).getTime(), endDate.getTime());
      const hours = Math.max(0, (overlapEnd - overlapStart) / (1000 * 60 * 60)) * b.quantity;

      if (b.status === "approved") {
        curr.reservedHours += hours;
      } else {
        // issued or returned
        curr.issuedHours += hours;
      }

      resourceBookingsMap.set(rId, curr);
    }

    const reportRows = resources.map((r) => {
      const rId = r._id.toString();
      const usage = resourceBookingsMap.get(rId) || { count: 0, reservedHours: 0, issuedHours: 0 };
      const currentInv = inventoryMap.get(rId);
      const totalCapacityHours = Math.max(1, r.totalQuantity * windowDurationHours);
      const totalUsedHours = usage.reservedHours + usage.issuedHours;
      const utilizationPercent = Math.min(100, Math.round((totalUsedHours / totalCapacityHours) * 1000) / 10);

      return {
        _id: rId,
        name: r.name,
        category: r.category,
        totalQuantity: r.totalQuantity,
        bookingCount: usage.count,
        reservedHours: Math.round(usage.reservedHours * 10) / 10,
        issuedHours: Math.round(usage.issuedHours * 10) / 10,
        totalUsedHours: Math.round(totalUsedHours * 10) / 10,
        utilizationPercent,
        currentAvailability: currentInv ? currentInv.availableQuantity : r.totalQuantity,
        checkedOutQuantity: currentInv ? currentInv.checkedOutQuantity : 0,
        damagedQuantity: currentInv ? currentInv.damagedQuantity : 0,
        missingQuantity: currentInv ? currentInv.missingQuantity : 0,
        status: r.status,
      };
    });

    const total = reportRows.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;
    const paginated = reportRows.slice(skip, skip + limit);

    return {
      data: paginated,
      allRows: reportRows,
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
   * Generates category-wise utilization report data.
   */
  static async getCategoryUtilizationReport(params: {
    startDate: Date;
    endDate: Date;
  }) {
    const { allRows } = await this.getResourceUtilizationReport({
      startDate: params.startDate,
      endDate: params.endDate,
      limit: 1000,
    });

    const windowDurationHours = Math.max(1, (params.endDate.getTime() - params.startDate.getTime()) / (1000 * 60 * 60));
    const catMap = new Map<string, {
      category: string;
      resourceCount: number;
      totalQuantity: number;
      bookingCount: number;
      totalUsedHours: number;
      totalCapacityHours: number;
    }>();

    for (const row of allRows) {
      const cat = row.category || "Uncategorized";
      const existing = catMap.get(cat) || {
        category: cat,
        resourceCount: 0,
        totalQuantity: 0,
        bookingCount: 0,
        totalUsedHours: 0,
        totalCapacityHours: 0,
      };

      existing.resourceCount += 1;
      existing.totalQuantity += row.totalQuantity;
      existing.bookingCount += row.bookingCount;
      existing.totalUsedHours += row.totalUsedHours;
      existing.totalCapacityHours += Math.max(1, row.totalQuantity * windowDurationHours);

      catMap.set(cat, existing);
    }

    return Array.from(catMap.values()).map((c) => ({
      category: c.category,
      resourceCount: c.resourceCount,
      totalQuantity: c.totalQuantity,
      bookingCount: c.bookingCount,
      totalUsedHours: Math.round(c.totalUsedHours * 10) / 10,
      utilizationPercent: Math.min(100, Math.round((c.totalUsedHours / c.totalCapacityHours) * 1000) / 10),
    }));
  }

  /**
   * Generates full overdue equipment report.
   */
  static async getOverdueReport() {
    await connectToDatabase();
    const now = new Date();

    const overdueBookings = await Booking.find({
      status: "issued",
      returnedAt: null,
      endAt: { $lt: now },
    })
      .populate("resourceId", "name category location totalQuantity")
      .sort({ endAt: 1 })
      .lean();

    return overdueBookings.map((b) => {
      const endMs = new Date(b.endAt).getTime();
      const diffMs = now.getTime() - endMs;
      const daysOverdue = Math.max(1, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
      const resObj = b.resourceId && typeof b.resourceId === "object" ? (b.resourceId as any) : null;

      return {
        _id: b._id.toString(),
        bookingCode: b.bookingCode,
        resourceName: resObj?.name || "Campus Resource",
        category: resObj?.category || "Equipment",
        location: resObj?.location
          ? `${resObj.location.building}, Room ${resObj.location.room}`
          : "Campus Location",
        studentName: b.studentName,
        studentEmail: b.studentEmail,
        studentId: b.studentId,
        department: b.department,
        quantity: b.quantity,
        startAt: b.startAt instanceof Date ? b.startAt.toISOString() : String(b.startAt),
        endAt: b.endAt instanceof Date ? b.endAt.toISOString() : String(b.endAt),
        daysOverdue,
        managerNotes: b.managerNotes,
      };
    });
  }

  /**
   * Generates RFC 4180 compliant CSV export for manager reports.
   */
  static async generateCSV(
    type: "resources" | "bookings" | "utilization" | "overdue",
    options?: {
      range?: string;
      startDate?: Date;
      endDate?: Date;
      category?: string;
      search?: string;
    }
  ): Promise<{ filename: string; csv: string }> {
    await connectToDatabase();
    const now = new Date();
    const timestamp = formatDateKeyIST(now);

    switch (type) {
      case "resources": {
        const inventory = await BookingLifecycleService.getManagerInventorySummary();
        const headers = [
          "Resource Name",
          "Category",
          "Building",
          "Room",
          "Status",
          "Total Owned",
          "Available Now",
          "Currently Reserved",
          "Checked Out",
          "Damaged Units",
          "Missing Units",
        ];

        const rows = inventory.map((r) => [
          r.name,
          r.category,
          r.building,
          r.room,
          r.status,
          r.totalQuantity,
          r.availableQuantity,
          r.reservedQuantity,
          r.checkedOutQuantity,
          r.damagedQuantity || 0,
          r.missingQuantity || 0,
        ]);

        const csv = [headers.map(escapeCSV).join(",")]
          .concat(rows.map((row) => row.map(escapeCSV).join(",")))
          .join("\r\n");

        return { filename: `unihub-resources-${timestamp}.csv`, csv };
      }

      case "bookings": {
        const bookings = await Booking.find({})
          .populate("resourceId", "name category")
          .sort({ createdAt: -1 })
          .limit(1000)
          .lean();

        const headers = [
          "Booking Code",
          "Resource Name",
          "Category",
          "Student Name",
          "Student Email",
          "Student ID",
          "Department",
          "Quantity",
          "Start Time (IST)",
          "End Time (IST)",
          "Status",
          "Submitted At (IST)",
          "Return Condition",
          "Manager Notes",
        ];

        const rows = bookings.map((b) => {
          const resObj = b.resourceId && typeof b.resourceId === "object" ? (b.resourceId as any) : null;
          return [
            b.bookingCode,
            resObj?.name || "Campus Resource",
            resObj?.category || "Equipment",
            b.studentName,
            b.studentEmail,
            b.studentId,
            b.department,
            b.quantity,
            formatIST(b.startAt),
            formatIST(b.endAt),
            b.status,
            formatIST(b.createdAt),
            b.returnCondition || "",
            b.managerNotes || "",
          ];
        });

        const csv = [headers.map(escapeCSV).join(",")]
          .concat(rows.map((row) => row.map(escapeCSV).join(",")))
          .join("\r\n");

        return { filename: `unihub-bookings-${timestamp}.csv`, csv };
      }

      case "utilization": {
        const { startDate, endDate } = this.resolveDateRange(
          options?.range,
          options?.startDate,
          options?.endDate
        );
        const { allRows } = await this.getResourceUtilizationReport({
          startDate,
          endDate,
          category: options?.category,
          search: options?.search,
          limit: 1000,
        });

        const headers = [
          "Resource Name",
          "Category",
          "Total Owned Units",
          "Booking Count",
          "Reserved Hours",
          "Issued Hours",
          "Total Used Hours",
          "Utilization Percentage",
          "Available Now",
          "Status",
        ];

        const rows = allRows.map((r) => [
          r.name,
          r.category,
          r.totalQuantity,
          r.bookingCount,
          r.reservedHours,
          r.issuedHours,
          r.totalUsedHours,
          `${r.utilizationPercent}%`,
          r.currentAvailability,
          r.status,
        ]);

        const csv = [headers.map(escapeCSV).join(",")]
          .concat(rows.map((row) => row.map(escapeCSV).join(",")))
          .join("\r\n");

        return { filename: `unihub-utilization-${timestamp}.csv`, csv };
      }

      case "overdue": {
        const overdue = await this.getOverdueReport();
        const headers = [
          "Booking Code",
          "Resource Name",
          "Category",
          "Location",
          "Student Name",
          "Student Email",
          "Student ID",
          "Department",
          "Quantity",
          "Scheduled Return (IST)",
          "Days Overdue",
          "Manager Notes",
        ];

        const rows = overdue.map((b) => [
          b.bookingCode,
          b.resourceName,
          b.category,
          b.location,
          b.studentName,
          b.studentEmail,
          b.studentId,
          b.department,
          b.quantity,
          formatIST(b.endAt),
          b.daysOverdue,
          b.managerNotes || "",
        ]);

        const csv = [headers.map(escapeCSV).join(",")]
          .concat(rows.map((row) => row.map(escapeCSV).join(",")))
          .join("\r\n");

        return { filename: `unihub-overdue-${timestamp}.csv`, csv };
      }

      default:
        throw new Error(`Unsupported export type: ${type}`);
    }
  }
}
