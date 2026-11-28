"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Clock,
  User,
  Mail,
  GraduationCap,
  Building2,
  FileText,
  Boxes,
  MapPin,
  ShieldAlert,
  CheckCircle,
  XCircle,
  PackageCheck,
  RotateCcw,
  Ban,
  Loader2,
  AlertTriangle,
  History,
  X,
  ArrowLeft,
  ChevronRight,
  Copy,
  Check,
} from "lucide-react";
import { IBooking } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";

interface StudentBookingDetailsViewProps {
  initialBooking: IBooking;
}

export function StudentBookingDetailsView({
  initialBooking,
}: StudentBookingDetailsViewProps) {
  const [booking, setBooking] = React.useState<IBooking>(initialBooking);
  const [activityLogs, setActivityLogs] = React.useState<any[]>([]);
  const [loadingActivity, setLoadingActivity] = React.useState(true);
  const [isCancelDialogOpen, setIsCancelDialogOpen] = React.useState(false);
  const [cancellationReason, setCancellationReason] = React.useState("");
  const [isCancelling, setIsCancelling] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = React.useState<string | null>(null);
  const [copiedCode, setCopiedCode] = React.useState(false);

  const fetchActivity = React.useCallback(async (bId: string) => {
    try {
      setLoadingActivity(true);
      const res = await fetch(`/api/bookings/${bId}/activity`);
      const json = await res.json();
      if (res.ok && json.success) {
        setActivityLogs(json.data ?? []);
      }
    } catch {
      // Ignored
    } finally {
      setLoadingActivity(false);
    }
  }, []);

  React.useEffect(() => {
    fetchActivity(booking._id);
  }, [booking._id, fetchActivity]);

  const resource = typeof booking.resourceId === "object" ? booking.resourceId : null;

  // Eligibility: pending, or approved before scheduled start time
  const isEligibleToCancel =
    booking.status === "pending" ||
    (booking.status === "approved" &&
      new Date().getTime() < new Date(booking.startAt).getTime());

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCancelling(true);
    setActionError(null);

    try {
      const res = await fetch(`/api/bookings/${booking._id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentEmail: booking.studentEmail,
          cancellationReason: cancellationReason.trim(),
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to cancel reservation");
      }

      setBooking(json.data);
      setActionSuccess("Your reservation has been cancelled and inventory released.");
      setIsCancelDialogOpen(false);
      fetchActivity(booking._id);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Cancellation failed";
      setActionError(msg);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleCopyCode = (code: string) => {
    try {
      navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  // Lifecycle Step Progress
  const isCancelled = booking.status === "cancelled";
  const isRejected = booking.status === "rejected";

  const steps = [
    { key: "submitted", label: "Request Submitted", done: true },
    {
      key: "approved",
      label: "Manager Approved",
      done: ["approved", "issued", "returned"].includes(booking.status),
      current: booking.status === "approved",
    },
    {
      key: "issued",
      label: "Issued",
      done: ["issued", "returned"].includes(booking.status),
      current: booking.status === "issued",
    },
    {
      key: "returned",
      label: "Completed",
      done: booking.status === "returned",
      current: booking.status === "returned",
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header & Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-4">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/my-bookings" className="hover:text-foreground transition-colors">
            My Reservations
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground/60" />
          <span className="font-mono font-semibold text-foreground">
            {booking.bookingCode}
          </span>
        </div>

        <Button variant="ghost" size="sm" asChild className="gap-2 text-xs w-fit">
          <Link href="/my-bookings">
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Reservations</span>
          </Link>
        </Button>
      </div>

      {actionSuccess && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-xs font-medium text-emerald-800 dark:text-emerald-300">
          <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Main Reservation Voucher Card */}
      <Card className="border border-border/80 bg-card shadow-sm overflow-hidden">
        {/* Voucher Header Strip */}
        <div className="bg-muted/30 p-6 sm:p-8 border-b border-border/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Official Booking Reference
              </span>
              <StatusBadge status={booking.status} />
            </div>
            <div className="flex items-center gap-3">
              <h2 className="font-mono text-2xl sm:text-3xl font-extrabold tracking-wider text-primary">
                {booking.bookingCode}
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopyCode(booking.bookingCode)}
                className="h-8 px-2.5 text-xs gap-1.5"
                title="Copy reference code"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            {isEligibleToCancel && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setIsCancelDialogOpen(true)}
                className="text-xs font-semibold gap-1.5"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Cancel Reservation</span>
              </Button>
            )}
          </div>
        </div>

        {/* Visual Lifecycle Stepper */}
        {!isCancelled && !isRejected && (
          <div className="p-6 border-b border-border/60 bg-background/50">
            <div className="grid grid-cols-4 gap-2 relative">
              {steps.map((step, idx) => (
                <div key={step.key} className="flex flex-col items-center text-center space-y-1.5">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all ${
                      step.current
                        ? "bg-primary text-primary-foreground ring-4 ring-primary/20 scale-105"
                        : step.done
                        ? "bg-emerald-500 text-white"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {step.done ? <Check className="h-4 w-4" /> : idx + 1}
                  </div>
                  <span
                    className={`text-[11px] font-medium leading-tight ${
                      step.current ? "text-primary font-bold" : step.done ? "text-foreground" : "text-muted-foreground"
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Terminal Alerts */}
        {isCancelled && (
          <div className="p-4 border-b border-border/60 bg-muted/40 text-xs text-muted-foreground flex items-center gap-2">
            <Ban className="h-4 w-4 text-slate-500" />
            <span>This reservation was cancelled. Inventory was released back into campus circulation.</span>
          </div>
        )}

        {isRejected && (
          <div className="p-4 border-b border-border/60 bg-destructive/10 text-xs text-destructive flex items-center gap-2">
            <XCircle className="h-4 w-4 text-destructive" />
            <span>This reservation request was declined. {booking.managerNotes ? `Reason: ${booking.managerNotes}` : ""}</span>
          </div>
        )}

        {/* 2-Column Voucher Body */}
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Left: Schedule & Equipment */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Equipment &amp; Schedule
            </h4>

            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-4 text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Boxes className="h-3.5 w-3.5 text-primary" />
                  <span>Resource Name:</span>
                </span>
                <span className="font-bold text-foreground text-right">{resource?.name || "Campus Resource"}</span>
              </div>

              {resource?.category && (
                <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                  <span className="text-muted-foreground">Category:</span>
                  <CategoryBadge category={resource.category} />
                </div>
              )}

              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground">Quantity Reserved:</span>
                <span className="font-bold text-foreground">{booking.quantity} unit(s)</span>
              </div>

              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>Pickup Time (IST):</span>
                </span>
                <span className="font-semibold text-foreground">
                  {new Date(booking.startAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>Return Deadline (IST):</span>
                </span>
                <span className="font-semibold text-foreground">
                  {new Date(booking.endAt).toLocaleString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>

              {resource?.location && (
                <div className="flex items-start justify-between pt-1">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    <span>Location:</span>
                  </span>
                  <span className="text-right text-foreground font-medium">
                    {resource.location.building}, Rm {resource.location.room}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Right: Student Credentials & Purpose */}
          <div className="space-y-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Student Information
            </h4>

            <div className="space-y-3 rounded-xl border border-border/80 bg-muted/20 p-4 text-xs">
              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" />
                  <span>Student Name:</span>
                </span>
                <span className="font-semibold text-foreground">{booking.studentName}</span>
              </div>

              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email:</span>
                </span>
                <span className="font-semibold text-foreground">{booking.studentEmail}</span>
              </div>

              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <GraduationCap className="h-3.5 w-3.5" />
                  <span>Student ID:</span>
                </span>
                <span className="font-semibold text-foreground">{booking.studentId}</span>
              </div>

              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <span className="text-muted-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Department:</span>
                </span>
                <span className="font-semibold text-foreground">{booking.department}</span>
              </div>

              <div className="pt-1">
                <span className="text-muted-foreground block mb-1">Academic Purpose:</span>
                <p className="text-foreground leading-relaxed whitespace-pre-wrap bg-background/50 p-2.5 rounded-lg border border-border/60">
                  {booking.purpose}
                </p>
              </div>

              {booking.managerNotes && (
                <div className="pt-2 border-t border-border/60">
                  <span className="text-xs font-semibold text-primary block mb-0.5">Manager Notes:</span>
                  <p className="text-muted-foreground">{booking.managerNotes}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Activity Trail Card */}
      <Card className="border border-border/80 bg-card p-6 space-y-4">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <span>Chronological Audit Trail</span>
        </h3>

        {loadingActivity ? (
          <div className="flex items-center justify-center py-6 text-muted-foreground text-xs gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Loading timeline...</span>
          </div>
        ) : activityLogs.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">No activity events recorded.</p>
        ) : (
          <div className="space-y-3">
            {activityLogs.map((log) => (
              <div
                key={log._id}
                className="flex items-start gap-3 rounded-xl border border-border/60 bg-muted/20 p-3.5 text-xs"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary font-bold text-[10px]">
                  {log.action.slice(0, 2).toUpperCase()}
                </div>
                <div className="flex-1 space-y-0.5">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="capitalize text-foreground">
                      {log.action === "returned" ? "Completed" : log.action}
                    </span>
                    <span className="text-muted-foreground text-[10px]">
                      {new Date(log.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}
                    </span>
                  </div>
                  <p className="text-muted-foreground text-[11px] leading-relaxed">{log.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* CANCELLATION MODAL */}
      {isCancelDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-20">
          <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-base font-bold text-foreground">
                Cancel Campus Reservation
              </h3>
              <button
                onClick={() => setIsCancelDialogOpen(false)}
                className="h-7 w-7 rounded-md p-1 hover:bg-muted text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {actionError && (
              <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <form onSubmit={handleCancelSubmit} className="space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed">
                Are you sure you want to cancel your reservation for{" "}
                <strong className="text-foreground">{resource?.name || "this resource"}</strong>? This action will immediately release the <strong>{booking.quantity}</strong> reserved units back into campus availability.
              </p>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Cancellation Reason (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Experiment rescheduled by supervisor..."
                  className="w-full rounded-xl border border-border/80 bg-background/50 p-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={cancellationReason}
                  onChange={(e) => setCancellationReason(e.target.value)}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/60">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsCancelDialogOpen(false)}
                >
                  Keep Reservation
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  variant="destructive"
                  disabled={isCancelling}
                  className="gap-2 font-semibold"
                >
                  {isCancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Confirm Cancellation</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
