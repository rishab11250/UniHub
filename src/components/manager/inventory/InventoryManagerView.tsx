"use client";

import * as React from "react";
import Link from "next/link";
import {
  Package,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Boxes,
  MapPin,
  Search,
  User,
  ShieldCheck,
  Sparkles,
  Loader2,
  X,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { CategoryBadge } from "@/components/shared/CategoryBadge";

interface InventoryItem {
  _id: string;
  name: string;
  category: string;
  building: string;
  room: string;
  status: string;
  totalQuantity: number;
  maintenanceQuantity: number;
  damagedQuantity?: number;
  missingQuantity?: number;
  checkedOutQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
}

interface ActiveCheckout {
  _id: string;
  bookingCode: string;
  studentName: string;
  studentEmail: string;
  studentId: string;
  resourceId: any;
  quantity: number;
  startAt: string;
  endAt: string;
  issuedAt?: string;
  isOverdue?: boolean;
}

interface InventoryManagerViewProps {
  initialInventory: InventoryItem[];
  initialCheckouts: ActiveCheckout[];
  defaultTab?: "audit" | "returns";
}

export function InventoryManagerView({
  initialInventory,
  initialCheckouts,
  defaultTab = "audit",
}: InventoryManagerViewProps) {
  const [activeTab, setActiveTab] = React.useState<"audit" | "returns">(defaultTab);
  const [inventory, setInventory] = React.useState<InventoryItem[]>(initialInventory);
  const [checkouts, setCheckouts] = React.useState<ActiveCheckout[]>(initialCheckouts);
  const [search, setSearch] = React.useState("");
  const [notification, setNotification] = React.useState<{ type: "success" | "error"; message: string } | null>(null);

  // Return Processing Dialog State
  const [returnDialog, setReturnDialog] = React.useState<{
    isOpen: boolean;
    checkout: ActiveCheckout | null;
    condition: "good" | "damaged" | "missing";
    managerNotes: string;
    isSubmitting: boolean;
    error: string | null;
  }>({
    isOpen: false,
    checkout: null,
    condition: "good",
    managerNotes: "",
    isSubmitting: false,
    error: null,
  });

  // Auto-dismiss notification after 4s
  React.useEffect(() => {
    if (!notification) return;
    const timer = setTimeout(() => setNotification(null), 4000);
    return () => clearTimeout(timer);
  }, [notification]);

  const refreshData = async () => {
    try {
      const [invRes, checkRes] = await Promise.all([
        fetch("/api/manager/dashboard"),
        fetch("/api/manager/bookings?status=issued&limit=100"),
      ]);
      const invJson = await invRes.json();
      const checkJson = await checkRes.json();

      if (invJson.success && invJson.data?.summary) {
        // Trigger page revalidation or refetch summary
      }
      if (checkJson.success && checkJson.data) {
        setCheckouts(checkJson.data);
      }
    } catch {
      // Ignored
    }
  };

  const handleOpenReturn = (checkout: ActiveCheckout) => {
    setReturnDialog({
      isOpen: true,
      checkout,
      condition: "good",
      managerNotes: "",
      isSubmitting: false,
      error: null,
    });
  };

  const handleProcessReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnDialog.checkout) return;

    setReturnDialog((prev) => ({ ...prev, isSubmitting: true, error: null }));

    try {
      const res = await fetch(`/api/bookings/${returnDialog.checkout._id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          returnCondition: returnDialog.condition,
          managerNotes: returnDialog.managerNotes.trim(),
        }),
      });

      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || "Failed to process equipment return");
      }

      setNotification({
        type: "success",
        message: `Equipment return logged for booking ${returnDialog.checkout.bookingCode} (Condition: ${returnDialog.condition}).`,
      });

      setReturnDialog((prev) => ({ ...prev, isOpen: false }));
      // Remove from active checkouts
      setCheckouts((prev) => prev.filter((c) => c._id !== returnDialog.checkout?._id));
      await refreshData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to process return";
      setReturnDialog((prev) => ({ ...prev, error: msg, isSubmitting: false }));
    }
  };

  // Filter inventory
  const filteredInventory = inventory.filter((item) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    return (
      item.name.toLowerCase().includes(term) ||
      item.category.toLowerCase().includes(term) ||
      item.building.toLowerCase().includes(term) ||
      item.room.toLowerCase().includes(term)
    );
  });

  // Filter checkouts
  const filteredCheckouts = checkouts.filter((item) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    const resName = typeof item.resourceId === "object" ? item.resourceId?.name : "";
    return (
      item.bookingCode.toLowerCase().includes(term) ||
      item.studentName.toLowerCase().includes(term) ||
      item.studentId.toLowerCase().includes(term) ||
      resName.toLowerCase().includes(term)
    );
  });

  const totalOwnedAcrossCampus = inventory.reduce((acc, i) => acc + i.totalQuantity, 0);
  const totalAvailableAcrossCampus = inventory.reduce((acc, i) => acc + i.availableQuantity, 0);
  const totalCheckedOutAcrossCampus = inventory.reduce((acc, i) => acc + i.checkedOutQuantity, 0);
  const totalDamagedAcrossCampus = inventory.reduce((acc, i) => acc + (i.damagedQuantity || 0), 0);
  const totalMissingAcrossCampus = inventory.reduce((acc, i) => acc + (i.missingQuantity || 0), 0);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`flex items-center justify-between rounded-xl border p-4 text-xs font-medium transition-all ${
            notification.type === "success"
              ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
              : "border-destructive/25 bg-destructive/10 text-destructive"
          }`}
        >
          <div className="flex items-center gap-2">
            {notification.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="h-4 w-4 text-muted-foreground hover:text-foreground">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Fleet Accounting Formula Banner */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground font-mono font-bold text-xs">
              &sum;
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Conservation of Inventory Accounting Rule
              </h2>
              <p className="text-xs text-muted-foreground">
                Available = Total Owned &minus; Reserved &minus; Checked Out &minus; Damaged &minus; Missing
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] sm:text-xs font-mono">
            <span className="font-bold text-foreground">{totalOwnedAcrossCampus} Owned</span>
            <span className="text-muted-foreground">=</span>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">{totalAvailableAcrossCampus} Avail</span>
            <span className="text-muted-foreground">+</span>
            <span className="font-bold text-indigo-600 dark:text-indigo-400">{totalCheckedOutAcrossCampus} Out</span>
            <span className="text-muted-foreground">+</span>
            <span className="font-bold text-amber-600 dark:text-amber-400">{totalDamagedAcrossCampus} Damaged</span>
            <span className="text-muted-foreground">+</span>
            <span className="font-bold text-rose-600 dark:text-rose-400">{totalMissingAcrossCampus} Missing</span>
          </div>
        </div>
      </div>

      {/* View Switcher Tabs & Search Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border/70 pb-3">
        {/* Tabs */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "audit"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <Package className="h-4 w-4" />
            <span>Fleet Inventory Audit</span>
            <span className="rounded-full bg-primary-foreground/20 px-1.5 py-0.2 text-[10px]">
              {inventory.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("returns")}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
              activeTab === "returns"
                ? "bg-primary text-primary-foreground shadow-xs"
                : "border border-border/80 bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Check-in &amp; Returns Desk</span>
            <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${
              checkouts.length > 0 ? "bg-indigo-500 text-white" : "bg-muted text-muted-foreground"
            }`}>
              {checkouts.length}
            </span>
          </button>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder={activeTab === "audit" ? "Search catalog fleet..." : "Search checkouts by student/code..."}
            className="pl-9 h-9 text-xs bg-background/50 border-border/80"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* TAB 1: FLEET INVENTORY AUDIT TABLE */}
      {activeTab === "audit" && (
        <Card className="border border-border/80 bg-card shadow-xs overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border/70 bg-muted/30 font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3.5">Campus Asset</th>
                    <th className="px-4 py-3.5">Location</th>
                    <th className="px-4 py-3.5 text-center font-mono">Total Owned</th>
                    <th className="px-4 py-3.5 text-center font-mono text-indigo-600 dark:text-indigo-400">Checked Out</th>
                    <th className="px-4 py-3.5 text-center font-mono text-blue-600 dark:text-blue-400">Reserved</th>
                    <th className="px-4 py-3.5 text-center font-mono text-amber-600 dark:text-amber-400">Damaged</th>
                    <th className="px-4 py-3.5 text-center font-mono text-rose-600 dark:text-rose-400">Missing</th>
                    <th className="px-4 py-3.5 text-center font-mono text-emerald-600 dark:text-emerald-400 font-bold">Available Now</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground">
                        No catalog items match your search.
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map((item) => (
                      <tr key={item._id} className="hover:bg-muted/20 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-foreground text-sm">{item.name}</div>
                          <CategoryBadge category={item.category} className="mt-1" />
                        </td>
                        <td className="px-4 py-3.5 text-muted-foreground">
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-primary shrink-0" />
                            <span>{item.building}, Rm {item.room}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-bold text-foreground">
                          {item.totalQuantity}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                          {item.checkedOutQuantity}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-semibold text-blue-600 dark:text-blue-400">
                          {item.reservedQuantity}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono text-amber-600 dark:text-amber-400">
                          {item.damagedQuantity || 0}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono text-rose-600 dark:text-rose-400">
                          {item.missingQuantity || 0}
                        </td>
                        <td className="px-4 py-3.5 text-center font-mono font-black text-emerald-600 dark:text-emerald-400 text-sm">
                          {item.availableQuantity}
                        </td>
                        <td className="px-4 py-3.5 text-center">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* TAB 2: ACTIVE CHECKOUTS & RETURNS DESK */}
      {activeTab === "returns" && (
        <Card className="border border-border/80 bg-card shadow-xs overflow-hidden">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border/70 bg-muted/30 font-semibold text-muted-foreground">
                  <tr>
                    <th className="px-5 py-3.5">Code</th>
                    <th className="px-4 py-3.5">Student</th>
                    <th className="px-4 py-3.5">Equipment Asset</th>
                    <th className="px-4 py-3.5 text-center font-mono">Qty</th>
                    <th className="px-4 py-3.5">Expected Return (IST)</th>
                    <th className="px-4 py-3.5 text-center">Status</th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredCheckouts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-16 text-center text-muted-foreground">
                        <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2 opacity-80" />
                        <p className="font-semibold text-foreground text-sm">No Active Equipment Checkouts</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          All issued gear has been returned and checked back into the facility inventory.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCheckouts.map((checkout) => {
                      const resObj = typeof checkout.resourceId === "object" ? checkout.resourceId : null;
                      const resName = resObj?.name || "Campus Equipment";
                      const isPastEnd = new Date(checkout.endAt).getTime() < Date.now();

                      return (
                        <tr key={checkout._id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-5 py-3.5 font-mono font-bold text-primary">
                            {checkout.bookingCode}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-foreground">{checkout.studentName}</div>
                            <div className="text-[11px] text-muted-foreground">{checkout.studentEmail} &bull; {checkout.studentId}</div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-foreground">{resName}</div>
                            {resObj?.category && <div className="text-[11px] text-muted-foreground">{resObj.category}</div>}
                          </td>
                          <td className="px-4 py-3.5 text-center font-mono font-bold">
                            {checkout.quantity}
                          </td>
                          <td className="px-4 py-3.5 text-muted-foreground">
                            <div>
                              {new Date(checkout.endAt).toLocaleString("en-IN", {
                                timeZone: "Asia/Kolkata",
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                            {isPastEnd && (
                              <Badge variant="destructive" className="mt-1 text-[9px] font-bold">
                                Overdue
                              </Badge>
                            )}
                          </td>
                          <td className="px-4 py-3.5 text-center">
                            <StatusBadge status={isPastEnd ? "overdue" : "issued"} />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <Button
                              size="sm"
                              onClick={() => handleOpenReturn(checkout)}
                              className="h-8 text-xs gap-1.5 shadow-xs font-semibold"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Process Return</span>
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* PROCESS RETURN MODAL DIALOG */}
      {returnDialog.isOpen && returnDialog.checkout && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs animate-in fade-in-20">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 sm:p-7 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-border/70 pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">
                  Process Equipment Return Inspection
                </h3>
                <p className="text-xs text-muted-foreground">
                  Booking Reference: <span className="font-mono font-bold text-primary">{returnDialog.checkout.bookingCode}</span>
                </p>
              </div>
              <button
                onClick={() => setReturnDialog((prev) => ({ ...prev, isOpen: false }))}
                className="h-7 w-7 rounded-md p-1 hover:bg-muted text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {returnDialog.error && (
              <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{returnDialog.error}</span>
              </div>
            )}

            <form onSubmit={handleProcessReturn} className="space-y-4">
              {/* Asset & Student Summary */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Student:</span>
                  <span className="font-bold text-foreground">{returnDialog.checkout.studentName} ({returnDialog.checkout.studentId})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Resource:</span>
                  <span className="font-bold text-foreground">
                    {typeof returnDialog.checkout.resourceId === "object"
                      ? returnDialog.checkout.resourceId.name
                      : "Equipment"}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Units to Check In:</span>
                  <span className="font-mono font-bold text-foreground">{returnDialog.checkout.quantity} unit(s)</span>
                </div>
              </div>

              {/* Condition Selector */}
              <div className="space-y-2">
                <label className="text-xs font-semibold text-foreground">
                  Physical Return Condition *
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setReturnDialog((prev) => ({ ...prev, condition: "good" }))}
                    className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                      returnDialog.condition === "good"
                        ? "border-emerald-500 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-bold shadow-xs"
                        : "border-border/80 bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4 mx-auto mb-1 text-emerald-600" />
                    <span className="text-xs block">Good Condition</span>
                    <span className="text-[10px] opacity-75">Restore to fleet</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReturnDialog((prev) => ({ ...prev, condition: "damaged" }))}
                    className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                      returnDialog.condition === "damaged"
                        ? "border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold shadow-xs"
                        : "border-border/80 bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <AlertTriangle className="h-4 w-4 mx-auto mb-1 text-amber-600" />
                    <span className="text-xs block">Damaged</span>
                    <span className="text-[10px] opacity-75">Move to repair</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReturnDialog((prev) => ({ ...prev, condition: "missing" }))}
                    className={`rounded-xl border p-3 text-center transition-all cursor-pointer ${
                      returnDialog.condition === "missing"
                        ? "border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-300 font-bold shadow-xs"
                        : "border-border/80 bg-card text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <AlertCircle className="h-4 w-4 mx-auto mb-1 text-rose-600" />
                    <span className="text-xs block">Missing / Lost</span>
                    <span className="text-[10px] opacity-75">Deduct from fleet</span>
                  </button>
                </div>
              </div>

              {/* Manager Inspection Notes */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground">
                  Inspection Remarks / Accessory Check Notes
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Lens cap verified, battery charged, minor scuff on carrying case..."
                  className="w-full rounded-xl border border-border/80 bg-background/50 p-2.5 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  value={returnDialog.managerNotes}
                  onChange={(e) => setReturnDialog((prev) => ({ ...prev, managerNotes: e.target.value }))}
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border/70">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReturnDialog((prev) => ({ ...prev, isOpen: false }))}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={returnDialog.isSubmitting}
                  className="gap-2 font-semibold shadow-xs"
                >
                  {returnDialog.isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Confirm Check-in &amp; Release</span>
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
