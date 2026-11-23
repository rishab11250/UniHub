"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  Download,
  Filter,
  Search,
  Sparkles,
  Info,
  Calendar,
  Layers,
  Boxes,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CategoryBadge } from "@/components/shared/CategoryBadge";
import { formatIST } from "@/services/analytics.service";

interface ResourceReportItem {
  _id: string;
  name: string;
  category: string;
  totalQuantity: number;
  bookingCount: number;
  reservedHours: number;
  issuedHours: number;
  totalUsedHours: number;
  utilizationPercent: number;
  currentAvailability: number;
  checkedOutQuantity: number;
  damagedQuantity: number;
  missingQuantity: number;
  status: string;
}

interface CategoryReportItem {
  category: string;
  resourceCount: number;
  totalQuantity: number;
  bookingCount: number;
  totalUsedHours: number;
  utilizationPercent: number;
}

interface ReportsDashboardProps {
  initialResourceRows: ResourceReportItem[];
  initialCategoryRows: CategoryReportItem[];
  categories: string[];
}

export function ReportsDashboard({
  initialResourceRows,
  initialCategoryRows,
  categories,
}: ReportsDashboardProps) {
  const [tab, setTab] = useState<"resources" | "categories">("resources");
  const [range, setRange] = useState<string>("30d");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const [resourceRows, setResourceRows] = useState<ResourceReportItem[]>(initialResourceRows);
  const [categoryRows, setCategoryRows] = useState<CategoryReportItem[]>(initialCategoryRows);
  const [pagination, setPagination] = useState({
    total: initialResourceRows.length,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [exportLoading, setExportLoading] = useState<string | null>(null);

  // Fetch report data
  const loadReports = useCallback(async () => {
    setIsLoading(true);
    try {
      if (tab === "resources") {
        const params = new URLSearchParams({
          range,
          page: String(page),
          limit: "15",
        });
        if (categoryFilter !== "all") params.append("category", categoryFilter);
        if (search.trim()) params.append("search", search.trim());

        const res = await fetch(`/api/manager/reports/resources?${params.toString()}`);
        const json = await res.json();
        if (json.success) {
          setResourceRows(json.data);
          setPagination(json.pagination);
        }
      } else {
        const params = new URLSearchParams({ range });
        const res = await fetch(`/api/manager/reports/categories?${params.toString()}`);
        const json = await res.json();
        if (json.success) {
          setCategoryRows(json.data);
        }
      }
    } catch (err) {
      console.error("Failed to load reports:", err);
    } finally {
      setIsLoading(false);
    }
  }, [tab, range, categoryFilter, search, page]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    loadReports();
  };

  const handleExport = async (type: "resources" | "bookings" | "utilization" | "overdue") => {
    setExportLoading(type);
    try {
      const params = new URLSearchParams({ type, range });
      if (categoryFilter !== "all") params.append("category", categoryFilter);
      if (search.trim()) params.append("search", search.trim());

      window.location.href = `/api/manager/reports/export?${params.toString()}`;
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setTimeout(() => setExportLoading(null), 1000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Export Buttons */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/60 pb-5 min-w-0">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-3xl font-bold tracking-tight text-foreground break-words">
              Resource Utilization &amp; Reports
            </h1>
            <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 border-emerald-500/20 shrink-0">
              <FileSpreadsheet className="h-3 w-3 mr-1" />
              Intelligence
            </Badge>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Audit hardware utilization percentages, reservation demand, usage duration, and download CSV spreadsheets.
          </p>
        </div>

        {/* CSV Export Action Group */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("utilization")}
            disabled={exportLoading !== null}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <Download className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span>Export Utilization</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("resources")}
            disabled={exportLoading !== null}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <Download className="h-3.5 w-3.5 text-blue-500 shrink-0" />
            <span>Export Catalog</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("bookings")}
            disabled={exportLoading !== null}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <Download className="h-3.5 w-3.5 text-purple-500 shrink-0" />
            <span>Export Bookings</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleExport("overdue")}
            disabled={exportLoading !== null}
            className="h-8 text-xs gap-1.5 flex-1 sm:flex-initial"
          >
            <Download className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <span>Export Overdue</span>
          </Button>
        </div>
      </div>

      {/* Utilization Formula Explanation Banner */}
      <div className="rounded-xl border border-border/80 bg-muted/20 p-4 text-xs leading-relaxed text-muted-foreground min-w-0 max-w-full overflow-hidden">
        <div className="flex items-start gap-2.5">
          <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-foreground">Utilization Formulation &amp; Accounting Rules:</span>
            <p className="mt-1">
              Utilization is calculated strictly on confirmed commitments (approved reservations + issued/returned checkouts) over the selected timeframe:
            </p>
            <div className="mt-2 font-mono text-[10px] sm:text-[11px] bg-background/80 p-2.5 rounded-lg border border-border/60 text-foreground overflow-x-auto whitespace-nowrap custom-scrollbar">
              Utilization % = Min(100, [Σ (Confirmed Overlap Duration × Quantity) / (Total Owned Units × Window Hours)] × 100)
            </div>
            <p className="mt-1.5 text-[11px]">
              • Pending booking requests are <strong>excluded</strong> to prevent unconfirmed request inflation.
              <br />
              • Overlapping checkouts for distinct physical units are counted independently without double-counting capacity.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar: Tabs & Range Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Report Tab Switcher */}
        <div className="flex items-center gap-1 rounded-lg border border-border p-1 bg-muted/40 w-fit">
          <Button
            variant={tab === "resources" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setTab("resources");
              setPage(1);
            }}
            className="h-8 px-3 text-xs font-medium gap-1.5"
          >
            <Boxes className="h-3.5 w-3.5 text-primary" />
            Resource-wise Report
          </Button>
          <Button
            variant={tab === "categories" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => {
              setTab("categories");
              setPage(1);
            }}
            className="h-8 px-3 text-xs font-medium gap-1.5"
          >
            <Layers className="h-3.5 w-3.5 text-primary" />
            Category-wise Report
          </Button>
        </div>

        {/* Range Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Time Horizon:</span>
          <div className="flex items-center rounded-lg border border-border p-1 bg-muted/40">
            {["7d", "30d", "90d", "1y"].map((r) => (
              <Button
                key={r}
                variant={range === r ? "secondary" : "ghost"}
                size="sm"
                onClick={() => {
                  setRange(r);
                  setPage(1);
                }}
                disabled={isLoading}
                className="h-7 px-2.5 text-xs font-medium uppercase"
              >
                {r}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {/* Resource-Wise Report View */}
      {tab === "resources" && (
        <Card className="shadow-sm">
          <CardHeader className="border-b border-border/60 pb-3">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="text-base font-semibold">Campus Resource Utilization</CardTitle>
                <CardDescription className="text-xs">
                  Hardware usage duration, reservation frequency, and active availability
                </CardDescription>
              </div>

              {/* Search & Category Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <form onSubmit={handleSearchSubmit} className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search resource..."
                    className="h-8 w-44 rounded-md border border-input bg-background pl-8 pr-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  />
                </form>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-8 rounded-md border border-input bg-background px-2.5 text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="all">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {resourceRows.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No resource records matched the filter criteria.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border/80 bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Resource</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-center">Total Owned</th>
                      <th className="py-3 px-4 text-center">Bookings</th>
                      <th className="py-3 px-4 text-center">Usage Hours</th>
                      <th className="py-3 px-4">Utilization</th>
                      <th className="py-3 px-4 text-center">Available</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {resourceRows.map((r) => (
                      <tr key={r._id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-4 font-bold text-foreground">
                          {r.name}
                        </td>
                        <td className="py-3 px-4">
                          <CategoryBadge category={r.category} />
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-foreground">
                          {r.totalQuantity}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-semibold">{r.bookingCount}</td>
                        <td className="py-3 px-4 text-center font-mono text-muted-foreground">
                          {r.totalUsedHours}h
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  r.utilizationPercent > 70
                                    ? "bg-emerald-500"
                                    : r.utilizationPercent > 30
                                    ? "bg-indigo-500"
                                    : "bg-amber-500"
                                }`}
                                style={{ width: `${r.utilizationPercent}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold">
                              {r.utilizationPercent}%
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <Badge
                            variant={r.currentAvailability > 0 ? "outline" : "destructive"}
                            className="font-mono text-[10px] font-semibold"
                          >
                            {r.currentAvailability}/{r.totalQuantity}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button variant="ghost" size="sm" asChild className="h-7 text-xs font-semibold">
                            <Link href={`/resources/${r._id}`}>View</Link>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-border/60 p-3 text-xs text-muted-foreground">
                <span>
                  Showing Page {pagination.page} of {pagination.totalPages} ({pagination.total} Total)
                </span>
                <div className="flex items-center gap-1">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={pagination.page <= 1}
                    className="h-7 w-7 p-0"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    disabled={pagination.page >= pagination.totalPages}
                    className="h-7 w-7 p-0"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Category-Wise Report View */}
      {tab === "categories" && (
        <Card className="shadow-sm">
          <CardHeader className="border-b border-border/60 pb-3">
            <CardTitle className="text-base font-semibold">Category Utilization Aggregation</CardTitle>
            <CardDescription className="text-xs">
              Aggregate demand, capacity hours, and booking requests partitioned by department
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {categoryRows.length === 0 ? (
              <div className="py-12 text-center text-xs text-muted-foreground">
                No category records available.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border/80 bg-muted/40 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                    <tr>
                      <th className="py-3 px-4">Category Name</th>
                      <th className="py-3 px-4 text-center">Resources Cataloged</th>
                      <th className="py-3 px-4 text-center">Total Physical Units</th>
                      <th className="py-3 px-4 text-center">Total Requests</th>
                      <th className="py-3 px-4 text-center">Cumulative Usage</th>
                      <th className="py-3 px-4">Utilization</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {categoryRows.map((c) => (
                      <tr key={c.category} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3.5 px-4 font-semibold text-foreground">
                          <CategoryBadge category={c.category} />
                        </td>
                        <td className="py-3.5 px-4 text-center font-mono font-bold text-foreground">{c.resourceCount}</td>
                        <td className="py-3.5 px-4 text-center font-mono font-semibold">{c.totalQuantity}</td>
                        <td className="py-3.5 px-4 text-center font-mono font-semibold">{c.bookingCount}</td>
                        <td className="py-3.5 px-4 text-center font-mono text-muted-foreground">
                          {c.totalUsedHours}h
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 rounded-full bg-muted overflow-hidden">
                              <div
                                className="h-full rounded-full bg-primary"
                                style={{ width: `${c.utilizationPercent}%` }}
                              />
                            </div>
                            <span className="font-mono text-[11px] font-bold">
                              {c.utilizationPercent}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
