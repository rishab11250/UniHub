"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ManagerError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Manager Portal Error:", error?.message || error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[55vh] max-w-xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive shadow-inner">
        <AlertCircle className="h-7 w-7" />
      </div>

      <h2 className="mt-5 text-xl font-bold tracking-tight text-foreground sm:text-2xl">
        Manager Portal Error
      </h2>

      <p className="mt-2 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
        Could not load managerial operations data. The database connection might be
        temporarily busy or synchronizing.
      </p>

      {error?.message && !error.message.includes("mongodb") && (
        <p className="mt-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-1.5 font-mono text-xs text-destructive">
          {error.message}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button
          variant="default"
          size="sm"
          onClick={() => reset()}
          className="gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Retry Operation</span>
        </Button>

        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/manager/dashboard">
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard Home</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
