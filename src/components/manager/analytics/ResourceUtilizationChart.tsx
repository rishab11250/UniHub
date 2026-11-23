"use client";

import React, { useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Gauge, Sparkles, Layers, AlertCircle } from "lucide-react";

interface ResourceStatItem {
  _id: string;
  name: string;
  category: string;
  totalQuantity: number;
  availableQuantity: number;
  bookingCount: number;
  confirmedHours: number;
  utilizationPercent: number;
}

interface CategoryStatItem {
  category: string;
  resourceCount: number;
  totalQuantity: number;
  utilizationPercent: number;
}

interface UnifiedUtilizationData {
  name: string;
  fullName: string;
  value: number;
  bookings?: number;
  hours?: number;
  resources?: number;
  units?: number;
  available?: number;
}

interface ResourceUtilizationChartProps {
  mostBooked: ResourceStatItem[];
  byCategory: CategoryStatItem[];
  underutilized: ResourceStatItem[];
}

export function ResourceUtilizationChart({
  mostBooked,
  byCategory,
  underutilized,
}: ResourceUtilizationChartProps) {
  const [tab, setTab] = useState<"mostBooked" | "byCategory" | "underutilized">("mostBooked");

  const currentData: UnifiedUtilizationData[] =
    tab === "mostBooked"
      ? mostBooked.map((r) => ({
          name: r.name.length > 20 ? r.name.substring(0, 18) + "…" : r.name,
          fullName: r.name,
          value: r.utilizationPercent,
          bookings: r.bookingCount,
          hours: r.confirmedHours,
        }))
      : tab === "byCategory"
      ? byCategory.map((c) => ({
          name: c.category,
          fullName: c.category,
          value: c.utilizationPercent,
          resources: c.resourceCount,
          units: c.totalQuantity,
        }))
      : underutilized.map((r) => ({
          name: r.name.length > 20 ? r.name.substring(0, 18) + "…" : r.name,
          fullName: r.name,
          value: r.utilizationPercent,
          bookings: r.bookingCount,
          available: r.availableQuantity,
        }));

  const hasData = currentData.length > 0;

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-col gap-2 pb-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            <span>Resource & Category Utilization</span>
          </CardTitle>
          <CardDescription className="text-xs">
            {tab === "mostBooked"
              ? "Highest demand campus assets and reservation frequency"
              : tab === "byCategory"
              ? "Capacity utilization percentage partitioned across departments"
              : "Dormant equipment with low checkout hours for reallocation"}
          </CardDescription>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/30">
          <Button
            variant={tab === "mostBooked" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setTab("mostBooked")}
            className="h-7 px-2 text-xs font-medium"
          >
            <Sparkles className="h-3 w-3 mr-1 text-primary" />
            Top Booked
          </Button>
          <Button
            variant={tab === "byCategory" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setTab("byCategory")}
            className="h-7 px-2 text-xs font-medium"
          >
            <Layers className="h-3 w-3 mr-1 text-primary" />
            By Category
          </Button>
          <Button
            variant={tab === "underutilized" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setTab("underutilized")}
            className="h-7 px-2 text-xs font-medium"
          >
            <AlertCircle className="h-3 w-3 mr-1 text-amber-500" />
            Low Demand
          </Button>
        </div>
      </CardHeader>
      <CardContent className="pt-4">
        {!hasData ? (
          <div className="flex h-64 flex-col items-center justify-center text-center text-muted-foreground">
            <Gauge className="h-8 w-8 stroke-1 text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium">No resource utilization records found</p>
            <p className="text-xs text-muted-foreground/80 mt-1">
              Confirmed bookings will compute utilization metrics automatically.
            </p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={currentData}
                layout="vertical"
                margin={{ top: 5, right: 30, left: 10, bottom: 5 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#88888820" />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  unit="%"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  tickLine={false}
                  axisLine={false}
                  width={110}
                  fontSize={11}
                />
                <Tooltip
                  formatter={(val: any) => [`${val}%`, "Utilization"]}
                  labelFormatter={(name, payload) => {
                    const row = payload?.[0]?.payload;
                    return row ? row.fullName : String(name);
                  }}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {currentData.map((entry, index) => {
                    let fill = "#3b82f6";
                    if (tab === "underutilized") {
                      fill = entry.value < 10 ? "#94a3b8" : "#f59e0b";
                    } else if (tab === "mostBooked") {
                      fill = entry.value > 50 ? "#10b981" : "#3b82f6";
                    } else {
                      const colors = ["#3b82f6", "#8b5cf6", "#ec4899", "#10b981", "#f59e0b", "#06b6d4"];
                      fill = colors[index % colors.length];
                    }
                    return <Cell key={`cell-${index}`} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
