"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Inbox,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowRight,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NotificationItem {
  id: string;
  type: "pending" | "overdue" | "approved" | "returned" | "info";
  title: string;
  description: string;
  time: string;
  href: string;
}

interface ManagerNotificationsMenuProps {
  pendingCount?: number;
  overdueCount?: number;
  recentActivity?: Array<{
    _id: string;
    action: string;
    description: string;
    createdAt: string;
    bookingCode?: string;
  }>;
}

export function ManagerNotificationsMenu({
  pendingCount: propPending,
  overdueCount: propOverdue,
  recentActivity: propActivity,
}: ManagerNotificationsMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [counts, setCounts] = useState({
    pending: propPending ?? 0,
    overdue: propOverdue ?? 0,
    activity: propActivity ?? [],
  });

  // Keep in sync with props or fetch if standalone
  React.useEffect(() => {
    if (propPending !== undefined || propOverdue !== undefined) {
      setCounts({
        pending: propPending ?? 0,
        overdue: propOverdue ?? 0,
        activity: propActivity ?? [],
      });
      return;
    }

    let isMounted = true;
    async function loadStats() {
      try {
        const res = await fetch("/api/manager/dashboard");
        const json = await res.json();
        if (isMounted && json?.data?.summary) {
          setCounts({
            pending: json.data.summary.pendingRequests || 0,
            overdue: json.data.summary.overdueCount || 0,
            activity: json.data.recentActivity || [],
          });
        }
      } catch {
        // Ignored
      }
    }
    loadStats();
    return () => {
      isMounted = false;
    };
  }, [propPending, propOverdue, propActivity]);

  const pendingCount = counts.pending;
  const overdueCount = counts.overdue;
  const recentActivity = counts.activity;

  const notifications: NotificationItem[] = [];

  if (pendingCount > 0) {
    notifications.push({
      id: "pending-queue",
      type: "pending",
      title: `${pendingCount} Pending Booking Request${pendingCount > 1 ? "s" : ""}`,
      description: "Students are awaiting equipment/facility booking approvals.",
      time: "Action Required",
      href: "/manager/bookings?status=pending",
    });
  }

  if (overdueCount > 0) {
    notifications.push({
      id: "overdue-alert",
      type: "overdue",
      title: `${overdueCount} Overdue Checkout${overdueCount > 1 ? "s" : ""}`,
      description: "Equipment has exceeded scheduled return window and remains unreturned.",
      time: "Critical Alert",
      href: "/manager/bookings?status=issued",
    });
  }

  for (const act of recentActivity.slice(0, 5)) {
    let type: NotificationItem["type"] = "info";
    if (act.action === "approved") type = "approved";
    else if (act.action === "returned") type = "returned";
    else if (act.action === "submitted") type = "pending";

    notifications.push({
      id: act._id,
      type,
      title: `Booking ${act.bookingCode ? `[${act.bookingCode}] ` : ""}${act.action.toUpperCase()}`,
      description: act.description,
      time: new Date(act.createdAt).toLocaleDateString("en-IN", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      }),
      href: "/manager/bookings",
    });
  }

  const badgeCount = pendingCount + overdueCount;

  return (
    <div className="relative inline-block text-left">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsOpen(!isOpen)}
        className="relative h-8 w-8 rounded-full p-0"
        aria-label="Manager Notifications"
      >
        <Bell className="h-4 w-4 text-foreground" />
        {badgeCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {badgeCount > 9 ? "9+" : badgeCount}
          </span>
        )}
      </Button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-xl border border-border bg-card p-4 shadow-xl text-foreground animate-in fade-in-50 zoom-in-95">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-primary" />
                <h4 className="text-sm font-semibold">Operational Alerts</h4>
                {badgeCount > 0 && (
                  <Badge variant="secondary" className="text-[10px] font-mono">
                    {badgeCount} action items
                  </Badge>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsOpen(false)}
                className="h-6 w-6 p-0"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </Button>
            </div>

            <div className="mt-3 max-h-80 overflow-y-auto space-y-2 pr-1">
              {notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500 mb-2 stroke-1" />
                  <p className="font-medium text-foreground">All Clear</p>
                  <p className="mt-0.5">No pending approvals or overdue checkouts.</p>
                </div>
              ) : (
                notifications.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className="block rounded-lg border border-border/60 bg-muted/20 p-2.5 transition-colors hover:bg-muted/50 text-xs"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <div className="flex items-center gap-1.5 font-semibold text-foreground">
                        {item.type === "pending" && <Inbox className="h-3.5 w-3.5 text-amber-500 shrink-0" />}
                        {item.type === "overdue" && <AlertTriangle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                        {item.type === "approved" && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />}
                        {item.type === "returned" && <Clock className="h-3.5 w-3.5 text-blue-500 shrink-0" />}
                        {item.type === "info" && <Clock className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                        <span className="truncate">{item.title}</span>
                      </div>
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">{item.time}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  </Link>
                ))
              )}
            </div>

            <div className="mt-3 border-t border-border/60 pt-2 flex items-center justify-between text-xs text-muted-foreground">
              <span className="text-[11px]">In-app notification system</span>
              <Link
                href="/manager/bookings"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center text-primary hover:underline font-medium text-[11px]"
              >
                Go to Queue
                <ArrowRight className="h-3 w-3 ml-1" />
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
