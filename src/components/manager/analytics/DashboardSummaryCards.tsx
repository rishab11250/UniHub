"use client";

import React from "react";
import {
  Boxes,
  CheckCircle2,
  CalendarCheck2,
  Clock,
  Inbox,
  AlertTriangle,
  Wrench,
  HelpCircle,
  Package,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface DashboardSummaryCardsProps {
  summary: {
    totalResources: number;
    totalUnitsOwned: number;
    availableUnits: number;
    reservedUnits: number;
    checkedOutUnits: number;
    pendingRequests: number;
    approvedBookings: number;
    overdueCount: number;
    overdueUnits: number;
    damagedUnits: number;
    missingUnits: number;
  };
}

export function DashboardSummaryCards({ summary }: DashboardSummaryCardsProps) {
  const cards = [
    {
      title: "Fleet Inventory",
      value: summary.totalUnitsOwned,
      subtitle: `${summary.totalResources} registered catalog assets`,
      icon: Boxes,
      color: "text-blue-600 dark:text-blue-400",
      bg: "bg-blue-500/10 border-blue-500/20",
      highlight: false,
    },
    {
      title: "Available Now",
      value: summary.availableUnits,
      subtitle: "Ready for immediate booking",
      icon: CheckCircle2,
      color: "text-emerald-600 dark:text-emerald-400",
      bg: "bg-emerald-500/10 border-emerald-500/20",
      highlight: false,
    },
    {
      title: "Active Reservations",
      value: summary.reservedUnits,
      subtitle: "Confirmed upcoming slots",
      icon: CalendarCheck2,
      color: "text-indigo-600 dark:text-indigo-400",
      bg: "bg-indigo-500/10 border-indigo-500/20",
      highlight: false,
    },
    {
      title: "Checked Out Gear",
      value: summary.checkedOutUnits,
      subtitle: "Actively in student custody",
      icon: Clock,
      color: "text-purple-600 dark:text-purple-400",
      bg: "bg-purple-500/10 border-purple-500/20",
      highlight: false,
    },
    {
      title: "Pending Queue",
      value: summary.pendingRequests,
      subtitle: "Requires approval review",
      icon: Inbox,
      color: summary.pendingRequests > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
      bg: summary.pendingRequests > 0 ? "bg-amber-500/15 border-amber-500/30" : "bg-muted/40 border-border/60",
      highlight: summary.pendingRequests > 0,
    },
    {
      title: "Overdue Alerts",
      value: summary.overdueCount,
      subtitle: `${summary.overdueUnits || 0} unit(s) unreturned`,
      icon: AlertTriangle,
      color: summary.overdueCount > 0 ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400",
      bg: summary.overdueCount > 0 ? "bg-rose-500/15 border-rose-500/30 animate-pulse" : "bg-emerald-500/10 border-emerald-500/20",
      highlight: summary.overdueCount > 0,
    },
    {
      title: "Damaged In Repair",
      value: summary.damagedUnits,
      subtitle: "Sequestered from fleet pool",
      icon: Wrench,
      color: summary.damagedUnits > 0 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground",
      bg: summary.damagedUnits > 0 ? "bg-amber-500/10 border-amber-500/20" : "bg-muted/40 border-border/60",
      highlight: false,
    },
    {
      title: "Missing / Lost",
      value: summary.missingUnits,
      subtitle: "Deducted from available stock",
      icon: HelpCircle,
      color: summary.missingUnits > 0 ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
      bg: summary.missingUnits > 0 ? "bg-rose-500/10 border-rose-500/20" : "bg-muted/40 border-border/60",
      highlight: summary.missingUnits > 0,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <Card
            key={idx}
            className={cn(
              "border border-border/80 bg-card p-4 transition-all duration-150 hover:shadow-xs hover:border-border",
              card.highlight && "border-amber-500/40 bg-amber-500/[0.02]"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-muted-foreground truncate">
                {card.title}
              </span>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${card.bg}`}>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-black tracking-tight text-foreground font-mono">
                {card.value}
              </span>
            </div>

            <p className="mt-1 text-[11px] text-muted-foreground truncate">
              {card.subtitle}
            </p>
          </Card>
        );
      })}
    </div>
  );
}
