"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Filter,
  Clock,
  MapPin,
  User,
  ArrowRight,
  X,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";
import { formatIST } from "@/services/analytics.service";

interface CalendarEvent {
  id: string;
  bookingCode: string;
  title: string;
  resourceId: string;
  resourceName: string;
  category: string;
  location: string;
  studentName: string;
  studentEmail: string;
  studentId: string;
  department: string;
  purpose: string;
  quantity: number;
  status: string;
  startAt: string;
  endAt: string;
  issuedAt?: string;
  returnedAt?: string;
  returnCondition?: string;
  managerNotes?: string;
}

interface BookingCalendarProps {
  initialEvents: CalendarEvent[];
  categories: string[];
  resources: Array<{ _id: string; name: string; category: string }>;
}

export function BookingCalendar({ initialEvents = [], categories = [], resources = [] }: BookingCalendarProps) {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [view, setView] = useState<"month" | "week" | "day">("month");
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedResource, setSelectedResource] = useState<string>("all");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");

  // Selected event modal
  const [activeEvent, setActiveEvent] = useState<CalendarEvent | null>(null);

  // Re-fetch events when date or filters change
  const loadEvents = useCallback(async () => {
    setIsLoading(true);
    try {
      let start: Date;
      let end: Date;

      if (view === "month") {
        start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1 - 7);
        end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 14);
      } else if (view === "week") {
        const dayOfWeek = currentDate.getDay();
        start = new Date(currentDate);
        start.setDate(currentDate.getDate() - dayOfWeek);
        start.setHours(0, 0, 0, 0);
        end = new Date(start);
        end.setDate(start.getDate() + 7);
      } else {
        start = new Date(currentDate);
        start.setHours(0, 0, 0, 0);
        end = new Date(currentDate);
        end.setDate(currentDate.getDate() + 1);
        end.setHours(0, 0, 0, 0);
      }

      const params = new URLSearchParams({
        start: start.toISOString(),
        end: end.toISOString(),
      });
      if (selectedCategory !== "all") params.append("category", selectedCategory);
      if (selectedResource !== "all") params.append("resourceId", selectedResource);
      if (selectedStatus !== "all") params.append("status", selectedStatus);

      const res = await fetch(`/api/manager/calendar?${params.toString()}`);
      const json = await res.json();
      if (json.success && json.data) {
        setEvents(json.data);
      }
    } catch (err) {
      console.error("Failed to load calendar events:", err);
    } finally {
      setIsLoading(false);
    }
  }, [currentDate, view, selectedCategory, selectedResource, selectedStatus]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  // Navigation handlers
  const handlePrev = () => {
    const next = new Date(currentDate);
    if (view === "month") next.setMonth(next.getMonth() - 1);
    else if (view === "week") next.setDate(next.getDate() - 7);
    else next.setDate(next.getDate() - 1);
    setCurrentDate(next);
  };

  const handleNext = () => {
    const next = new Date(currentDate);
    if (view === "month") next.setMonth(next.getMonth() + 1);
    else if (view === "week") next.setDate(next.getDate() + 7);
    else next.setDate(next.getDate() + 1);
    setCurrentDate(next);
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Status badge color mapping for calendar pill strips
  const getEventPillStyle = (status: string) => {
    switch (status) {
      case "approved":
        return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20";
      case "issued":
        return "bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 border-indigo-500/25 hover:bg-indigo-500/20";
      case "pending":
        return "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 hover:bg-amber-500/20";
      case "returned":
        return "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-500/25 hover:bg-blue-500/20";
      case "rejected":
        return "bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25 hover:bg-rose-500/20";
      case "cancelled":
        return "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/25 hover:bg-zinc-500/20";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  // Month grid calculation
  const monthDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const startDayOfWeek = firstDay.getDay();

    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const days = [];

    // Previous month padding
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: new Date(year, month - 1, daysInPrevMonth - i),
        isCurrentMonth: false,
      });
    }

    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: new Date(year, month, i),
        isCurrentMonth: true,
      });
    }

    // Next month padding to fill grid
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      days.push({
        date: new Date(year, month + 1, i),
        isCurrentMonth: false,
      });
    }

    return days;
  }, [currentDate]);

  // Week days calculation
  const weekDays = useMemo(() => {
    const start = new Date(currentDate);
    start.setDate(currentDate.getDate() - currentDate.getDay());
    start.setHours(0, 0, 0, 0);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [currentDate]);

  const getEventsForDay = (targetDate: Date) => {
    const dayStart = new Date(targetDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(targetDate);
    dayEnd.setHours(23, 59, 59, 999);

    return events.filter((ev) => {
      const evStart = new Date(ev.startAt);
      const evEnd = new Date(ev.endAt);
      return evStart <= dayEnd && evEnd >= dayStart;
    });
  };

  const isToday = (d: Date) => {
    const today = new Date();
    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  };

  const monthYearTitle = currentDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });

  return (
    <div className="space-y-6">
      {/* Top Header & View Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Campus Booking Calendar
            </h1>
            <Badge variant="outline" className="text-xs bg-primary/10 text-primary border-primary/20">
              <CalendarIcon className="h-3 w-3 mr-1" />
              Live Schedule
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Explore scheduled commitments, equipment issuances, and room bookings across all campus facilities.
          </p>
        </div>

        {/* View Switcher & Date Navigation */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 rounded-xl border border-border/80 p-1 bg-muted/40">
            <Button
              variant={view === "month" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("month")}
              className="h-7 px-3 text-xs font-semibold rounded-lg"
            >
              Month
            </Button>
            <Button
              variant={view === "week" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("week")}
              className="h-7 px-3 text-xs font-semibold rounded-lg"
            >
              Week
            </Button>
            <Button
              variant={view === "day" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setView("day")}
              className="h-7 px-3 text-xs font-semibold rounded-lg"
            >
              Day
            </Button>
          </div>

          <div className="flex items-center gap-1">
            <Button variant="outline" size="sm" onClick={handlePrev} className="h-8 w-8 p-0 rounded-lg">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={handleToday} className="h-8 px-3 text-xs font-semibold rounded-lg">
              Today
            </Button>
            <Button variant="outline" size="sm" onClick={handleNext} className="h-8 w-8 p-0 rounded-lg">
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <Card className="border border-border/80 bg-card shadow-xs">
        <CardContent className="p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-muted-foreground mr-1">
              <Filter className="h-3.5 w-3.5 text-primary" />
              <span>Filters:</span>
            </div>

            {/* Category Filter */}
            <div className="flex items-center gap-1.5">
              <label className="text-xs text-muted-foreground font-medium">Category:</label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setSelectedResource("all");
                }}
                className="h-8 rounded-lg border border-border/80 bg-background/50 px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-medium"
              >
                <option value="all">All Categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            {/* Resource Filter */}
            <div className="flex items-center gap-1.5">
              <label className="text-xs text-muted-foreground font-medium">Resource:</label>
              <select
                value={selectedResource}
                onChange={(e) => setSelectedResource(e.target.value)}
                className="h-8 max-w-[200px] truncate rounded-lg border border-border/80 bg-background/50 px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-medium"
              >
                <option value="all">All Resources</option>
                {(resources || [])
                  .filter((r) => selectedCategory === "all" || r.category === selectedCategory)
                  .map((r) => (
                    <option key={r._id} value={r._id}>
                      {r.name}
                    </option>
                  ))}
              </select>
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <label className="text-xs text-muted-foreground font-medium">Status:</label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="h-8 rounded-lg border border-border/80 bg-background/50 px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring font-medium"
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="issued">Issued</option>
                <option value="returned">Returned</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {/* Current Range Label */}
            <div className="ml-auto text-xs font-bold text-foreground font-mono bg-muted/40 px-2.5 py-1 rounded-md border border-border/60">
              {view === "month" && monthYearTitle}
              {view === "week" && `Week of ${formatIST(weekDays[0], { month: "short", day: "numeric" })}`}
              {view === "day" && formatIST(currentDate, { weekday: "short", month: "short", day: "numeric" })}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Calendar View Area */}
      {view === "month" && (
        <Card className="border border-border/80 bg-card shadow-xs overflow-hidden">
          <div className="grid grid-cols-7 border-b border-border/70 bg-muted/30 text-center text-xs font-bold text-muted-foreground py-2.5">
            <div>Sun</div>
            <div>Mon</div>
            <div>Tue</div>
            <div>Wed</div>
            <div>Thu</div>
            <div>Fri</div>
            <div>Sat</div>
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-border/60">
            {monthDays.map((d, idx) => {
              const dayEvents = getEventsForDay(d.date);
              const isTodayDate = isToday(d.date);

              return (
                <div
                  key={idx}
                  className={`min-h-[110px] p-2 transition-colors ${
                    !d.isCurrentMonth
                      ? "bg-muted/15 text-muted-foreground/50"
                      : "bg-card hover:bg-muted/15"
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-mono ${
                        isTodayDate
                          ? "bg-primary font-bold text-primary-foreground shadow-xs"
                          : d.isCurrentMonth
                          ? "font-semibold text-foreground"
                          : "text-muted-foreground/50"
                      }`}
                    >
                      {d.date.getDate()}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="text-[10px] text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.2 rounded font-semibold">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <button
                        key={ev.id}
                        onClick={() => setActiveEvent(ev)}
                        className={`w-full text-left truncate rounded-md px-2 py-0.5 text-[10px] font-semibold border transition-all cursor-pointer ${getEventPillStyle(
                          ev.status
                        )}`}
                        title={`${ev.title} (${ev.status})`}
                      >
                        {ev.resourceName} ({ev.quantity})
                      </button>
                    ))}
                    {dayEvents.length > 3 && (
                      <button
                        onClick={() => {
                          setCurrentDate(d.date);
                          setView("day");
                        }}
                        className="text-[10px] text-primary hover:underline font-bold block pl-1 cursor-pointer"
                      >
                        +{dayEvents.length - 3} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Week View */}
      {view === "week" && (
        <Card className="border border-border/80 bg-card shadow-xs overflow-hidden">
          <div className="grid grid-cols-7 divide-x divide-border/60">
            {weekDays.map((d, idx) => {
              const dayEvents = getEventsForDay(d);
              const isTodayDate = isToday(d);

              return (
                <div key={idx} className="min-h-[440px] flex flex-col bg-card">
                  <div
                    className={`p-2.5 text-center border-b border-border/70 ${
                      isTodayDate ? "bg-primary/10 text-primary font-bold" : "bg-muted/20"
                    }`}
                  >
                    <p className="text-[11px] uppercase font-bold text-muted-foreground">
                      {d.toLocaleDateString("en-IN", { weekday: "short" })}
                    </p>
                    <p className="text-base font-bold font-mono mt-0.5">{d.getDate()}</p>
                  </div>
                  <div className="p-2 space-y-2 flex-1 overflow-y-auto max-h-[500px]">
                    {dayEvents.length === 0 ? (
                      <p className="text-center text-[11px] text-muted-foreground/50 py-8">
                        No bookings
                      </p>
                    ) : (
                      dayEvents.map((ev) => (
                        <div
                          key={ev.id}
                          onClick={() => setActiveEvent(ev)}
                          className={`cursor-pointer rounded-xl border p-2.5 text-xs transition-all hover:shadow-xs ${getEventPillStyle(
                            ev.status
                          )}`}
                        >
                          <div className="font-bold truncate">{ev.resourceName}</div>
                          <div className="text-[11px] opacity-90 truncate mt-0.5">
                            {ev.studentName} ({ev.quantity} unit)
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px] opacity-80 font-mono">
                            <span>
                              {formatIST(ev.startAt, { hour: "2-digit", minute: "2-digit" })}
                            </span>
                            <span className="uppercase font-bold">{ev.status}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Day View */}
      {view === "day" && (
        <Card className="border border-border/80 bg-card shadow-xs">
          <CardHeader className="border-b border-border/60 pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-bold">
                  Schedule for {formatIST(currentDate, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">All confirmed, issued, and pending bookings scheduled on this date.</p>
              </div>
              <Badge variant="outline" className="font-mono text-xs font-semibold">
                {getEventsForDay(currentDate).length} Reservation(s)
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {getEventsForDay(currentDate).length === 0 ? (
              <div className="flex h-56 flex-col items-center justify-center text-center text-muted-foreground">
                <CalendarIcon className="h-8 w-8 stroke-1 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">No bookings scheduled for this date</p>
                <p className="text-xs text-muted-foreground mt-0.5">Use the date navigation controls to inspect adjacent days.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {getEventsForDay(currentDate).map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setActiveEvent(ev)}
                    className="flex flex-col sm:flex-row sm:items-center justify-between py-3.5 px-3 hover:bg-muted/20 rounded-xl cursor-pointer transition-colors text-xs gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <StatusBadge status={ev.status} />
                      <div>
                        <div className="font-bold text-foreground text-sm flex items-center gap-2">
                          <span>{ev.resourceName}</span>
                          <span className="text-xs text-muted-foreground font-normal">
                            ({ev.quantity} unit{ev.quantity > 1 ? "s" : ""})
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-muted-foreground text-[11px]">
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3 text-primary" />
                            {ev.studentName} ({ev.department})
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-primary" />
                            {ev.location}
                          </span>
                          <span className="font-mono text-primary font-bold">
                            Ref: {ev.bookingCode}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:text-right text-muted-foreground text-[11px]">
                      <div className="flex items-center gap-1.5 font-mono font-medium">
                        <Clock className="h-3.5 w-3.5 text-primary" />
                        <span>{formatIST(ev.startAt, { hour: "2-digit", minute: "2-digit" })}</span>
                        <span>–</span>
                        <span>{formatIST(ev.endAt, { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <Button variant="ghost" size="sm" className="h-7 text-xs font-semibold">
                        Details
                        <ArrowRight className="h-3 w-3 ml-1" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Event Details Dialog Modal */}
      {activeEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in-20">
          <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-2xl text-foreground animate-in zoom-in-95 space-y-4">
            <div className="flex items-start justify-between border-b border-border/70 pb-4">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <StatusBadge status={activeEvent.status} />
                  <span className="text-xs font-mono font-bold text-primary">
                    Ref: {activeEvent.bookingCode}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-foreground">{activeEvent.resourceName}</h3>
                <div className="flex items-center gap-2 mt-1">
                  <CategoryBadge category={activeEvent.category} />
                  <span className="text-xs text-muted-foreground">&bull; {activeEvent.location}</span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setActiveEvent(null)}
                className="h-7 w-7 p-0 rounded-lg text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-border/70 bg-muted/20 p-3.5">
                <div>
                  <span className="text-muted-foreground text-[11px] font-medium">Scheduled Start (IST)</span>
                  <p className="font-bold text-foreground font-mono mt-0.5">
                    {formatIST(activeEvent.startAt)}
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground text-[11px] font-medium">Scheduled End (IST)</span>
                  <p className="font-bold text-foreground font-mono mt-0.5">
                    {formatIST(activeEvent.endAt)}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-card p-3.5 space-y-2">
                <span className="font-bold text-foreground block text-xs">Student Credentials:</span>
                <div className="space-y-1.5 text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Student Name:</span>
                    <strong className="text-foreground">{activeEvent.studentName} ({activeEvent.studentId})</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Email:</span>
                    <strong className="text-foreground">{activeEvent.studentEmail}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Department:</span>
                    <strong className="text-foreground">{activeEvent.department}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Units Reserved:</span>
                    <strong className="text-foreground font-mono">{activeEvent.quantity} unit(s)</strong>
                  </div>
                  <div className="pt-1 border-t border-border/60">
                    <span className="text-muted-foreground block text-[11px]">Research Purpose:</span>
                    <p className="text-foreground mt-0.5 italic">{activeEvent.purpose}</p>
                  </div>
                </div>
              </div>

              {activeEvent.managerNotes && (
                <div className="rounded-xl border border-border/70 bg-muted/20 p-3">
                  <span className="font-bold text-foreground text-[11px]">Manager Notes:</span>
                  <p className="text-muted-foreground mt-0.5 leading-relaxed">{activeEvent.managerNotes}</p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-border/70 pt-4">
              <Button variant="outline" size="sm" onClick={() => setActiveEvent(null)} className="h-8 text-xs font-semibold">
                Close
              </Button>
              <Button size="sm" asChild className="h-8 text-xs gap-1.5 font-semibold shadow-xs">
                <Link href={`/manager/bookings?search=${activeEvent.bookingCode}`}>
                  Manage in Queue
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
