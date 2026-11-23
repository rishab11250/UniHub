"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  CalendarCheck,
  LayoutDashboard,
  Boxes,
  Menu,
  X,
  Layers,
  ArrowUpRight,
  Sparkles,
  ClipboardList,
  Calendar,
  FileSpreadsheet,
  Package,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ManagerNotificationsMenu } from "@/components/manager/ManagerNotificationsMenu";

const STUDENT_LINKS = [
  {
    name: "Resource Catalog",
    href: "/resources",
    icon: Boxes,
  },
  {
    name: "My Reservations",
    href: "/my-bookings",
    icon: CalendarCheck,
  },
];

const MANAGER_SUB_LINKS = [
  { name: "Overview", href: "/manager/dashboard", icon: LayoutDashboard },
  { name: "Bookings Queue", href: "/manager/bookings", icon: ClipboardList },
  { name: "Returns Desk", href: "/manager/returns", icon: RotateCcw },
  { name: "Calendar", href: "/manager/calendar", icon: Calendar },
  { name: "Inventory Audit", href: "/manager/inventory", icon: Package },
  { name: "Reports & CSV", href: "/manager/reports", icon: FileSpreadsheet },
  { name: "Resource Catalog", href: "/manager/resources", icon: Boxes },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const isManager = pathname.startsWith("/manager");

  const currentManagerSub = MANAGER_SUB_LINKS.find((s) => s.href === pathname);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/90 backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
      {/* Primary Navigation Bar */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="group flex items-center gap-3 transition-opacity hover:opacity-95"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-indigo-700 text-primary-foreground shadow-sm shadow-primary/20 transition-transform group-hover:scale-105">
              <Building2 className="h-5 w-5" />
              <div className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-emerald-500" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-foreground">
                  UniHub
                </span>
                <span className="rounded bg-primary/10 px-1.5 py-0.2 text-[10px] font-semibold uppercase tracking-wider text-primary">
                  SaaS
                </span>
              </div>
              <span className="text-[11px] font-medium text-muted-foreground">
                Campus Resource Platform
              </span>
            </div>
          </Link>

          {/* Desktop Student Navigation */}
          {!isManager && (
            <nav className="hidden items-center gap-1 lg:flex ml-4">
              {STUDENT_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(item.href));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition-all",
                      isActive
                        ? "bg-secondary text-foreground font-semibold shadow-xs"
                        : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          )}

          {/* Manager Active Breadcrumb */}
          {isManager && (
            <div className="hidden lg:flex items-center gap-2 border-l border-border/80 pl-4 text-xs">
              <span className="text-muted-foreground">Manager</span>
              <span className="text-muted-foreground/60">/</span>
              <span className="font-semibold text-foreground">
                {currentManagerSub?.name || "Operations"}
              </span>
            </div>
          )}
        </div>

        {/* Right Action Items */}
        <div className="flex items-center gap-3">
          {/* Manager View Actions */}
          {isManager ? (
            <>
              {/* Notifications Menu */}
              <ManagerNotificationsMenu />

              <Badge
                variant="outline"
                className="hidden sm:inline-flex border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[11px] font-medium"
              >
                Demo Mode (No Auth)
              </Badge>

              <Button
                variant="outline"
                size="sm"
                asChild
                className="hidden sm:inline-flex gap-1.5 text-xs h-8 border-border/80"
              >
                <Link href="/resources">
                  <span>Student View</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground" />
                </Link>
              </Button>
            </>
          ) : (
            <>
              {/* Student View Actions */}
              <div className="hidden sm:flex items-center gap-2">
                <Button variant="ghost" size="sm" asChild className="text-xs h-8 hidden xl:inline-flex">
                  <Link href="/my-bookings">
                    <CalendarCheck className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                    <span>Track Booking</span>
                  </Link>
                </Button>

                <Button size="sm" asChild className="gap-1.5 text-xs h-8 shadow-xs">
                  <Link href="/resources">
                    <Boxes className="h-3.5 w-3.5" />
                    <span>Reserve Hardware</span>
                  </Link>
                </Button>

                <div className="h-4 w-[1px] bg-border mx-1" />

                <Button
                  variant="outline"
                  size="sm"
                  asChild
                  className="gap-1.5 text-xs h-8 border-border/80 text-muted-foreground hover:text-foreground"
                >
                  <Link href="/manager/dashboard">
                    <LayoutDashboard className="h-3.5 w-3.5 text-primary" />
                    <span>Manager Portal</span>
                  </Link>
                </Button>
              </div>
            </>
          )}

          {/* Mobile menu trigger */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-9 w-9"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-b border-border bg-background px-4 py-4 lg:hidden animate-in slide-in-from-top-2 duration-150">
          <div className="flex flex-col space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-2 py-1">
              {isManager ? "Manager Navigation" : "Campus Navigation"}
            </div>

            {isManager ? (
              MANAGER_SUB_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                      isActive
                        ? "bg-primary text-primary-foreground font-semibold"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })
            ) : (
              STUDENT_LINKS.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-colors",
                      isActive
                        ? "bg-secondary text-foreground font-semibold"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })
            )}

            <div className="pt-2 border-t border-border/80">
              {isManager ? (
                <Link
                  href="/resources"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
                >
                  <span>Switch to Student Catalog</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  href="/manager/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2 text-xs font-medium text-primary hover:underline"
                >
                  <span>Go to Manager Portal</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manager Secondary Navigation Strip */}
      {isManager && (
        <div className="w-full border-t border-border/60 bg-muted/30 overflow-hidden">
          <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 text-xs custom-scrollbar touch-pan-x sm:px-6 lg:px-8">
            {MANAGER_SUB_LINKS.map((sub) => {
              const Icon = sub.icon;
              const isSubActive = pathname === sub.href;
              return (
                <Link
                  key={sub.href}
                  href={sub.href}
                  className={cn(
                    "flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                    isSubActive
                      ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{sub.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
