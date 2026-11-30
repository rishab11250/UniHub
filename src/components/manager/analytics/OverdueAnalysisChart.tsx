"use client";

import React from "react";
import Link from "next/link";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, Clock, ArrowRight, ShieldAlert } from "lucide-react";

interface OverdueDistributionItem {
  range: string;
  count: number;
}

interface OverdueBookingItem {
  _id: string;
  bookingCode: string;
  studentName: string;
  studentEmail: string;
  resourceName: string;
  category: string;
  quantity: number;
  endAt: string;
  daysOverdue: number;
}

interface OverdueAnalysisChartProps {
  distribution: OverdueDistributionItem[];
  overdueBookings: OverdueBookingItem[];
  totalOverdueUnits: number;
}

export function OverdueAnalysisChart({
  distribution,
  overdueBookings,
  totalOverdueUnits,
}: OverdueAnalysisChartProps) {
  const hasOverdue = overdueBookings.length > 0;

  return (
    <Card className="shadow-sm border-amber-500/20">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <span>Overdue Returns Analysis</span>
            {hasOverdue && (
              <Badge variant="destructive" className="ml-1 text-[10px] font-mono whitespace-nowrap shrink-0">
                {overdueBookings.length} Overdue ({totalOverdueUnits} Units)
              </Badge>
            )}
          </CardTitle>
          <CardDescription className="text-xs">
            Unreturned checkouts holding inventory past scheduled expiration
          </CardDescription>
        </div>
        {hasOverdue && (
          <Button variant="outline" size="sm" asChild className="h-7 text-xs">
            <Link href="/manager/bookings">
              Process Returns
              <ArrowRight className="h-3 w-3 ml-1" />
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="pt-4">
        {!hasOverdue ? (
          <div className="flex h-56 flex-col items-center justify-center text-center text-muted-foreground">
            <Clock className="h-8 w-8 stroke-1 text-emerald-500 mb-2" />
            <p className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
              No Overdue Equipment Detected
            </p>
            <p className="text-xs text-muted-foreground/80 mt-1 max-w-sm">
              All checked-out resources are either active within their scheduled return windows or safely returned.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Days Overdue Distribution Bar Chart */}
            <div className="lg:col-span-5 h-52">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Aging Breakdown
              </p>
              <ResponsiveContainer width="100%" height="85%">
                <BarChart data={distribution} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#88888820" />
                  <XAxis dataKey="range" tickLine={false} axisLine={false} fontSize={11} />
                  <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
                  <Tooltip
                    formatter={(val: any) => [`${val} reservation(s)`, "Count"]}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      borderColor: "hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px",
                      boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    }}
                  />
                  <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Overdue Items List */}
            <div className="lg:col-span-7 flex flex-col justify-between">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Critical Checkouts Requiring Action
              </p>
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {overdueBookings.slice(0, 4).map((b) => (
                  <div
                    key={b._id}
                    className="flex items-center justify-between rounded-lg border border-border/80 bg-muted/20 p-2.5 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground truncate">{b.resourceName}</span>
                        <Badge variant="outline" className="text-[10px] py-0 px-1.5 font-mono whitespace-nowrap shrink-0">
                          {b.quantity} unit(s)
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-[11px] truncate mt-0.5">
                        {b.studentName} ({b.studentEmail}) • Ref: {b.bookingCode}
                      </p>
                    </div>
                    <Badge variant="destructive" className="shrink-0 text-[10px]">
                      {b.daysOverdue} day{b.daysOverdue === 1 ? "" : "s"} overdue
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
