"use client";

import * as React from "react";
import Link from "next/link";
import {
  Search,
  ExternalLink,
  PowerOff,
  SlidersHorizontal,
  MapPin,
  Box,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";
import { IResource } from "@/types";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";
import { CreateResourceDialog } from "./CreateResourceDialog";
import { EditResourceDialog } from "./EditResourceDialog";
import { ResourceEmptyState } from "./ResourceEmptyState";
import { RESOURCE_CATEGORIES } from "@/lib/constants";

interface ManagerResourceTableProps {
  initialResources: IResource[];
}

interface NotificationState {
  type: "success" | "error";
  message: string;
}

export function ManagerResourceTable({
  initialResources,
}: ManagerResourceTableProps) {
  const [resources, setResources] = React.useState<IResource[]>(initialResources);
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState("all");
  const [deactivatingId, setDeactivatingId] = React.useState<string | null>(null);
  const [notification, setNotification] = React.useState<NotificationState | null>(null);

  // Auto-dismiss notification after 4 seconds
  React.useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const handleCreated = (newRes: IResource) => {
    setResources((prev) => [newRes, ...prev]);
    setNotification({
      type: "success",
      message: `Resource "${newRes.name}" created successfully.`,
    });
  };

  const handleUpdated = (updated: IResource) => {
    setResources((prev) =>
      prev.map((r) => (r._id === updated._id ? updated : r))
    );
    setNotification({
      type: "success",
      message: `Resource "${updated.name}" updated successfully.`,
    });
  };

  const handleDeactivate = async (id: string, name: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to deactivate "${name}"? It will be marked inactive and hidden from active booking schedules.`
    );
    if (!confirmed) return;

    setDeactivatingId(id);
    try {
      const res = await fetch(`/api/resources/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to deactivate resource");
      }

      setResources((prev) =>
        prev.map((r) => (r._id === id ? { ...r, status: "inactive" } : r))
      );
      setNotification({
        type: "success",
        message: data.message || `Resource "${name}" deactivated safely.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to deactivate resource";
      setNotification({
        type: "error",
        message: msg,
      });
    } finally {
      setDeactivatingId(null);
    }
  };

  const filtered = resources.filter((r) => {
    const matchesSearch =
      search.trim() === "" ||
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.description.toLowerCase().includes(search.toLowerCase()) ||
      r.location.building.toLowerCase().includes(search.toLowerCase());
    const matchesCat = category === "all" || r.category === category;
    return matchesSearch && matchesCat;
  });

  const statusVariantMap: Record<
    string,
    "success" | "warning" | "destructive" | "default"
  > = {
    active: "success",
    maintenance: "warning",
    inactive: "destructive",
  };

  return (
    <div className="space-y-6 min-w-0 max-w-full">
      {/* Toast Notification Banner */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-lg border p-3 text-xs transition-all ${
            notification.type === "success"
              ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : "border-destructive/20 bg-destructive/10 text-destructive"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span className="font-medium">{notification.message}</span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 hover:bg-transparent"
            onClick={() => setNotification(null)}
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col sm:flex-row flex-1 items-stretch sm:items-center gap-2.5 sm:gap-3 min-w-0">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search resources by title or location..."
              className="pl-9 text-xs w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-md border border-input bg-background px-2.5 py-1.5 text-xs text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="bg-transparent font-medium text-foreground focus:outline-none w-full sm:w-auto"
            >
              <option value="all">All Categories</option>
              {RESOURCE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <CreateResourceDialog onSuccess={handleCreated} />
      </div>

      {/* Table or Empty State */}
      {filtered.length === 0 ? (
        <ResourceEmptyState
          title="No resources in manager catalog"
          description="You can register new campus equipment or facilities using the 'Add New Resource' button above."
        />
      ) : (
        <Card className="overflow-hidden border-border/80">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border/60 bg-muted/40 font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Resource</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Location</th>
                    <th className="px-4 py-3 text-center">Total Units</th>
                    <th className="px-4 py-3 text-center">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filtered.map((item) => (
                    <tr
                      key={item._id}
                      className="hover:bg-muted/20 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="font-bold text-foreground">
                          {item.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground line-clamp-1 max-w-xs">
                          {item.description}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <CategoryBadge category={item.category} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5 text-muted-foreground">
                          <MapPin className="h-3 w-3 shrink-0 text-primary" />
                          <span>
                            {item.location.building}, Rm {item.location.room}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1 font-mono font-bold text-foreground">
                          <Box className="h-3 w-3 text-muted-foreground" />
                          <span>{item.totalQuantity}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                            asChild
                          >
                            <Link href={`/resources/${item._id}`}>
                              <ExternalLink className="h-3.5 w-3.5" />
                              <span className="sr-only">View</span>
                            </Link>
                          </Button>

                          <EditResourceDialog
                            resource={item}
                            onSuccess={handleUpdated}
                          />

                          {item.status !== "inactive" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              disabled={deactivatingId === item._id}
                              onClick={() => handleDeactivate(item._id, item.name)}
                              className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10"
                              title="Safe deactivation"
                            >
                              <PowerOff className="h-3.5 w-3.5" />
                              <span className="sr-only">Deactivate</span>
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
