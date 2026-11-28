"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  CalendarCheck,
  Clock,
  Box,
  ExternalLink,
  Loader2,
  AlertCircle,
  Mail,
  RotateCcw,
  Boxes,
  MapPin,
  Calendar,
  Sparkles,
} from "lucide-react";
import { IBooking, BookingStatus } from "@/types";
import { BOOKING_STATUSES } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";

export function StudentBookingsView() {
  const [email, setEmail] = React.useState("");
  const [activeQueryEmail, setActiveQueryEmail] = React.useState<string | null>(null);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [bookings, setBookings] = React.useState<IBooking[]>([]);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const fetchBookings = React.useCallback(async (studentEmail: string) => {
    if (!studentEmail.trim()) return;

    setIsLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams({
        studentEmail: studentEmail.trim().toLowerCase(),
        limit: "100",
      });

      const res = await fetch(`/api/bookings?${params.toString()}`);
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to fetch reservations");
      }

      setBookings(json.data ?? []);
      setActiveQueryEmail(studentEmail.trim().toLowerCase());

      try {
        localStorage.setItem("unihub_student_email", studentEmail.trim().toLowerCase());
      } catch {
        // LocalStorage unavailable
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load reservations";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Pre-fill from localStorage on mount
  React.useEffect(() => {
    try {
      const savedEmail = localStorage.getItem("unihub_student_email");
      if (savedEmail) {
        setEmail(savedEmail);
        fetchBookings(savedEmail);
      }
    } catch {
      // LocalStorage unavailable
    }
  }, [fetchBookings]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      fetchBookings(email.trim());
    }
  };

  const filtered = bookings.filter((b) => {
    if (statusFilter === "all") return true;
    return b.status === statusFilter;
  });

  const pendingCount = bookings.filter((b) => b.status === "pending").length;
  const approvedCount = bookings.filter((b) => b.status === "approved").length;
  const issuedCount = bookings.filter((b) => b.status === "issued").length;

  return (
    <div className="space-y-6">
      {/* Search / Lookup Bar Card */}
      <Card className="border border-border/80 bg-card p-5 shadow-xs">
        <form
          onSubmit={handleSearchSubmit}
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
        >
          <div className="relative flex-1">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="email"
              required
              placeholder="Enter your student email address (e.g. alex.morgan@university.edu)..."
              className="pl-10 text-xs sm:text-sm h-10 bg-background/50 border-border/80"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <Button type="submit" size="default" disabled={isLoading} className="gap-2 h-10 px-5 shadow-xs font-semibold">
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>Find Reservations</span>
          </Button>
        </form>

        {activeQueryEmail && (
          <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted-foreground border-t border-border/60 pt-3">
            <div className="flex items-center gap-2">
              <span>Active student query:</span>
              <span className="font-semibold text-foreground bg-muted px-2 py-0.5 rounded font-mono">
                {activeQueryEmail}
              </span>
            </div>

            <button
              type="button"
              onClick={() => fetchBookings(activeQueryEmail)}
              className="flex items-center gap-1.5 hover:text-foreground transition-colors cursor-pointer text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Refresh list</span>
            </button>
          </div>
        )}
      </Card>

      {/* Quick Summary Metrics when bookings exist */}
      {activeQueryEmail && bookings.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-border/80 bg-card p-3.5">
            <span className="text-[11px] font-medium text-muted-foreground">Total Bookings</span>
            <p className="text-xl font-bold text-foreground mt-0.5">{bookings.length}</p>
          </div>
          <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
            <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">Awaiting Approval</span>
            <p className="text-xl font-bold text-amber-700 dark:text-amber-400 mt-0.5">{pendingCount}</p>
          </div>
          <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3.5">
            <span className="text-[11px] font-medium text-blue-700 dark:text-blue-400">Approved Slots</span>
            <p className="text-xl font-bold text-blue-700 dark:text-blue-400 mt-0.5">{approvedCount}</p>
          </div>
          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3.5">
            <span className="text-[11px] font-medium text-indigo-700 dark:text-indigo-400">Checked Out Gear</span>
            <p className="text-xl font-bold text-indigo-700 dark:text-indigo-400 mt-0.5">{issuedCount}</p>
          </div>
        </div>
      )}

      {/* Status Filter Tabs */}
      {activeQueryEmail && bookings.length > 0 && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
          <Button
            variant={statusFilter === "all" ? "default" : "outline"}
            size="sm"
            className="h-8 text-xs rounded-lg font-medium"
            onClick={() => setStatusFilter("all")}
          >
            All Bookings ({bookings.length})
          </Button>
          {BOOKING_STATUSES.map((st) => {
            const count = bookings.filter((b) => b.status === st).length;
            if (count === 0) return null;
            return (
              <Button
                key={st}
                variant={statusFilter === st ? "default" : "outline"}
                size="sm"
                className="h-8 text-xs capitalize rounded-lg font-medium"
                onClick={() => setStatusFilter(st)}
              >
                {st === "returned" ? "Completed" : st} ({count})
              </Button>
            );
          })}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="flex items-center justify-between rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-xs text-destructive">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => activeQueryEmail && fetchBookings(activeQueryEmail)}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Loading state skeleton */}
      {isLoading && (
        <div className="space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-28 animate-pulse rounded-xl border border-border/80 bg-card p-5 space-y-3"
            >
              <div className="h-4 w-1/4 bg-muted rounded" />
              <div className="h-5 w-1/2 bg-muted rounded" />
            </div>
          ))}
        </div>
      )}

      {/* Initial Empty State: Prompt to Search */}
      {!isLoading && !activeQueryEmail && (
        <Card className="border border-dashed border-border/90 bg-card/60 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-xs">
            <CalendarCheck className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-foreground">
            Search Student Reservations
          </h3>
          <p className="mt-1 max-w-md mx-auto text-xs text-muted-foreground leading-relaxed">
            Enter the university email address you used during reservation submission to view active status, pickup windows, and return history.
          </p>
        </Card>
      )}

      {/* No Bookings Found for this Email */}
      {!isLoading && activeQueryEmail && bookings.length === 0 && (
        <Card className="border border-dashed border-border/90 bg-card/60 p-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <CalendarCheck className="h-7 w-7" />
          </div>
          <h3 className="mt-4 text-base font-bold text-foreground">
            No Reservations Found for {activeQueryEmail}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm mx-auto">
            There are no booking records associated with this email address yet.
          </p>
          <Button size="sm" asChild className="mt-5 gap-2">
            <Link href="/resources">
              <Boxes className="h-4 w-4" />
              <span>Browse Catalog &amp; Book</span>
            </Link>
          </Button>
        </Card>
      )}

      {/* Filtered Reservation Cards */}
      {!isLoading && filtered.length > 0 && (
        <div className="space-y-3">
          {filtered.map((item) => {
            const resourceObj = typeof item.resourceId === "object" ? item.resourceId : null;
            const resourceName = resourceObj?.name || "Campus Resource";
            const category = resourceObj?.category || "Equipment";

            return (
              <Card
                key={item._id}
                className="group border border-border/80 bg-card transition-all hover:border-primary/40 hover:shadow-md overflow-hidden"
              >
                <CardContent className="p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                          {item.bookingCode}
                        </span>
                        <CategoryBadge category={category} />
                        <StatusBadge status={item.status} />
                      </div>

                      <h4 className="text-base font-bold text-foreground group-hover:text-primary transition-colors">
                        {resourceName}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground pt-1">
                        <div className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span>
                            {new Date(item.startAt).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })} &rarr; {new Date(item.endAt).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Box className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                          <span>
                            Quantity: <strong className="text-foreground">{item.quantity}</strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 pt-2 sm:pt-0 border-t border-border/50 sm:border-0">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-9 gap-1.5 border-border/80 font-medium"
                        asChild
                      >
                        <Link href={`/my-bookings/${item._id}`}>
                          <span>View Reservation Slip</span>
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
