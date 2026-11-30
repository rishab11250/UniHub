import * as React from "react";
import { Badge } from "@/components/ui/badge";
import { Clock, CheckCircle2, PackageCheck, RotateCcw, XCircle, Ban, AlertTriangle, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export type EntityStatus =
  | "pending"
  | "approved"
  | "issued"
  | "returned"
  | "cancelled"
  | "rejected"
  | "overdue"
  | "active"
  | "maintenance"
  | "inactive";

interface StatusBadgeProps {
  status: EntityStatus | string;
  className?: string;
  showIcon?: boolean;
}

export function StatusBadge({ status, className, showIcon = true }: StatusBadgeProps) {
  const normalized = (status || "").toLowerCase().trim();

  switch (normalized) {
    case "pending":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium px-2 py-0.5 text-[11px] whitespace-nowrap",
            className
          )}
        >
          {showIcon && <Clock className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />}
          <span>Pending Approval</span>
        </Badge>
      );

    case "approved":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <CheckCircle2 className="h-3 w-3 text-blue-600 dark:text-blue-400 shrink-0" />}
          <span>Approved</span>
        </Badge>
      );

    case "issued":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-indigo-500/25 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <PackageCheck className="h-3 w-3 text-indigo-600 dark:text-indigo-400 shrink-0" />}
          <span>Issued</span>
        </Badge>
      );

    case "returned":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <RotateCcw className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />}
          <span>Completed</span>
        </Badge>
      );

    case "overdue":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-rose-500/30 bg-rose-500/15 text-rose-700 dark:text-rose-400 font-semibold px-2 py-0.5 text-[11px] animate-pulse",
            className
          )}
        >
          {showIcon && <AlertTriangle className="h-3 w-3 text-rose-600 dark:text-rose-400 shrink-0" />}
          <span>Overdue</span>
        </Badge>
      );

    case "rejected":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <XCircle className="h-3 w-3 text-rose-600 dark:text-rose-400 shrink-0" />}
          <span>Rejected</span>
        </Badge>
      );

    case "cancelled":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-slate-400/25 bg-slate-400/10 text-slate-600 dark:text-slate-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <Ban className="h-3 w-3 text-slate-500 shrink-0" />}
          <span>Cancelled</span>
        </Badge>
      );

    case "active":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <ShieldCheck className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />}
          <span>Available</span>
        </Badge>
      );

    case "maintenance":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-400 font-medium px-2 py-0.5 text-[11px] whitespace-nowrap",
            className
          )}
        >
          {showIcon && <AlertTriangle className="h-3 w-3 text-amber-600 dark:text-amber-400 shrink-0" />}
          <span>Under Maintenance</span>
        </Badge>
      );

    case "inactive":
      return (
        <Badge
          variant="outline"
          className={cn(
            "gap-1.5 border-slate-400/25 bg-slate-400/10 text-slate-600 dark:text-slate-400 font-medium px-2 py-0.5 text-[11px]",
            className
          )}
        >
          {showIcon && <Ban className="h-3 w-3 text-slate-500 shrink-0" />}
          <span>Inactive</span>
        </Badge>
      );

    default:
      return (
        <Badge variant="outline" className={cn("px-2 py-0.5 text-[11px] capitalize", className)}>
          <span>{status}</span>
        </Badge>
      );
  }
}
