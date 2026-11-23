import Link from "next/link";
import { FileQuestion, ArrowLeft, Boxes } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-3xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary shadow-inner">
        <FileQuestion className="h-8 w-8" />
      </div>

      <h2 className="mt-5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
        Resource Not Found
      </h2>

      <p className="mt-2 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
        The campus resource or page you requested does not exist or may have been
        decommissioned by campus facility managers.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button variant="default" size="sm" asChild className="gap-2">
          <Link href="/resources">
            <Boxes className="h-4 w-4" />
            <span>Browse Campus Catalog</span>
          </Link>
        </Button>

        <Button variant="outline" size="sm" asChild className="gap-2">
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            <span>Return to Home</span>
          </Link>
        </Button>
      </div>
    </div>
  );
}
