"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  Filter,
  CheckCircle2,
  XCircle,
  PackageCheck,
  RotateCcw,
  Clock,
  AlertTriangle,
  FileText,
  Boxes,
  Loader2,
  ExternalLink,
  Calendar,
  X,
  History,
  Info,
} from "lucide-react";
import { IBooking, BookingStatus } from "@/types";
import { BOOKING_STATUSES, RESOURCE_CATEGORIES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";

interface DashboardStats {
  totalBookings: number;
  pendingCount: number;
  approvedCount: number;
  issuedCount: number;
  overdueCount: number;
  overdueBookings: Array<{
    _id: string;
    bookingCode: string;
    studentName: string;
    studentEmail: string;
    studentId: string;
    resourceName: string;
    quantity: number;
    endAt: string;
    daysOverdue: number;
  }>;
}

interface NotificationState {
  type: "success" | "error";
  message: string;
}

interface ManagerBookingsQueueProps {
  initialBookings: IBooking[];
  initialStats: DashboardStats;
}

export function ManagerBookingsQueue({
  initialBookings,
  initialStats,
}: ManagerBookingsQueueProps) {
  const [bookings, setBookings] = React.useState<IBooking[]>(initialBookings);
  const [stats, setStats] = React.useState<DashboardStats>(initialStats);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [isLoading, setIsLoading] = React.useState(false);
  const [notification, setNotification] = React.useState<NotificationState | null>(null);

  // Dialog states
  const [activeDialog, setActiveDialog] = React.useState<{
    type: "approve" | "reject" | "issue" | "return" | "cancel" | "details";
    booking: IBooking;
  } | null>(null);

  const [dialogInput, setDialogInput] = React.useState({
    reason: "",
    managerNotes: "",
    returnCondition: "good" as "good" | "damaged" | "missing",
  });
  const [isSubmittingAction, setIsSubmittingAction] = React.useState(false);
  const [dialogError, setDialogError] = React.useState<string | null>(null);
  const [activityLogs, setActivityLogs] = React.useState<any[]>([]);
  const [loadingActivity, setLoadingActivity] = React.useState(false);

  // Auto-dismiss notification after 4s
  React.useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const refreshData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const [bookingsRes, statsRes] = await Promise.all([
        fetch("/api/manager/bookings?limit=50"),
        fetch("/api/manager/dashboard"),
      ]);

      const [bookingsJson, statsJson] = await Promise.all([
        bookingsRes.json(),
        statsRes.json(),
      ]);

      if (bookingsRes.ok && bookingsJson.success) {
        setBookings(bookingsJson.data ?? []);
      }
      if (statsRes.ok && statsJson.success) {
        setStats(statsJson.data);
      }
    } catch {
      // Refresh error ignored
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch activity logs when details dialog opens
  React.useEffect(() => {
    if (activeDialog?.type === "details" && activeDialog.booking._id) {
      setLoadingActivity(true);
      fetch(`/api/bookings/${activeDialog.booking._id}/activity`)
        .then((res) => res.json())
        .then((json) => {
          if (json.success) setActivityLogs(json.data ?? []);
        })
        .catch(() => setActivityLogs([]))
        .finally(() => setLoadingActivity(false));
    }
  }, [activeDialog]);

  const openAction = (
    type: "approve" | "reject" | "issue" | "return" | "cancel" | "details",
    booking: IBooking
  ) => {
    setActiveDialog({ type, booking });
    setDialogInput({
      reason: "",
      managerNotes: "",
      returnCondition: "good",
    });
    setDialogError(null);
  };

  const closeDialog = () => {
    setActiveDialog(null);
    setDialogError(null);
  };

  const handleActionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDialog) return;

    setIsSubmittingAction(true);
    setDialogError(null);

    const { type, booking } = activeDialog;
    let endpoint = "";
    let body: Record<string, unknown> = {};

    switch (type) {
      case "approve":
        endpoint = `/api/bookings/${booking._id}/approve`;
        body = { managerNotes: dialogInput.managerNotes };
        break;
      case "reject":
        if (!dialogInput.reason.trim()) {
          setDialogError("Rejection reason is required.");
          setIsSubmittingAction(false);
          return;
        }
        endpoint = `/api/bookings/${booking._id}/reject`;
        body = {
          reason: dialogInput.reason.trim(),
          managerNotes: dialogInput.managerNotes,
        };
        break;
      case "issue":
        endpoint = `/api/bookings/${booking._id}/issue`;
        body = { managerNotes: dialogInput.managerNotes };
        break;
      case "return":
        endpoint = `/api/bookings/${booking._id}/return`;
        body = {
          returnCondition: dialogInput.returnCondition,
          managerNotes: dialogInput.managerNotes,
        };
        break;
      case "cancel":
        endpoint = `/api/bookings/${booking._id}/cancel`;
        body = { cancellationReason: dialogInput.reason };
        break;
    }

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || `Failed to process ${type} action`);
      }

      setNotification({
        type: "success",
        message: json.message || `Booking ${type} action completed successfully.`,
      });

      closeDialog();
      await refreshData();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setDialogError(err.message);
      } else {
        setDialogError("An unexpected error occurred");
      }
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    const matchesSearch =
      search.trim() === "" ||
      b.bookingCode.toLowerCase().includes(search.toLowerCase()) ||
      b.studentName.toLowerCase().includes(search.toLowerCase()) ||
      b.studentId.toLowerCase().includes(search.toLowerCase()) ||
      (typeof b.resourceId === "object" &&
        b.resourceId?.name.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus =
      statusFilter === "all" || b.status === statusFilter;

    const matchesCategory =
      categoryFilter === "all" ||
      (typeof b.resourceId === "object" &&
        b.resourceId?.category === categoryFilter);

    return matchesSearch && matchesStatus && matchesCategory;
  });

  const statusVariantMap: Record<
    BookingStatus,
    "success" | "warning" | "destructive" | "secondary" | "default" | "muted"
  > = {
    pending: "warning",
    approved: "success",
    issued: "default",
    returned: "secondary",
    cancelled: "muted",
    rejected: "destructive",
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification Banner */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-xl border p-3.5 text-xs transition-all ${
            notification.type === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : "border-destructive/20 bg-destructive/10 text-destructive"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="hover:opacity-75"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Real-time Dashboard Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card className="border-border/80 bg-card p-4">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Total Requests
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-foreground">
            {stats.totalBookings}
          </div>
          <p className="mt-0.5 text-[10px] text-muted-foreground">All-time bookings</p>
        </Card>

        <Card className="border-amber-500/30 bg-amber-500/5 p-4">
          <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
            Pending Approval
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-amber-700 dark:text-amber-400">
            {stats.pendingCount}
          </div>
          <p className="mt-0.5 text-[10px] text-muted-foreground">Action required</p>
        </Card>

        <Card className="border-emerald-500/30 bg-emerald-500/5 p-4">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">
            Approved
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {stats.approvedCount}
          </div>
          <p className="mt-0.5 text-[10px] text-muted-foreground">Awaiting pickup</p>
        </Card>

        <Card className="border-blue-500/30 bg-blue-500/5 p-4">
          <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wider">
            Active Checked-Out
          </span>
          <div className="mt-1.5 text-2xl font-extrabold text-blue-700 dark:text-blue-400">
            {stats.issuedCount}
          </div>
          <p className="mt-0.5 text-[10px] text-muted-foreground">Currently in use</p>
        </Card>

        <Card
          className={`col-span-2 sm:col-span-1 p-4 ${
            stats.overdueCount > 0
              ? "border-destructive/40 bg-destructive/10"
              : "border-border/80 bg-card"
          }`}
        >
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider ${
              stats.overdueCount > 0 ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            Overdue Returns
          </span>
          <div
            className={`mt-1.5 text-2xl font-extrabold ${
              stats.overdueCount > 0 ? "text-destructive" : "text-foreground"
            }`}
          >
            {stats.overdueCount}
          </div>
          <p className="mt-0.5 text-[10px] text-muted-foreground">Past expected end</p>
        </Card>
      </div>

      {/* Overdue Returns Banner & List (Requirement 9) */}
      {stats.overdueCount > 0 && (
        <Card className="border-destructive/30 bg-destructive/5 overflow-hidden">
          <CardHeader className="p-4 pb-3 border-b border-destructive/20 bg-destructive/10">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive shrink-0" />
                <CardTitle className="text-sm font-bold text-destructive">
                  Overdue Equipment Returns ({stats.overdueCount})
                </CardTitle>
              </div>
              <span className="text-[11px] text-destructive/80 font-medium">
                Unreturned items continue reserving capacity indefinitely
              </span>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border/60 bg-muted/30 font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Reference</th>
                    <th className="px-4 py-2.5">Resource</th>
                    <th className="px-4 py-2.5">Student</th>
                    <th className="px-4 py-2.5 text-center">Qty</th>
                    <th className="px-4 py-2.5">Due Date</th>
                    <th className="px-4 py-2.5 text-center">Overdue</th>
                    <th className="px-4 py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {stats.overdueBookings.map((od) => (
                    <tr key={od._id} className="hover:bg-muted/20">
                      <td className="px-4 py-2.5 font-mono font-bold text-primary">
                        {od.bookingCode}
                      </td>
                      <td className="px-4 py-2.5 font-semibold text-foreground">
                        {od.resourceName}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {od.studentName} ({od.studentId})
                      </td>
                      <td className="px-4 py-2.5 text-center font-bold text-foreground">
                        {od.quantity}
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        {new Date(od.endAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Badge variant="destructive" className="text-[10px]">
                          {od.daysOverdue}d overdue
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Button
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => {
                            const bMatch = bookings.find((b) => b._id === od._id);
                            if (bMatch) openAction("return", bMatch);
                          }}
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Process Return</span>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 min-w-0">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by booking code, student name, student ID, or resource..."
            className="pl-9 text-xs w-full"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-muted-foreground">
            <Filter className="h-3.5 w-3.5 shrink-0" />
            <span className="shrink-0">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent font-medium text-foreground focus:outline-none"
            >
              <option value="all">All Statuses</option>
              {BOOKING_STATUSES.map((st) => (
                <option key={st} value={st} className="capitalize">
                  {st === "returned" ? "Completed (returned)" : st}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-muted-foreground">
            <span className="shrink-0">Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="bg-transparent font-medium text-foreground focus:outline-none max-w-[130px] sm:max-w-none"
            >
              <option value="all">All Categories</option>
              {RESOURCE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Bookings Queue Table */}
      {filteredBookings.length === 0 ? (
        <Card className="border-dashed p-12 text-center">
          <p className="text-sm text-muted-foreground">
            No booking requests match your selected filters.
          </p>
        </Card>
      ) : (
        <Card className="overflow-hidden border-border/80">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border/60 bg-muted/40 font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3 text-center">Units</th>
                    <th className="px-4 py-3">Schedule</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredBookings.map((b) => {
                    const resourceObj = typeof b.resourceId === "object" ? b.resourceId : null;
                    const resourceName = resourceObj?.name || "Resource";
                    const isOverdue =
                      b.status === "issued" &&
                      !b.returnedAt &&
                      new Date(b.endAt).getTime() < Date.now();

                    return (
                      <tr
                        key={b._id}
                        className="hover:bg-muted/20 transition-colors"
                      >
                        <td className="px-4 py-3 font-mono font-bold text-primary">
                          {b.bookingCode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-foreground">
                            {b.studentName}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {b.studentId} &bull; {b.department}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-foreground">
                            {resourceName}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {resourceObj?.category || ""}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="font-bold text-foreground">
                            {b.quantity}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          <div>
                            {new Date(b.startAt).toLocaleDateString()} {new Date(b.startAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                          <div className="text-[10px]">
                            to {new Date(b.endAt).toLocaleDateString()} {new Date(b.endAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <StatusBadge status={isOverdue ? "overdue" : b.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* PENDING: Approve or Reject */}
                            {b.status === "pending" && (
                              <>
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="h-7 px-2.5 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                  onClick={() => openAction("approve", b)}
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  <span>Approve</span>
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 px-2 text-xs text-destructive hover:bg-destructive/10"
                                  onClick={() => openAction("reject", b)}
                                >
                                  <XCircle className="h-3.5 w-3.5" />
                                  <span>Reject</span>
                                </Button>
                              </>
                            )}

                            {/* APPROVED: Issue or Cancel */}
                            {b.status === "approved" && (
                              <>
                                <Button
                                  variant="default"
                                  size="sm"
                                  className="h-7 px-2.5 text-xs gap-1"
                                  onClick={() => openAction("issue", b)}
                                >
                                  <PackageCheck className="h-3.5 w-3.5" />
                                  <span>Issue</span>
                                </Button>
                                {new Date().getTime() < new Date(b.startAt).getTime() && (
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 px-2 text-xs text-muted-foreground hover:text-destructive"
                                    onClick={() => openAction("cancel", b)}
                                  >
                                    Cancel
                                  </Button>
                                )}
                              </>
                            )}

                            {/* ISSUED: Process Return */}
                            {b.status === "issued" && (
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs gap-1"
                                onClick={() => openAction("return", b)}
                              >
                                <RotateCcw className="h-3.5 w-3.5" />
                                <span>Return</span>
                              </Button>
                            )}

                            {/* Details modal trigger */}
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                              onClick={() => openAction("details", b)}
                              title="View details & history"
                            >
                              <Info className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* ACTION DIALOG MODAL */}
      {activeDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-base font-bold text-foreground capitalize">
                {activeDialog.type === "details"
                  ? `Booking Overview: ${activeDialog.booking.bookingCode}`
                  : `${activeDialog.type} Booking: ${activeDialog.booking.bookingCode}`}
              </h3>
              <button
                onClick={closeDialog}
                className="h-7 w-7 rounded-md p-1 hover:bg-muted text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {dialogError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{dialogError}</span>
              </div>
            )}

            {/* DETAILS VIEW */}
            {activeDialog.type === "details" ? (
              <div className="mt-4 space-y-4 text-xs">
                <div className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Resource:</span>
                    <span className="font-semibold text-foreground">
                      {typeof activeDialog.booking.resourceId === "object"
                        ? activeDialog.booking.resourceId.name
                        : "Campus Resource"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Student:</span>
                    <span className="font-semibold text-foreground">
                      {activeDialog.booking.studentName} ({activeDialog.booking.studentEmail})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Quantity:</span>
                    <span className="font-bold text-foreground">
                      {activeDialog.booking.quantity} unit(s)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Window:</span>
                    <span className="text-foreground">
                      {new Date(activeDialog.booking.startAt).toLocaleString()} &bull; {new Date(activeDialog.booking.endAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Current Status:</span>
                    <Badge
                      variant={statusVariantMap[activeDialog.booking.status] || "default"}
                      className="capitalize text-[10px]"
                    >
                      {activeDialog.booking.status}
                    </Badge>
                  </div>
                </div>

                <div>
                  <span className="font-semibold text-foreground">Purpose &amp; Coursework Notes:</span>
                  <p className="mt-1 rounded-lg border border-border bg-background p-2.5 text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {activeDialog.booking.purpose}
                  </p>
                </div>

                {activeDialog.booking.managerNotes && (
                  <div>
                    <span className="font-semibold text-foreground">Manager Remarks:</span>
                    <p className="mt-1 rounded-lg border border-border bg-background p-2.5 text-muted-foreground leading-relaxed">
                      {activeDialog.booking.managerNotes}
                    </p>
                  </div>
                )}

                {/* Activity History Timeline */}
                <div className="pt-2 border-t border-border/60">
                  <span className="font-semibold text-foreground flex items-center gap-1.5 mb-2">
                    <History className="h-3.5 w-3.5 text-primary" />
                    <span>Audit History Trail</span>
                  </span>

                  {loadingActivity ? (
                    <div className="flex items-center gap-2 py-4 justify-center text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Loading history...</span>
                    </div>
                  ) : activityLogs.length === 0 ? (
                    <p className="text-muted-foreground py-2">No activity records logged.</p>
                  ) : (
                    <div className="space-y-2">
                      {activityLogs.map((log) => (
                        <div
                          key={log._id}
                          className="rounded-lg border border-border/60 bg-muted/20 p-2.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span className="capitalize text-primary">{log.action}</span>
                            <span className="text-muted-foreground text-[10px]">
                              {new Date(log.createdAt).toLocaleString()}
                            </span>
                          </div>
                          <p className="mt-0.5 text-muted-foreground">{log.description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button variant="outline" size="sm" onClick={closeDialog}>
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              /* MUTATION FORM */
              <form onSubmit={handleActionSubmit} className="mt-4 space-y-4">
                {activeDialog.type === "approve" && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Confirming approval will officially commit{" "}
                    <strong>{activeDialog.booking.quantity} unit(s)</strong> of inventory for the scheduled interval.
                  </p>
                )}

                {activeDialog.type === "reject" && (
                  <div>
                    <label className="text-xs font-semibold text-foreground">
                      Reason for Rejection *
                    </label>
                    <textarea
                      required
                      rows={2}
                      placeholder="State reason for rejecting request (e.g. maintenance conflict, invalid coursework)..."
                      className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={dialogInput.reason}
                      onChange={(e) =>
                        setDialogInput({ ...dialogInput, reason: e.target.value })
                      }
                    />
                  </div>
                )}

                {activeDialog.type === "issue" && (
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Verify student credentials ({activeDialog.booking.studentName}, ID: {activeDialog.booking.studentId}) before handing over physical equipment. Status will transition to <strong>issued</strong>.
                  </p>
                )}

                {activeDialog.type === "return" && (
                  <div className="space-y-3">
                    <div>
                      <label className="text-xs font-semibold text-foreground">
                        Return Inspection Condition *
                      </label>
                      <select
                        value={dialogInput.returnCondition}
                        onChange={(e) =>
                          setDialogInput({
                            ...dialogInput,
                            returnCondition: e.target.value as "good" | "damaged" | "missing",
                          })
                        }
                        className="mt-1 w-full rounded-md border border-input bg-background p-2 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      >
                        <option value="good">Good (Ready for re-circulation)</option>
                        <option value="damaged">Damaged (Requires maintenance / repair)</option>
                        <option value="missing">Missing / Lost (Equipment not returned)</option>
                      </select>
                    </div>

                    {dialogInput.returnCondition !== "good" && (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-900 dark:text-amber-300">
                        Marking items as <strong>{dialogInput.returnCondition}</strong> will automatically increment the resource&apos;s maintenance inventory, preventing damaged units from being booked.
                      </div>
                    )}
                  </div>
                )}

                {activeDialog.type === "cancel" && (
                  <div>
                    <label className="text-xs font-semibold text-foreground">
                      Cancellation Reason (Optional)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Optional cancellation note..."
                      className="mt-1 w-full rounded-md border border-input bg-background p-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                      value={dialogInput.reason}
                      onChange={(e) =>
                        setDialogInput({ ...dialogInput, reason: e.target.value })
                      }
                    />
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-foreground">
                    Manager Notes (Optional)
                  </label>
                  <Input
                    placeholder="Internal reference notes..."
                    className="mt-1 text-xs"
                    value={dialogInput.managerNotes}
                    onChange={(e) =>
                      setDialogInput({ ...dialogInput, managerNotes: e.target.value })
                    }
                  />
                </div>

                <div className="mt-6 flex items-center justify-end gap-2 border-t border-border/60 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={closeDialog}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isSubmittingAction}
                    className="gap-2"
                  >
                    {isSubmittingAction && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    <span className="capitalize">Confirm {activeDialog.type}</span>
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
