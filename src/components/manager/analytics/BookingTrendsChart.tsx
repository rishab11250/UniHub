"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TrendingUp, BarChart3, LineChart as LineChartIcon } from "lucide-react";

interface DailyTrendItem {
  date: string;
  total: number;
  approved: number;
  rejected: number;
  cancelled: number;
  pending: number;
}

interface MonthlyTrendItem {
  month: string;
  bookings: number;
  approved: number;
}

interface BookingTrendsChartProps {
  dailyData: DailyTrendItem[];
  monthlyData: MonthlyTrendItem[];
}

export function BookingTrendsChart({ dailyData, monthlyData }: BookingTrendsChartProps) {
  const [viewMode, setViewMode] = useState<"daily" | "monthly">("daily");

  const hasData =
    viewMode === "daily"
      ? dailyData.some((d) => d.total > 0)
      : monthlyData.some((d) => d.bookings > 0);

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            <span>Booking Trends</span>
          </CardTitle>
          <CardDescription className="text-xs">
            {viewMode === "daily"
              ? "Daily reservation requests and confirmation trends"
              : "Month-over-month volume and confirmed reservations"}
          </CardDescription>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/30">
          <Button
            variant={viewMode === "daily" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("daily")}
            className="h-7 px-2.5 text-xs font-medium"
          >
            <LineChartIcon className="h-3.5 w-3.5 mr-1" />
            Daily
          </Button>
          <Button
            variant={viewMode === "monthly" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setViewMode("monthly")}
            className="h-7 px-2.5 text-xs font-medium"
          >
            <BarChart3 className="h-3.5 w-3.5 mr-1" />
            Monthly
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {!hasData ? (
          <div className="flex h-64 flex-col items-center justify-center text-center text-muted-foreground">
            <TrendingUp className="h-8 w-8 stroke-1 text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium">No booking trend activity in this period</p>
            <p className="text-xs text-muted-foreground/80 mt-1">
              New reservations will plot automatically across timeline checkpoints.
            </p>
          </div>
        ) : viewMode === "daily" ? (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorApproved" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                  tickFormatter={(val) => {
                    const parts = val.split("-");
                    return parts.length === 3 ? `${parts[1]}/${parts[2]}` : val;
                  }}
                />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Area
                  type="monotone"
                  dataKey="total"
                  name="Total Requests"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorTotal)"
                />
                <Area
                  type="monotone"
                  dataKey="approved"
                  name="Approved & Active"
                  stroke="#10b981"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#colorApproved)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }} />
                <Bar dataKey="bookings" name="Total Inflow" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="approved" name="Confirmed" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
