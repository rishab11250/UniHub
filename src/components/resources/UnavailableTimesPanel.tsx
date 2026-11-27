"use client";

import * as React from "react";
import { CalendarOff, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { formatIST, formatDateKeyIST } from "@/lib/format";

interface UnavailableWindow {
  startAt: string;
  endAt: string;
}

interface UnavailableTimesPanelProps {
  resourceId: string;
  resourceStatus: string;
}

export function UnavailableTimesPanel({
  resourceId,
  resourceStatus,
}: UnavailableTimesPanelProps) {
  const [windows, setWindows] = React.useState<UnavailableWindow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const now = new Date();
        const twoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
        const params = new URLSearchParams({
          from: now.toISOString(),
          to: twoWeeks.toISOString(),
          quantity: "1",
        });

        const res = await fetch(
          `/api/resources/${resourceId}/unavailable?${params.toString()}`
        );
        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.error || "Failed to load unavailable times");
        }
        if (active) {
          setWindows(json.data?.unavailableWindows ?? []);
        }
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load unavailable times"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [resourceId]);

  const groupedByDay = React.useMemo(() => {
    const groups = new Map<string, { label: string; items: UnavailableWindow[] }>();
    for (const w of windows) {
      const key = formatDateKeyIST(w.startAt);
      const label = formatIST(w.startAt, {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      });
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(w);
      } else {
        groups.set(key, { label, items: [w] });
      }
    }
    return Array.from(groups.entries());
  }, [windows]);

  return (
    <Card className="border border-border/80 bg-card p-5 sm:p-6 space-y-4 min-w-0">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarOff className="h-4 w-4 text-primary shrink-0" />
          <h3 className="text-base font-bold text-foreground">
            Unavailable Times (Next 14 Days, IST)
          </h3>
        </div>
      </div>

      {resourceStatus !== "active" ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>
            This resource is currently unavailable for the entire period because its status is{" "}
            <strong className="capitalize">{resourceStatus}</strong>.
          </span>
        </div>
      ) : loading ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground py-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
          <span>Checking upcoming schedule...</span>
        </div>
      ) : error ? (
        <div className="text-xs text-destructive">{error}</div>
      ) : groupedByDay.length === 0 ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5 text-xs text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>This resource is fully available for the next 14 days.</span>
        </div>
      ) : (
        <div className="space-y-3">
          {groupedByDay.map(([dayKey, group]) => (
            <div
              key={dayKey}
              className="rounded-lg border border-border/60 bg-muted/30 p-3 space-y-1.5"
            >
              <div className="text-xs font-semibold text-foreground">
                {group.label}
              </div>
              <ul className="space-y-1 text-xs text-muted-foreground">
                {group.items.map((w, idx) => (
                  <li key={idx} className="font-mono text-[11px] break-words">
                    {formatIST(w.startAt, { hour: "2-digit", minute: "2-digit", hour12: true })}
                    {" – "}
                    {formatIST(w.endAt, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                      hour12: true,
                    })}{" "}
                    IST
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
