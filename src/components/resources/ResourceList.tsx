"use client";

import * as React from "react";
import {
  Search,
  SlidersHorizontal,
  Loader2,
  AlertCircle,
  RotateCcw,
  Boxes,
  CheckCircle2,
  X,
  Filter,
} from "lucide-react";
import { IResource } from "@/types";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ResourceCard } from "./ResourceCard";
import { ResourceEmptyState } from "./ResourceEmptyState";
import { cn } from "@/lib/utils";

interface ResourceListProps {
  initialResources?: IResource[];
  initialCategory?: string;
}

export function ResourceList({
  initialResources = [],
  initialCategory = "all",
}: ResourceListProps) {
  const [resources, setResources] = React.useState<IResource[]>(initialResources);
  const [buildings, setBuildings] = React.useState<string[]>([]);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string>(initialCategory);
  const [building, setBuilding] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [fromInput, setFromInput] = React.useState<string>("");
  const [toInput, setToInput] = React.useState<string>("");
  const [quantityInput, setQuantityInput] = React.useState<number>(1);
  const [periodError, setPeriodError] = React.useState<string | null>(null);
  const [sortBy, setSortBy] = React.useState<string>("name-asc");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isInitialMount = React.useRef(true);

  React.useEffect(() => {
    let active = true;
    fetch("/api/resources/buildings")
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.success && Array.isArray(json.data)) {
          setBuildings(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const fetchResources = React.useCallback(
    async (
      searchTerm: string,
      cat: string,
      bldg: string,
      stat: string,
      fromVal: string,
      toVal: string,
      qtyVal: number
    ) => {
      if (fromVal || toVal) {
        if (!fromVal || !toVal) {
          setPeriodError("Select both start and end date/time to filter by availability.");
          return;
        }
        const fromDate = new Date(fromVal);
        const toDate = new Date(toVal);
        if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
          setPeriodError("Please enter valid start and end dates.");
          return;
        }
        if (toDate.getTime() <= fromDate.getTime()) {
          setPeriodError("End date/time must be strictly after start date/time.");
          return;
        }
      }

      setPeriodError(null);
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set("search", searchTerm.trim());
        if (cat !== "all") params.set("category", cat);
        if (bldg !== "all") params.set("building", bldg);
        if (stat !== "all") params.set("status", stat);
        if (fromVal && toVal) {
          params.set("from", new Date(fromVal).toISOString());
          params.set("to", new Date(toVal).toISOString());
          params.set("quantity", String(Math.max(1, Math.floor(qtyVal) || 1)));
        }
        params.set("limit", "100");

        const res = await fetch(`/api/resources?${params.toString()}`);
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.error || "Failed to fetch resources");
        }

        setResources(data.data ?? []);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to load resources";
        setError(msg);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Trigger search with debounce when filters change
  React.useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const timer = setTimeout(() => {
      fetchResources(search, category, building, statusFilter, fromInput, toInput, quantityInput);
    }, 250);

    return () => clearTimeout(timer);
  }, [search, category, building, statusFilter, fromInput, toInput, quantityInput, fetchResources]);

  // Client-side sorting
  const sortedResources = React.useMemo(() => {
    const list = [...resources];
    switch (sortBy) {
      case "name-desc":
        return list.sort((a, b) => b.name.localeCompare(a.name));
      case "qty-desc":
        return list.sort((a, b) => b.totalQuantity - a.totalQuantity);
      case "qty-asc":
        return list.sort((a, b) => a.totalQuantity - b.totalQuantity);
      case "name-asc":
      default:
        return list.sort((a, b) => a.name.localeCompare(b.name));
    }
  }, [resources, sortBy]);

  const hasActiveFilters =
    search.trim() !== "" ||
    category !== "all" ||
    building !== "all" ||
    statusFilter !== "all" ||
    fromInput !== "" ||
    toInput !== "" ||
    quantityInput !== 1;

  const activeBookingParams = React.useMemo(() => {
    if (!fromInput || !toInput || periodError) return undefined;
    const f = new Date(fromInput);
    const t = new Date(toInput);
    if (isNaN(f.getTime()) || isNaN(t.getTime()) || t.getTime() <= f.getTime()) {
      return undefined;
    }
    return {
      from: f.toISOString(),
      to: t.toISOString(),
      quantity: Math.max(1, Math.floor(quantityInput) || 1),
    };
  }, [fromInput, toInput, quantityInput, periodError]);

  const handleResetFilters = () => {
    setSearch("");
    setCategory("all");
    setBuilding("all");
    setStatusFilter("all");
    setFromInput("");
    setToInput("");
    setQuantityInput(1);
    setPeriodError(null);
    setSortBy("name-asc");
    fetchResources("", "all", "all", "all", "", "", 1);
  };

  return (
    <div className="space-y-6">
      {/* Category Filter Pills Strip */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar">
        <button
          type="button"
          onClick={() => setCategory("all")}
          className={cn(
            "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer",
            category === "all"
              ? "bg-primary text-primary-foreground shadow-xs font-semibold"
              : "border border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
          )}
        >
          All Facilities
        </button>

        {RESOURCE_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-all whitespace-nowrap cursor-pointer",
              category === cat
                ? "bg-primary text-primary-foreground shadow-xs font-semibold"
                : "border border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search and Filters Toolbar */}
      <div className="space-y-3 rounded-xl border border-border/80 bg-card p-3 shadow-xs">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search by resource title, room, equipment model..."
            className="pl-9 pr-8 text-xs sm:text-sm h-9 bg-background/50 border-border/60"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filter & Sort Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Building Location Filter */}
          <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 text-xs text-muted-foreground h-9">
            <span className="text-[11px] font-medium">Location:</span>
            <select
              aria-label="Filter by building"
              value={building}
              onChange={(e) => setBuilding(e.target.value)}
              className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer max-w-[140px]"
            >
              <option value="all">All Buildings</option>
              {buildings.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          {/* Availability Filter */}
          <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 text-xs text-muted-foreground h-9">
            <span className="text-[11px] font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="active">Available Now</option>
              <option value="maintenance">Maintenance</option>
            </select>
          </div>

          {/* Sort Control */}
          <div className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 text-xs text-muted-foreground h-9">
            <span className="text-[11px] font-medium">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-xs font-semibold text-foreground focus:outline-none cursor-pointer"
            >
              <option value="name-asc">Name (A-Z)</option>
              <option value="name-desc">Name (Z-A)</option>
              <option value="qty-desc">Capacity (High to Low)</option>
              <option value="qty-asc">Capacity (Low to High)</option>
            </select>
          </div>

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetFilters}
              className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
              title="Reset all filters"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </Button>
          )}
        </div>
        </div>

        {/* Availability Period Filter */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-2.5 pt-2.5 border-t border-border/60 text-xs">
          <span className="font-semibold text-muted-foreground shrink-0">
            Available for period:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 flex-1 min-w-0">
            <label className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 h-9 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground shrink-0">From:</span>
              <input
                type="datetime-local"
                aria-label="Available from"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className="bg-transparent text-xs text-foreground focus:outline-none w-full min-w-0"
              />
            </label>
            <label className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 h-9 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground shrink-0">To:</span>
              <input
                type="datetime-local"
                aria-label="Available to"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className="bg-transparent text-xs text-foreground focus:outline-none w-full min-w-0"
              />
            </label>
            <label className="flex items-center gap-1.5 rounded-lg border border-border/70 bg-background/50 px-2.5 py-1 h-9 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground shrink-0">Qty:</span>
              <input
                type="number"
                min={1}
                step={1}
                aria-label="Requested quantity"
                value={quantityInput}
                onChange={(e) => setQuantityInput(Math.max(1, parseInt(e.target.value, 10) || 1))}
                className="bg-transparent text-xs font-semibold text-foreground focus:outline-none w-full min-w-0"
              />
            </label>
          </div>
          {periodError && (
            <span className="text-[11px] font-medium text-destructive">{periodError}</span>
          )}
        </div>
      </div>

      {/* Results Header Count */}
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <div className="flex items-center gap-2">
          <span>
            Found <strong className="text-foreground">{sortedResources.length}</strong> campus resource{sortedResources.length === 1 ? "" : "s"}
          </span>
          {category !== "all" && (
            <Badge variant="secondary" className="text-[10px] py-0 px-2">
              {category}
            </Badge>
          )}
        </div>
        {isLoading && (
          <div className="flex items-center gap-1.5 text-primary text-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Updating results...</span>
          </div>
        )}
      </div>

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
            onClick={() => fetchResources(search, category, building, statusFilter, fromInput, toInput, quantityInput)}
            className="h-7 text-xs"
          >
            Retry
          </Button>
        </div>
      )}

      {/* Main Grid or Empty State */}
      {isLoading && resources.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-72 rounded-xl border border-border/80 bg-card p-5 animate-pulse space-y-4"
            >
              <div className="h-32 bg-muted rounded-lg" />
              <div className="h-4 w-3/4 bg-muted rounded" />
              <div className="h-3 w-1/2 bg-muted rounded" />
            </div>
          ))}
        </div>
      ) : sortedResources.length === 0 ? (
        <ResourceEmptyState
          hasFilter={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {sortedResources.map((resource) => (
            <ResourceCard
              key={resource._id}
              resource={resource}
              bookingParams={activeBookingParams}
            />
          ))}
        </div>
      )}
    </div>
  );
}
