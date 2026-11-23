"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Github, Shield, Sparkles } from "lucide-react";

export function Footer() {
  const pathname = usePathname();
  const isManager = pathname.startsWith("/manager");

  if (isManager) {
    return (
      <footer className="mt-auto border-t border-border/60 bg-muted/20 py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">UniHub Manager OS</span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live MongoDB Session
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden sm:inline">Demonstration Platform (No Auth Required)</span>
            <span>&copy; {new Date().getFullYear()} UniHub</span>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="mt-auto border-t border-border/80 bg-card/60 backdrop-blur-xs">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          {/* Brand Col */}
          <div className="space-y-3 md:col-span-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
                <Building2 className="h-4 w-4" />
              </div>
              <span className="text-base font-bold tracking-tight text-foreground">
                UniHub
              </span>
              <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                v1.0
              </span>
            </div>
            <p className="max-w-md text-xs text-muted-foreground leading-relaxed">
              UniHub is the modern centralized campus resource operating system.
              Empowering students, researchers, and campus facilities managers with
              zero-conflict reservations, live inventory audits, and operational intelligence.
            </p>
            <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-muted/50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Campus Infrastructure Online
              </span>
            </div>
          </div>

          {/* Quick Links */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Campus Portals
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/resources" className="transition-colors hover:text-foreground">
                  Resource Catalog
                </Link>
              </li>
              <li>
                <Link href="/my-bookings" className="transition-colors hover:text-foreground">
                  My Reservations
                </Link>
              </li>
              <li>
                <Link href="/manager/dashboard" className="transition-colors hover:text-foreground">
                  Manager Operations
                </Link>
              </li>
              <li>
                <Link href="/manager/calendar" className="transition-colors hover:text-foreground">
                  Booking Calendar
                </Link>
              </li>
            </ul>
          </div>

          {/* Operational Standards */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              System Guarantees
            </h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-1.5">
                <Shield className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Zero Double-Booking Math</span>
              </li>
              <li className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Transactional Concurrency</span>
              </li>
              <li className="flex items-center gap-1.5">
                <span className="h-3.5 w-3.5 flex items-center justify-center font-mono text-[10px] text-primary shrink-0">
                  IST
                </span>
                <span>Timezone Normalization</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-border/60 pt-6 flex flex-col items-center justify-between gap-3 sm:flex-row text-xs text-muted-foreground">
          <p>
            UniHub &bull; Semester 3 Next.js Portfolio Project &bull; Built with App Router &amp; MongoDB
          </p>
          <p className="text-[11px]">
            One Campus. One Hub. Everything Connected.
          </p>
        </div>
      </div>
    </footer>
  );
}
