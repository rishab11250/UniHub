"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Boxes,
  CalendarDays,
  ClipboardList,
  FileSpreadsheet,
  Calendar,
  Sparkles,
  RefreshCw,
  Clock,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DashboardSummaryCards } from "./DashboardSummaryCards";
import { BookingTrendsChart } from "./BookingTrendsChart";
import { ResourceUtilizationChart } from "./ResourceUtilizationChart";
import { InventoryDistributionChart } from "./InventoryDistributionChart";
import { OverdueAnalysisChart } from "./OverdueAnalysisChart";
import { ManagerNotificationsMenu } from "../ManagerNotificationsMenu";

interface ManagerAnalyticsDashboardProps {
  initialData: any;
}

export function ManagerAnalyticsDashboard({ initialData }: ManagerAnalyticsDashboardProps) {
  const [data, setData] = useState(initialData);
  const [range, setRange] = useState<string>("30d");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  async function fetchAnalytics(selectedRange: string) {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/manager/dashboard?range=${selectedRange}`);
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      }
    } catch (err) {
      console.error("Failed to refresh analytics:", err);
    } finally {
      setIsLoading(false);
    }
  }

  const handleRangeChange = (newRange: string) => {
    setRange(newRange);
    fetchAnalytics(newRange);
  };

  const summary = data?.summary || {
    totalResources: 0,
    totalUnitsOwned: 0,
    availableUnits: 0,
    reservedUnits: 0,
    checkedOutUnits: 0,
    pendingRequests: 0,
    approvedBookings: 0,
    overdueCount: 0,
    overdueUnits: 0,
    damagedUnits: 0,
    missingUnits: 0,
  };

  const charts = data?.charts || {
    bookingTrendsDaily: [],
    bookingTrendsMonthly: [],
    inventoryDistribution: [],
    mostBookedResources: [],
    categoryUtilization: [],
    underutilizedResources: [],
    overdueDistribution: [],
  };

  const overdueBookings = data?.overdueBookings || [];
  const recentActivity = data?.recentActivity || [];

  return (
    <div className="space-y-8">
      {/* Top action bar: Range switcher, quick navigation, notifications */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Manager Operations & Analytics
            </h1>
            <Badge variant="outline" className="text-xs bg-primary/5 text-primary border-primary/20">
              <Sparkles className="h-3 w-3 mr-1" />
              Live SaaS Hub
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Holistic campus inventory status, real-time reservations, utilization analytics, and return workflows.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Timeframe Range Selector */}
          <div className="flex items-center rounded-lg border border-border p-1 bg-muted/40">
            {["7d", "30d", "90d", "1y"].map((r) => (
              <Button
                key={r}
                variant={range === r ? "secondary" : "ghost"}
                size="sm"
                onClick={() => handleRangeChange(r)}
                disabled={isLoading}
                className="h-7 px-2.5 text-xs font-medium uppercase"
              >
                {r}
              </Button>
            ))}
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchAnalytics(range)}
            disabled={isLoading}
            className="h-8 px-2.5 text-xs gap-1.5"
            title="Refresh analytics data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          {/* In-app notification center */}
          <ManagerNotificationsMenu
            pendingCount={summary.pendingRequests}
            overdueCount={summary.overdueCount}
            recentActivity={recentActivity}
          />
        </div>
      </div>

      {/* Module Navigation Shortcuts */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Link
          href="/manager/bookings"
          className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <CalendarDays className="h-4 w-4 text-primary" />
            {summary.pendingRequests > 0 ? (
              <Badge variant="destructive" className="text-[10px] py-0 px-1.5 font-mono">
                {summary.pendingRequests} pending
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] py-0 px-1.5 text-emerald-600">
                Clear
              </Badge>
            )}
          </div>
          <div className="mt-2">
            <span className="text-xs font-semibold text-foreground group-hover:text-primary">
              Bookings Queue
            </span>
            <p className="text-[11px] text-muted-foreground line-clamp-1">Approve & issue</p>
          </div>
        </Link>

        <Link
          href="/manager/calendar"
          className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <Calendar className="h-4 w-4 text-indigo-500" />
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
              Interactive
            </Badge>
          </div>
          <div className="mt-2">
            <span className="text-xs font-semibold text-foreground group-hover:text-primary">
              Booking Calendar
            </span>
            <p className="text-[11px] text-muted-foreground line-clamp-1">Month, week, day views</p>
          </div>
        </Link>

        <Link
          href="/manager/reports"
          className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
              CSV Export
            </Badge>
          </div>
          <div className="mt-2">
            <span className="text-xs font-semibold text-foreground group-hover:text-primary">
              Utilization Reports
            </span>
            <p className="text-[11px] text-muted-foreground line-clamp-1">Resource & category breakdown</p>
          </div>
        </Link>

        <Link
          href="/manager/inventory"
          className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <ClipboardList className="h-4 w-4 text-purple-500" />
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
              Audit
            </Badge>
          </div>
          <div className="mt-2">
            <span className="text-xs font-semibold text-foreground group-hover:text-primary">
              Inventory & Returns
            </span>
            <p className="text-[11px] text-muted-foreground line-clamp-1">Hardware audit & maintenance</p>
          </div>
        </Link>

        <Link
          href="/manager/resources"
          className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3.5 shadow-2xs transition-all hover:border-primary/50 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <Boxes className="h-4 w-4 text-blue-500" />
            <Badge variant="secondary" className="text-[10px] py-0 px-1.5">
              Catalog
            </Badge>
          </div>
          <div className="mt-2">
            <span className="text-xs font-semibold text-foreground group-hover:text-primary">
              Resource Catalog
            </span>
            <p className="text-[11px] text-muted-foreground line-clamp-1">Add, edit, deactivate</p>
          </div>
        </Link>
      </div>

      {/* 8 Summary Metric Cards */}
      <DashboardSummaryCards summary={summary} />

      {/* Charts Grid: Row 1 - Booking Trends & Inventory Distribution */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <BookingTrendsChart
            dailyData={charts.bookingTrendsDaily}
            monthlyData={charts.bookingTrendsMonthly}
          />
        </div>
        <div className="lg:col-span-5">
          <InventoryDistributionChart
            data={charts.inventoryDistribution}
            totalUnits={summary.totalUnitsOwned}
          />
        </div>
      </div>

      {/* Charts Grid: Row 2 - Resource Utilization & Overdue Analysis */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <ResourceUtilizationChart
            mostBooked={charts.mostBookedResources}
            byCategory={charts.categoryUtilization}
            underutilized={charts.underutilizedResources}
          />
        </div>
        <div className="lg:col-span-5">
          <OverdueAnalysisChart
            distribution={charts.overdueDistribution}
            overdueBookings={overdueBookings}
            totalOverdueUnits={summary.overdueUnits}
          />
        </div>
      </div>

      {/* Row 3 - Recent Audit Activity Feed */}
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between pb-3">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              <span>Operational Activity Trail</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Immutable ledger of recent submissions, approvals, checkouts, and returns
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" asChild className="h-7 text-xs">
            <Link href="/manager/bookings">
              View All in Queue
              <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No recent activity recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-border/60">
              {recentActivity.slice(0, 8).map((act: any) => {
                let badgeVariant: "default" | "secondary" | "destructive" | "outline" = "outline";
                if (act.action === "approved") badgeVariant = "default";
                else if (act.action === "issued") badgeVariant = "secondary";
                else if (act.action === "rejected") badgeVariant = "destructive";

                return (
                  <div key={act._id} className="flex items-center justify-between py-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0 pr-3">
                      <Badge variant={badgeVariant} className="uppercase text-[10px] font-mono shrink-0">
                        {act.action}
                      </Badge>
                      <div className="truncate">
                        <span className="font-semibold text-foreground mr-1.5">{act.description}</span>
                        {act.studentName && (
                          <span className="text-muted-foreground font-normal">
                            ({act.studentName})
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-muted-foreground text-[11px]">
                      <span>
                        {new Date(act.createdAt).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Asia/Kolkata",
                        })}
                      </span>
                      {act.bookingCode && (
                        <Link
                          href={`/my-bookings/${act.bookingId}`}
                          className="font-mono text-primary hover:underline"
                        >
                          {act.bookingCode}
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
