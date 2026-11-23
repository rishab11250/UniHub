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
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string>(initialCategory);
  const [statusFilter, setStatusFilter] = React.useState<string>("all");
  const [sortBy, setSortBy] = React.useState<string>("name-asc");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const isInitialMount = React.useRef(true);

  const fetchResources = React.useCallback(
    async (searchTerm: string, cat: string, stat: string) => {
      setIsLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        if (searchTerm.trim()) params.set("search", searchTerm.trim());
        if (cat !== "all") params.set("category", cat);
        if (stat !== "all") params.set("status", stat);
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

  // Trigger search with debounce when search/category/status changes
  React.useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      return;
    }

    const timer = setTimeout(() => {
      fetchResources(search, category, statusFilter);
    }, 250);

    return () => clearTimeout(timer);
  }, [search, category, statusFilter, fetchResources]);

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

  const hasActiveFilters = search.trim() !== "" || category !== "all" || statusFilter !== "all";

  const handleResetFilters = () => {
    setSearch("");
    setCategory("all");
    setStatusFilter("all");
    setSortBy("name-asc");
    fetchResources("", "all", "all");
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
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3 shadow-xs">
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
        <div className="flex items-center gap-2">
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
              <span className="hidden sm:inline">Reset</span>
            </Button>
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
            onClick={() => fetchResources(search, category, statusFilter)}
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
            <ResourceCard key={resource._id} resource={resource} />
          ))}
        </div>
      )}
    </div>
  );
}
