"use client";

import React from "react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PieChart as PieChartIcon } from "lucide-react";

interface InventorySlice {
  name: string;
  value: number;
  color: string;
}

interface InventoryDistributionChartProps {
  data: InventorySlice[];
  totalUnits: number;
}

export function InventoryDistributionChart({ data, totalUnits }: InventoryDistributionChartProps) {
  const hasValues = data.some((item) => item.value > 0);

  return (
    <Card className="shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold tracking-tight flex items-center gap-2">
          <PieChartIcon className="h-4 w-4 text-primary" />
          <span>Inventory Distribution</span>
        </CardTitle>
        <CardDescription className="text-xs">
          Real-time physical asset allocation across campus inventory ({totalUnits} total units)
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {!hasValues ? (
          <div className="flex h-64 flex-col items-center justify-center text-center text-muted-foreground">
            <PieChartIcon className="h-8 w-8 stroke-1 text-muted-foreground/50 mb-2" />
            <p className="text-sm font-medium">No inventory units currently cataloged</p>
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="46%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {data.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} stroke="transparent" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val: any, name: any) => [
                    `${val} unit(s) (${totalUnits > 0 ? Math.round((Number(val) / totalUnits) * 100) : 0}%)`,
                    String(name),
                  ]}
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    borderColor: "hsl(var(--border))",
                    borderRadius: "8px",
                    fontSize: "12px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                  }}
                />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
