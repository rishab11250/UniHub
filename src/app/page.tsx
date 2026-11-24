import Link from "next/link";
import {
  Boxes,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  MapPin,
  Clock,
  Layers,
  CalendarCheck,
  CheckCircle2,
  Cpu,
  Video,
  FlaskConical,
  Music,
  ArrowUpRight,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ResourceService } from "@/services/resource.service";
import { IResource } from "@/types";
import { ResourceCard } from "@/components/resources/ResourceCard";

export const dynamic = "force-dynamic";

const CATEGORIES = [
  {
    name: "Media Production",
    icon: Video,
    desc: "4K cinema cameras, wireless audio kits, drone rigs & lighting kits.",
    color: "from-blue-500/10 to-indigo-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  },
  {
    name: "Lab Equipment",
    icon: FlaskConical,
    desc: "Oscilloscopes, microscopes, spectral analyzers & soldering benches.",
    color: "from-emerald-500/10 to-teal-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
  },
  {
    name: "Computing Clusters",
    icon: Cpu,
    desc: "GPU accelerated deep-learning nodes, VR workstations & compute nodes.",
    color: "from-purple-500/10 to-pink-500/10 text-purple-600 dark:text-purple-400 border-purple-500/20",
  },
  {
    name: "Studio Space",
    icon: Music,
    desc: "Soundproof podcast rooms, music recording booths & editing bays.",
    color: "from-amber-500/10 to-orange-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Browse & Select Window",
    desc: "Search verified campus catalog items, specify exact reservation hours, and check live fleet capacity in real time.",
  },
  {
    step: "02",
    title: "Instant Conflict-Free Hold",
    desc: "UniHub's reservation engine prevents double-booking and routes your academic purpose to facility managers for fast sign-off.",
  },
  {
    step: "03",
    title: "Pick Up & Return",
    desc: "Collect equipment at designated campus check-in desks. Status updates and return condition logs sync automatically.",
  },
];

export default async function HomePage() {
  let featuredResources: IResource[] = [];

  try {
    const response = await ResourceService.listResources({
      page: 1,
      limit: 6,
      status: "active",
    });
    featuredResources = response.data;
  } catch {
    featuredResources = [];
  }

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-primary/5 via-background to-background py-20 sm:py-28">
        {/* Subtle decorative grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1 text-xs font-medium text-primary shadow-xs">
              <Sparkles className="h-3.5 w-3.5" />
              <span>The Next-Generation Campus Resource OS</span>
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl leading-[1.12]">
              Your Campus Resources, <br />
              <span className="bg-gradient-to-r from-primary via-indigo-600 to-blue-600 bg-clip-text text-transparent">
                All in One Place.
              </span>
            </h1>

            <p className="mx-auto max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              Discover, reserve, and manage the labs, media gear, and specialized facilities that power your academic journey. Built for zero-friction student access and rigorous inventory accountability.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Button size="lg" asChild className="gap-2 h-11 px-6 shadow-md shadow-primary/15 font-semibold">
                <Link href="/resources">
                  <Boxes className="h-4 w-4" />
                  <span>Explore Campus Catalog</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button size="lg" variant="outline" asChild className="gap-2 h-11 px-5 border-border/80 text-foreground">
                <Link href="/my-bookings">
                  <CalendarCheck className="h-4 w-4 text-muted-foreground" />
                  <span>My Reservations</span>
                </Link>
              </Button>

              <Button size="lg" variant="ghost" asChild className="gap-1.5 h-11 px-4 text-xs text-muted-foreground hover:text-foreground">
                <Link href="/manager/dashboard">
                  <span>Manager Portal</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </Button>
            </div>

            {/* Platform Trust Ribbon */}
            <div className="pt-8 flex flex-wrap items-center justify-center gap-6 sm:gap-10 text-xs font-medium text-muted-foreground border-t border-border/50">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>Zero Double-Booking Math</span>
              </div>
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-primary" />
                <span>Real-Time Availability</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <span>IST Timezone Normalization</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Campus Categories Section */}
      <section className="border-b border-border/70 py-16 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                <Layers className="h-3.5 w-3.5" />
                <span>Curated Facilities</span>
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Browse by Resource Category
              </h2>
            </div>
            <Button variant="ghost" size="sm" asChild className="gap-1.5 text-xs text-primary font-medium w-fit">
              <Link href="/resources">
                <span>View Full Catalog</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.name}
                  href={`/resources?category=${encodeURIComponent(cat.name)}`}
                  className="group block"
                >
                  <Card className="h-full border border-border/80 bg-card p-5 transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-md">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl border bg-gradient-to-br ${cat.color} mb-4 transition-transform group-hover:scale-105`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-bold text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                      <span>{cat.name}</span>
                      <ArrowRight className="h-3.5 w-3.5 text-muted-foreground opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                    </h3>
                    <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                      {cat.desc}
                    </p>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Campus Assets */}
      <section className="border-b border-border/70 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Live Fleet Inventory</span>
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Featured Campus Resources
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
                High-demand equipment and specialty labs currently active in the reservation pool.
              </p>
            </div>
            <Button size="sm" asChild className="gap-1.5 text-xs w-fit">
              <Link href="/resources">
                <span>Browse All Resources</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {featuredResources.length === 0 ? (
            <Card className="border-dashed p-10 text-center">
              <p className="text-sm text-muted-foreground">
                No catalog items currently registered. Access the Manager Portal to add equipment.
              </p>
              <Button size="sm" asChild className="mt-4">
                <Link href="/manager/resources">Register Resources</Link>
              </Button>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredResources.map((resource) => (
                <ResourceCard key={resource._id} resource={resource} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How It Works Workflow Section */}
      <section className="py-20 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center mb-14">
            <span className="rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary uppercase tracking-wider">
              Simple 3-Step Process
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              How Campus Reservations Work
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Designed to eliminate scheduling confusion, missing accessories, and unconfirmed holds.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 relative">
            {WORKFLOW_STEPS.map((w) => (
              <Card key={w.step} className="border border-border/80 bg-card p-6 relative">
                <div className="text-3xl font-black text-primary/20 font-mono mb-3">
                  {w.step}
                </div>
                <h3 className="text-base font-bold text-foreground">
                  {w.title}
                </h3>
                <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
                  {w.desc}
                </p>
              </Card>
            ))}
          </div>

          {/* Quick CTA Banner */}
          <div className="mt-14 rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-8 sm:p-10 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="space-y-1 text-center sm:text-left">
              <h3 className="text-xl font-bold text-foreground">
                Ready to power your research or creative project?
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Browse our verified catalog and book equipment with guaranteed capacity reservation.
              </p>
            </div>
            <Button size="lg" asChild className="gap-2 shrink-0 font-semibold shadow-sm">
              <Link href="/resources">
                <span>Start Reservation</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
