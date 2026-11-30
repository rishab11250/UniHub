"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  User,
  Boxes,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  ShieldAlert,
  Copy,
  Check,
  MapPin,
  Sparkles,
  CalendarCheck,
} from "lucide-react";
import { IResource, AvailabilityResult, IBooking } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";
import { formatIST, formatApiError } from "@/lib/format";

interface BookingFormProps {
  resource: IResource;
  initialFrom?: string;
  initialTo?: string;
  initialQuantity?: number;
}

function formatToDatetimeLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

export function BookingForm({
  resource,
  initialFrom,
  initialTo,
  initialQuantity,
}: BookingFormProps) {
  // Default: start tomorrow at 09:00, end tomorrow at 17:00
  const defaultStart = new Date(Date.now() + 24 * 3600 * 1000);
  defaultStart.setHours(9, 0, 0, 0);

  const defaultEnd = new Date(Date.now() + 24 * 3600 * 1000);
  defaultEnd.setHours(17, 0, 0, 0);

  const parsedStart = initialFrom ? new Date(initialFrom) : null;
  const parsedEnd = initialTo ? new Date(initialTo) : null;

  const initialStartStr =
    parsedStart && !isNaN(parsedStart.getTime())
      ? formatToDatetimeLocal(parsedStart)
      : formatToDatetimeLocal(defaultStart);
  const initialEndStr =
    parsedEnd && !isNaN(parsedEnd.getTime())
      ? formatToDatetimeLocal(parsedEnd)
      : formatToDatetimeLocal(defaultEnd);
  const safeInitialQty =
    initialQuantity && initialQuantity >= 1
      ? Math.min(initialQuantity, resource.totalQuantity)
      : 1;

  const [formData, setFormData] = React.useState({
    studentName: "",
    studentEmail: "",
    studentId: "",
    department: "",
    purpose: "",
    quantity: safeInitialQty,
    startAt: initialStartStr,
    endAt: initialEndStr,
  });

  const [availability, setAvailability] = React.useState<AvailabilityResult | null>(null);
  const [blockedWindows, setBlockedWindows] = React.useState<{ startAt: string; endAt: string }[]>([]);
  const [checkingAvailability, setCheckingAvailability] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [createdBooking, setCreatedBooking] = React.useState<IBooking | null>(null);
  const [copiedCode, setCopiedCode] = React.useState(false);

  // Load saved student details from localStorage
  React.useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("unihub_student_email");
      const savedName = localStorage.getItem("unihub_student_name");
      const savedId = localStorage.getItem("unihub_student_id");
      const savedDept = localStorage.getItem("unihub_student_dept");

      setFormData((prev) => ({
        ...prev,
        studentEmail: savedEmail || prev.studentEmail,
        studentName: savedName || prev.studentName,
        studentId: savedId || prev.studentId,
        department: savedDept || prev.department,
      }));
    } catch {
      // LocalStorage unavailable
    }
  }, []);

  // Check live availability with debouncing
  React.useEffect(() => {
    const startDate = new Date(formData.startAt);
    const endDate = new Date(formData.endAt);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      setAvailability(null);
      return;
    }

    if (endDate.getTime() <= startDate.getTime()) {
      setAvailability(null);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingAvailability(true);
      try {
        const params = new URLSearchParams({
          startAt: startDate.toISOString(),
          endAt: endDate.toISOString(),
          quantity: String(formData.quantity),
        });

        const [res, unavailRes] = await Promise.all([
          fetch(`/api/resources/${resource._id}/availability?${params.toString()}`),
          fetch(
            `/api/resources/${resource._id}/unavailable?${new URLSearchParams({
              from: startDate.toISOString(),
              to: endDate.toISOString(),
              quantity: String(formData.quantity),
            }).toString()}`
          ),
        ]);
        const json = await res.json();
        const unavailJson = await unavailRes.json().catch(() => null);

        if (res.ok && json.success) {
          setAvailability(json.data);
        } else {
          setAvailability(null);
        }

        if (unavailRes.ok && unavailJson?.success) {
          setBlockedWindows(unavailJson.data?.unavailableWindows ?? []);
        } else {
          setBlockedWindows([]);
        }
      } catch {
        setAvailability(null);
        setBlockedWindows([]);
      } finally {
        setCheckingAvailability(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [formData.startAt, formData.endAt, formData.quantity, resource._id]);

  const durationHours = React.useMemo(() => {
    const s = new Date(formData.startAt).getTime();
    const e = new Date(formData.endAt).getTime();
    if (isNaN(s) || isNaN(e) || e <= s) return 0;
    return Math.round(((e - s) / (1000 * 60 * 60)) * 10) / 10;
  }, [formData.startAt, formData.endAt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const startDate = new Date(formData.startAt);
    const endDate = new Date(formData.endAt);

    if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) {
      setFormError("Please provide valid start and return dates and times.");
      return;
    }

    if (endDate.getTime() <= startDate.getTime()) {
      setFormError("Return time must be strictly after start time.");
      return;
    }

    if (startDate.getTime() <= Date.now() - 120000) {
      setFormError("Scheduled start time must be in the future.");
      return;
    }

    if (
      !formData.studentName.trim() ||
      !formData.studentEmail.trim() ||
      !formData.studentId.trim() ||
      !formData.department.trim() ||
      !formData.purpose.trim()
    ) {
      setFormError("Please complete all required student verification and purpose fields.");
      return;
    }

    if (availability && !availability.canRequest) {
      setFormError(
        `Insufficient available units. Available: ${availability.availableQuantity}, requested: ${formData.quantity}.`
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        resourceId: resource._id,
        studentName: formData.studentName.trim(),
        studentEmail: formData.studentEmail.trim().toLowerCase(),
        studentId: formData.studentId.trim(),
        department: formData.department.trim(),
        purpose: formData.purpose.trim(),
        quantity: Number(formData.quantity),
        startAt: startDate.toISOString(),
        endAt: endDate.toISOString(),
      };

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(formatApiError(json, "Failed to submit booking request"));
      }

      try {
        localStorage.setItem("unihub_student_email", formData.studentEmail.trim().toLowerCase());
        localStorage.setItem("unihub_student_name", formData.studentName.trim());
        localStorage.setItem("unihub_student_id", formData.studentId.trim());
        localStorage.setItem("unihub_student_dept", formData.department.trim());
      } catch {
        // LocalStorage unavailable
      }

      setCreatedBooking(json.data);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setFormError(msg);
    } finally {
      setIsSubmitting(false);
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

  // SUCCESS VOUCHER VIEW
  if (createdBooking) {
    return (
      <Card className="max-w-2xl mx-auto border border-emerald-500/30 bg-card shadow-xl overflow-hidden animate-in fade-in-50 duration-200">
        <div className="bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-transparent p-6 sm:p-8 text-center border-b border-emerald-500/20">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500 text-white shadow-md shadow-emerald-500/25">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            Reservation Request Submitted
          </h2>
          <p className="mt-1.5 text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
            Your booking reference has been registered and routed to campus facility managers for review.
          </p>
        </div>

        <CardContent className="p-6 sm:p-8 space-y-6">
          {/* Reference Voucher Slip */}
          <div className="rounded-xl border border-primary/25 bg-gradient-to-b from-primary/5 to-transparent p-5 text-center relative">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Official Booking Reference
            </span>
            <div className="mt-1 flex items-center justify-center gap-3">
              <span className="font-mono text-2xl sm:text-3xl font-black tracking-wider text-primary">
                {createdBooking.bookingCode}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleCopyCode(createdBooking.bookingCode)}
                className="h-8 px-2.5 text-xs gap-1.5 border-primary/30"
                title="Copy reference code"
              >
                {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>

          {/* Details Table */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-2.5 text-xs">
            <div className="flex justify-between border-b border-border/60 pb-2">
              <span className="text-muted-foreground">Campus Resource:</span>
              <span className="font-semibold text-foreground">{resource.name}</span>
            </div>
            <div className="flex justify-between border-b border-border/60 pb-2">
              <span className="text-muted-foreground">Units Requested:</span>
              <span className="font-semibold text-foreground">{createdBooking.quantity} unit(s)</span>
            </div>
            <div className="flex justify-between border-b border-border/60 pb-2">
              <span className="text-muted-foreground">Scheduled Window:</span>
              <span className="text-foreground font-medium">
                {new Date(createdBooking.startAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })} &rarr; {new Date(createdBooking.endAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
            <div className="flex justify-between pt-1 items-center">
              <span className="text-muted-foreground">Initial Status:</span>
              <StatusBadge status={createdBooking.status} />
            </div>
          </div>

          {/* Guidelines Box */}
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-amber-900 dark:text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
            <p>
              <strong>What happens next?</strong> Campus managers review pending requests. Once approved, you can check in at{" "}
              <strong>{resource.location.building}, Rm {resource.location.room}</strong> at your scheduled start time.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Button asChild size="lg" className="flex-1 gap-2 font-semibold shadow-sm">
              <Link href={`/my-bookings/${createdBooking._id}`}>
                <CalendarCheck className="h-4 w-4" />
                <span>View Reservation Details</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" asChild size="lg" className="flex-1 border-border/80">
              <Link href="/resources">Browse Catalog</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // ACTIVE BOOKING FORM
  const isDateInvalid = new Date(formData.endAt).getTime() <= new Date(formData.startAt).getTime();
  const isCapacityInsufficient = availability !== null && !availability.canRequest;

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-8 lg:grid-cols-3 items-start">
      {/* Left 2 Cols: Form Fields */}
      <div className="space-y-6 lg:col-span-2">
        {formError && (
          <div className="flex items-center gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs font-medium text-destructive">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* Section 1: Reservation Window */}
        <Card className="border border-border/80 bg-card p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span>1. Reservation Interval &amp; Capacity</span>
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Select your scheduled pickup and return times. Live fleet capacity updates instantly.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span>Start Date &amp; Time *</span>
              </label>
              <Input
                type="datetime-local"
                required
                className="h-10 text-xs bg-background/50 border-border/80 font-medium"
                value={formData.startAt}
                onChange={(e) => setFormData({ ...formData, startAt: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <span>Return Date &amp; Time *</span>
              </label>
              <Input
                type="datetime-local"
                required
                className="h-10 text-xs bg-background/50 border-border/80 font-medium"
                value={formData.endAt}
                onChange={(e) => setFormData({ ...formData, endAt: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:items-end pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span>Requested Quantity *</span>
                <span className="text-[11px] font-normal text-muted-foreground">
                  (Fleet Max: {resource.totalQuantity})
                </span>
              </label>
              <Input
                type="number"
                min={1}
                max={resource.totalQuantity}
                required
                className="h-10 text-xs bg-background/50 border-border/80 font-semibold"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                  })
                }
              />
            </div>

            {/* Live Availability Feedback Badge */}
            <div className="rounded-xl border border-border/80 bg-muted/40 p-3 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-[11px] font-medium">Availability:</span>
                {checkingAvailability ? (
                  <span className="flex items-center gap-1.5 text-primary text-[11px] font-medium">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    <span>Verifying...</span>
                  </span>
                ) : isDateInvalid ? (
                  <span className="text-destructive font-semibold text-[11px]">
                    Return time must be after start
                  </span>
                ) : availability ? (
                  <Badge
                    variant={availability.canRequest ? "success" : "destructive"}
                    className="text-[11px] font-semibold"
                  >
                    {availability.canRequest
                      ? `${availability.availableQuantity} of ${availability.totalQuantity} Available`
                      : `Only ${availability.availableQuantity} Available`}
                  </Badge>
                ) : (
                  <span className="text-muted-foreground text-[11px]">Specify dates</span>
                )}
              </div>
              {!checkingAvailability && !isDateInvalid && blockedWindows.length > 0 && (
                <div className="border-t border-border/60 pt-2 text-[11px] text-destructive space-y-1">
                  <div className="font-semibold">Blocked windows in selected range (IST):</div>
                  <ul className="space-y-0.5 font-mono">
                    {blockedWindows.map((w, idx) => (
                      <li key={idx}>
                        {formatIST(w.startAt)} – {formatIST(w.endAt)}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </Card>

        {/* Section 2: Student Credentials */}
        <Card className="border border-border/80 bg-card p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <User className="h-4 w-4 text-primary" />
              <span>2. Student Verification Credentials</span>
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Enter your official university credentials for booking verification and status tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Full Name *
              </label>
              <Input
                required
                placeholder="e.g. Alex Morgan"
                className="h-10 text-xs bg-background/50 border-border/80"
                value={formData.studentName}
                onChange={(e) => setFormData({ ...formData, studentName: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Student Email Address *
              </label>
              <Input
                type="email"
                required
                placeholder="alex.morgan@university.edu"
                className="h-10 text-xs bg-background/50 border-border/80"
                value={formData.studentEmail}
                onChange={(e) => setFormData({ ...formData, studentEmail: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Student ID / Roll No *
              </label>
              <Input
                required
                placeholder="e.g. CS-2024-042"
                className="h-10 text-xs bg-background/50 border-border/80"
                value={formData.studentId}
                onChange={(e) => setFormData({ ...formData, studentId: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Academic Department *
              </label>
              <Input
                required
                placeholder="e.g. Computer Science &amp; Engineering"
                className="h-10 text-xs bg-background/50 border-border/80"
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Research Purpose / Coursework Title *</span>
              <span className="text-[11px] font-normal text-muted-foreground">
                Required for manager approval
              </span>
            </label>
            <textarea
              required
              rows={3}
              placeholder="Detail your academic purpose, thesis project, or laboratory coursework requiring this equipment..."
              className="w-full rounded-xl border border-border/80 bg-background/50 p-3 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              value={formData.purpose}
              onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
            />
          </div>
        </Card>

        {/* Submit Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Button variant="outline" size="sm" asChild className="border-border/80">
            <Link href={`/resources/${resource._id}`}>Cancel</Link>
          </Button>

          <Button
            type="submit"
            size="lg"
            disabled={isSubmitting || isDateInvalid || isCapacityInsufficient || checkingAvailability}
            className="gap-2 font-semibold shadow-md shadow-primary/15"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Submit Reservation Request</span>
          </Button>
        </div>
      </div>

      {/* Right Column: Sticky Summary & Terms */}
      <div className="space-y-6 lg:sticky lg:top-24">
        <Card className="border border-border/80 bg-card p-6 shadow-sm space-y-5">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Reservation Summary
          </h4>

          {/* Resource Snapshot */}
          <div className="flex items-start gap-3 border-b border-border/60 pb-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20">
              <Boxes className="h-6 w-6" />
            </div>
            <div>
              <CategoryBadge category={resource.category} />
              <h5 className="font-bold text-sm text-foreground mt-1 line-clamp-1">
                {resource.name}
              </h5>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                <MapPin className="h-3 w-3 text-primary shrink-0" />
                <span className="truncate">{resource.location.building}, Rm {resource.location.room}</span>
              </div>
            </div>
          </div>

          {/* Calculation Metrics */}
          <div className="space-y-2.5 text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Units Requested:</span>
              <span className="font-bold text-foreground">{formData.quantity} unit{formData.quantity > 1 ? "s" : ""}</span>
            </div>
            <div className="flex justify-between">
              <span>Duration:</span>
              <span className="font-bold text-foreground">{durationHours > 0 ? `${durationHours} hours` : "—"}</span>
            </div>
            <div className="flex justify-between border-t border-border/60 pt-2 text-foreground">
              <span className="font-medium">Total Usage:</span>
              <span className="font-bold text-primary">
                {durationHours > 0 ? `${durationHours * formData.quantity} unit-hours` : "—"}
              </span>
            </div>
          </div>

          {/* Policy Checklist */}
          <div className="rounded-xl border border-border/80 bg-muted/20 p-4 space-y-2.5 text-[11px] text-muted-foreground">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span>Campus Policy Notice</span>
            </div>
            <p>
              Your reservation enters a <strong>pending approval</strong> queue. Approved requests hold inventory continuously until the scheduled return inspection.
            </p>
          </div>
        </Card>
      </div>
    </form>
  );
}
